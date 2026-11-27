import { describe, expect, it } from "vitest";
import { escapeRegex, isSafeHref, localized, passwordSchema } from "@/lib/validation/common";
import { contactFormInput, navItemInput, serviceInput } from "@/lib/validation/content";
import { slugFromTitles, slugify } from "@/lib/utils/slug";
import { tl } from "@/lib/i18n-utils";
import { can, assignableRoles } from "@/lib/auth/permissions";

describe("isSafeHref", () => {
  it.each([
    ["/contact", true],
    ["/services/concrete-works?x=1#top", true],
    ["https://example.com/a", true],
    ["http://example.com", true],
    ["mailto:info@dccodee.com", true],
    ["tel:+963 11 123 4567", true],
    ["#section", true],
    ["javascript:alert(1)", false],
    ["JaVaScRiPt:alert(1)", false],
    ["data:text/html;base64,AAA", false],
    ["//evil.example.com", false],
    ["vbscript:msgbox", false],
    ["", false],
  ])("%s → %s", (href, expected) => {
    expect(isSafeHref(href)).toBe(expected);
  });
});

describe("slugs", () => {
  it("creates ASCII slugs and transliterates Arabic", () => {
    expect(slugify("Concrete Works & Finishing")).toBe("concrete-works-finishing");
    expect(slugify("أعمال الخرسانة")).toMatch(/^[a-z0-9-]+$/);
    expect(slugFromTitles({ ar: "مشروع", en: "" })).toMatch(/^[a-z0-9-]+$/);
    expect(slugFromTitles({ ar: "", en: "" }, "service")).toMatch(/^service-[a-z0-9]{5}$/);
  });
});

describe("localized fallback", () => {
  it("falls back to the other language when a translation is missing", () => {
    expect(tl({ ar: "مرحبا", en: "" }, "en")).toBe("مرحبا");
    expect(tl({ ar: "", en: "Hello" }, "ar")).toBe("Hello");
    expect(tl({ ar: "مرحبا", en: "Hello" }, "en")).toBe("Hello");
    expect(tl(null, "ar")).toBe("");
  });

  it("requires Arabic when configured", () => {
    const schema = localized(10, { requireAr: true });
    expect(schema.safeParse({ ar: "", en: "x" }).success).toBe(false);
    expect(schema.safeParse({ ar: "نص", en: "" }).success).toBe(true);
    expect(schema.safeParse({ ar: "a".repeat(11), en: "" }).success).toBe(false);
  });
});

describe("passwords", () => {
  it("enforces length and character mix", () => {
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("onlyletterslong").success).toBe(false);
    expect(passwordSchema.safeParse("1234567890123").success).toBe(false);
    expect(passwordSchema.safeParse("Strong-pass-2026").success).toBe(true);
  });
});

describe("contact form schema", () => {
  const base = { name: "Ali", phone: "+963 944 000 000", email: "", message: "I need a quote for a villa.", consent: true, locale: "ar" };
  it("accepts a valid request", () => {
    expect(contactFormInput.safeParse(base).success).toBe(true);
  });
  it("requires consent and a contact method", () => {
    expect(contactFormInput.safeParse({ ...base, consent: false }).success).toBe(false);
    expect(contactFormInput.safeParse({ ...base, phone: "", email: "" }).success).toBe(false);
  });
  it("limits lengths and validates email", () => {
    expect(contactFormInput.safeParse({ ...base, message: "x".repeat(5001) }).success).toBe(false);
    expect(contactFormInput.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
  });
});

describe("content schemas", () => {
  it("rejects unsafe navigation links", () => {
    const res = navItemInput.safeParse({ location: "header", label: { ar: "رابط", en: "" }, href: "javascript:alert(1)" });
    expect(res.success).toBe(false);
  });
  it("normalises empty media references to null and validates slugs", () => {
    const ok = serviceInput.safeParse({
      title: { ar: "خدمة", en: "Service" },
      slug: "my-service",
      excerpt: { ar: "", en: "" },
      body: { ar: null, en: null },
      cover: "",
      seo: { title: { ar: "", en: "" }, description: { ar: "", en: "" }, image: "", noIndex: false },
    });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.cover).toBeNull();
    const bad = serviceInput.safeParse({ title: { ar: "خدمة", en: "" }, slug: "Bad Slug!", body: { ar: null, en: null }, seo: {} });
    expect(bad.success).toBe(false);
  });
  it("escapes regex input", () => {
    expect(new RegExp(escapeRegex("a.b*c")).test("aXb*c")).toBe(false);
  });
});

describe("role permissions", () => {
  it("restricts editors and admins appropriately", () => {
    expect(can("EDITOR", "content:edit")).toBe(true);
    expect(can("EDITOR", "content:publish")).toBe(false);
    expect(can("EDITOR", "content:delete")).toBe(false);
    expect(can("EDITOR", "settings:manage")).toBe(false);
    expect(can("ADMIN", "settings:manage")).toBe(true);
    expect(can("ADMIN", "users:manage")).toBe(false);
    expect(can("SUPER_ADMIN", "users:manage")).toBe(true);
    expect(can(null, "dashboard:view")).toBe(false);
    expect(assignableRoles("ADMIN")).toEqual([]);
  });
});
