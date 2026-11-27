import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose, { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { ContactMessage, Media, Project, Service, User } from "@/lib/db/models";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { findMediaUsage, refreshMediaUsage } from "@/lib/media/service";
import { purgeExpiredMessages } from "@/lib/retention";
import { buildNotification, notifyContactMessage } from "@/lib/mail";

beforeAll(async () => {
  await connectDB();
  await mongoose.connection.db?.dropDatabase();
  await Promise.all([Service.syncIndexes(), Project.syncIndexes(), User.syncIndexes()]);
});

afterAll(async () => {
  await mongoose.disconnect();
});

function fakeMedia() {
  return Media.create({
    filename: "x-480.webp",
    storageKey: `general/2026/11/${new Types.ObjectId().toString()}-480.webp`,
    url: "/uploads/x.webp",
    mimeType: "image/webp",
    size: 10,
    width: 480,
    height: 320,
  });
}

describe("passwords", () => {
  it("hashes with Argon2id and verifies", async () => {
    const hash = await hashPassword("Correct-horse-42");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword(hash, "Correct-horse-42")).toBe(true);
    expect(await verifyPassword(hash, "wrong-password-1")).toBe(false);
    expect(await verifyPassword(null, "anything")).toBe(false);
  });
});

describe("unique slugs", () => {
  it("rejects duplicate service slugs at the database level", async () => {
    await Service.create({ slug: "dup-slug", title: { ar: "أ", en: "" } });
    await expect(Service.create({ slug: "dup-slug", title: { ar: "ب", en: "" } })).rejects.toMatchObject({ code: 11000 });
  });
});

describe("media references", () => {
  it("tracks media used in fields, galleries and rich text, and blocks orphaning", async () => {
    const [cover, gallery, inline, unused] = await Promise.all([fakeMedia(), fakeMedia(), fakeMedia(), fakeMedia()]);
    const service = await new Service({
      slug: "with-media",
      title: { ar: "خدمة", en: "Service" },
      cover: cover._id,
      gallery: [gallery._id],
      body: { ar: { type: "doc", content: [{ type: "image", attrs: { mediaId: String(inline._id) } }] }, en: null },
    }).save();
    expect(service.mediaRefs.map(String).sort()).toEqual([cover._id, gallery._id, inline._id].map(String).sort());

    const usage = await findMediaUsage(String(inline._id));
    expect(usage).toEqual([{ kind: "service", id: String(service._id), label: "خدمة" }]);
    expect(await findMediaUsage(String(unused._id))).toEqual([]);

    await refreshMediaUsage([cover._id]);
    const refreshed = await Media.findById(cover._id).lean();
    expect(refreshed?.usage).toHaveLength(1);

    // Removing the reference releases the image.
    service.set("cover", null);
    await service.save();
    expect(await findMediaUsage(String(cover._id))).toEqual([]);
  });
});

describe("rate limiter", () => {
  it("allows up to the limit within a window", async () => {
    const key = `test:${Date.now()}`;
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await consumeRateLimit(key, 3, 60));
    expect(results.map((r) => r.allowed)).toEqual([true, true, true, false]);
    expect(results[3]!.remaining).toBe(0);
  });

  it("handles concurrent requests without losing counts", async () => {
    const key = `test-concurrent:${Date.now()}`;
    const results = await Promise.all(Array.from({ length: 10 }, () => consumeRateLimit(key, 5, 60)));
    expect(results.filter((r) => r.allowed)).toHaveLength(5);
  });
});

describe("contact messages", () => {
  it("keeps messages when e-mail is not configured and records the state", async () => {
    const msg = await ContactMessage.create({ name: "Test", message: "Hello there, a test message.", consentAt: new Date() });
    await notifyContactMessage(String(msg._id));
    const stored = await ContactMessage.findById(msg._id).lean();
    expect(stored).not.toBeNull();
    expect(stored?.notification.status).toBe("disabled");
  });

  it("escapes HTML and strips header injection in notifications", () => {
    const n = buildNotification(
      { name: "Eve\r\nBcc: victim@example.com", phone: "", email: "", company: "", serviceName: "", subject: "<b>Hi</b>", message: "<script>x</script>", locale: "en" },
      "abc",
    );
    expect(n.subject).not.toMatch(/[\r\n]/);
    expect(n.html).not.toContain("<script>");
    expect(n.html).toContain("&lt;script&gt;");
  });

  it("purges only handled messages older than the retention period", async () => {
    const old = new Date(Date.now() - 400 * 24 * 3600 * 1000);
    const [handled, open] = await ContactMessage.insertMany([
      { name: "Old handled", message: "old resolved message", consentAt: old, status: "RESOLVED", createdAt: old, updatedAt: old },
      { name: "Old open", message: "old message still in progress", consentAt: old, status: "IN_PROGRESS", createdAt: old, updatedAt: old },
    ]);
    const deleted = await purgeExpiredMessages(365);
    expect(deleted).toBe(1);
    expect(await ContactMessage.exists({ _id: handled!._id })).toBeNull();
    expect(await ContactMessage.exists({ _id: open!._id })).not.toBeNull();
    expect(await purgeExpiredMessages(0)).toBe(0);
  });
});
