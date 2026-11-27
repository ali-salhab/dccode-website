"use server";

import { Types } from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { HomeSection, ManagementMessage, Page, SiteSettings } from "@/lib/db/models";
import { can } from "@/lib/auth/permissions";
import type { SessionUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { clearAllCaches, invalidate } from "@/lib/cache";
import { TAGS } from "@/lib/cache-tags";
import { PAGE_KEYS, SECTION_KEYS, type ContentStatus, type PageKey, type SectionKey } from "@/lib/constants";
import { SECTION_DEFS } from "@/lib/content/defaults";
import { refreshMediaUsage } from "@/lib/media/service";
import { requestMeta } from "@/lib/utils/request";
import {
  aboutInput,
  contactSettingsInput,
  footerSettingsInput,
  generalSettingsInput,
  heroSettingsInput,
  homeSectionInput,
  managementInput,
  pageInput,
  seoSettingsInput,
  visionMissionInput,
} from "@/lib/validation/content";
import type { ActionResult } from "@/lib/types";
import { ActionError, ok, runAction } from "../action-utils";

async function audit(user: SessionUser, action: "update" | "settings_update" | "reorder" | "publish" | "unpublish", entityType: string, summary: string) {
  const meta = await requestMeta();
  await logAudit({ actor: user, action, entityType, summary, ipHash: meta.ipHash });
}

function statusFor(user: SessionUser, requested: ContentStatus | undefined, current: ContentStatus | undefined): ContentStatus {
  if (can(user.role, "content:publish")) return requested ?? current ?? "draft";
  return current ?? "draft";
}

/* =============================== Home sections ============================ */

export async function saveSection(key: string, input: unknown): Promise<ActionResult> {
  return runAction("content:edit", async (user) => {
    if (!(SECTION_KEYS as readonly string[]).includes(key)) throw new ActionError("notFound");
    const data = homeSectionInput.parse(input);
    await connectDB();
    let doc = await HomeSection.findOne({ key: key as SectionKey });
    const before = (doc?.mediaRefs ?? []).map(String);
    if (!doc) {
      const def = SECTION_DEFS[key as SectionKey];
      doc = new HomeSection({ key, order: def.defaultOrder });
    }
    const status = statusFor(user, data.status, doc.isNew ? undefined : doc.status);
    // Visibility is a publishing decision.
    const visible = can(user.role, "content:publish") ? data.visible : doc.isNew ? false : doc.visible;
    doc.set({ ...data, status, visible, updatedBy: new Types.ObjectId(user.id) });
    await doc.save();
    await refreshMediaUsage([...before, ...doc.mediaRefs.map(String)]);
    await audit(user, "update", "section", key);
    invalidate([TAGS.sections]);
    return ok();
  });
}

export async function reorderSections(keys: string[]): Promise<ActionResult> {
  return runAction("content:publish", async (user) => {
    const parsed = z.array(z.enum(SECTION_KEYS)).max(SECTION_KEYS.length).parse(keys);
    await connectDB();
    await HomeSection.bulkWrite(
      parsed.map((key, order) => ({
        updateOne: { filter: { key }, update: { $set: { order }, $setOnInsert: { key } }, upsert: true },
      })),
    );
    await audit(user, "reorder", "section", parsed.join(","));
    invalidate([TAGS.sections]);
    return ok();
  });
}

export async function setSectionVisibility(key: string, visible: boolean): Promise<ActionResult> {
  return runAction("content:publish", async (user) => {
    const k = z.enum(SECTION_KEYS).parse(key);
    await connectDB();
    await HomeSection.updateOne(
      { key: k },
      { $set: { visible: Boolean(visible) }, $setOnInsert: { order: SECTION_DEFS[k].defaultOrder } },
      { upsert: true },
    );
    await audit(user, visible ? "publish" : "unpublish", "section", k);
    invalidate([TAGS.sections]);
    return ok();
  });
}

/* =================================== Pages ================================ */

export async function savePage(key: string, input: unknown): Promise<ActionResult> {
  return runAction("content:edit", async (user) => {
    if (!(PAGE_KEYS as readonly string[]).includes(key)) throw new ActionError("notFound");
    const schema = key === "about" ? aboutInput : pageInput;
    const data = schema.parse(input);
    await connectDB();
    let doc = await Page.findOne({ key: key as PageKey });
    const before = (doc?.mediaRefs ?? []).map(String);
    if (!doc) doc = new Page({ key });
    if (!can(user.role, "seo:manage")) {
      // Only SEO managers may change "noindex" (it affects search visibility).
      data.seo.noIndex = Boolean(doc.seo?.noIndex);
    }
    const status = statusFor(user, data.status, doc.isNew ? undefined : doc.status);
    doc.set({ ...data, status, updatedBy: new Types.ObjectId(user.id) });
    await doc.save();
    await refreshMediaUsage([...before, ...doc.mediaRefs.map(String)]);
    await audit(user, "update", "page", key as PageKey);
    invalidate([TAGS.pages, TAGS.sections]);
    return ok();
  });
}

export async function saveVisionMission(input: unknown): Promise<ActionResult> {
  return runAction("content:edit", async (user) => {
    const data = visionMissionInput.parse(input);
    await connectDB();
    await Page.updateOne(
      { key: "about" },
      { $set: { ...data, updatedBy: new Types.ObjectId(user.id) }, $setOnInsert: { key: "about", status: "draft" } },
      { upsert: true },
    );
    await audit(user, "update", "page", "vision-mission");
    invalidate([TAGS.pages]);
    return ok();
  });
}

/* ============================ Management message ========================== */

export async function saveManagement(input: unknown): Promise<ActionResult> {
  return runAction("content:edit", async (user) => {
    const data = managementInput.parse(input);
    await connectDB();
    let doc = await ManagementMessage.findOne({ key: "main" });
    const before = (doc?.mediaRefs ?? []).map(String);
    if (!doc) doc = new ManagementMessage({ key: "main" });
    const status = statusFor(user, data.status, doc.isNew ? undefined : doc.status);
    doc.set({ ...data, status, updatedBy: new Types.ObjectId(user.id) });
    await doc.save();
    await refreshMediaUsage([...before, ...doc.mediaRefs.map(String)]);
    await audit(user, "update", "management", "management message");
    invalidate([TAGS.management]);
    return ok();
  });
}

/* ================================= Settings =============================== */

async function updateSettings(user: SessionUser, patch: Record<string, unknown>, summary: string) {
  await connectDB();
  let doc = await SiteSettings.findOne({ key: "site" });
  const before = (doc?.get("mediaRefs") ?? []).map(String);
  if (!doc) doc = new SiteSettings({ key: "site" });
  doc.set({ ...patch, updatedBy: new Types.ObjectId(user.id) });
  await doc.save();
  await refreshMediaUsage([...before, ...((doc.get("mediaRefs") as Types.ObjectId[]) ?? []).map(String)]);
  await audit(user, "settings_update", "settings", summary);
  invalidate([TAGS.settings, TAGS.navigation]);
}

export async function saveGeneralSettings(input: unknown): Promise<ActionResult> {
  return runAction("settings:manage", async (user) => {
    const data = generalSettingsInput.parse(input);
    await updateSettings(user, data, "general");
    return ok();
  });
}

export async function saveHeroSettings(input: unknown): Promise<ActionResult> {
  return runAction("settings:manage", async (user) => {
    const data = heroSettingsInput.parse(input);
    await updateSettings(user, { hero: data }, "hero");
    invalidate([TAGS.hero]);
    return ok();
  });
}

export async function saveContactSettings(input: unknown): Promise<ActionResult> {
  return runAction("settings:manage", async (user) => {
    const data = contactSettingsInput.parse(input);
    await updateSettings(user, { contact: data }, "contact");
    return ok();
  });
}

export async function saveFooterSettings(input: unknown): Promise<ActionResult> {
  return runAction("navigation:manage", async (user) => {
    const { copyright, ...footer } = footerSettingsInput.parse(input);
    await updateSettings(user, { footer, copyright }, "footer");
    return ok();
  });
}

export async function saveSeoSettings(input: unknown): Promise<ActionResult> {
  return runAction("seo:manage", async (user) => {
    const data = seoSettingsInput.parse(input);
    await updateSettings(user, { seo: data }, "seo");
    invalidate([TAGS.pages]);
    return ok();
  });
}

/** Clears the public content cache (e.g. after editing data directly in MongoDB or running the seed). */
export async function clearContentCache(): Promise<ActionResult> {
  return runAction("settings:manage", async (user) => {
    clearAllCaches();
    await audit(user, "settings_update", "settings", "cache cleared");
    return ok();
  });
}
