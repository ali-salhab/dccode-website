"use server";

import type { ContentStatus } from "@/lib/constants";
import type { ActionResult } from "@/lib/types";
import { crudCreate, crudDelete, crudReorder, crudSetStatus, crudUpdate } from "../crud";
import { getConfig } from "../configs";

const unknownEntity = { ok: false as const, error: "notFound" };

/** Create (id = null) or update a collection item. Authorization happens inside crud*. */
export async function saveEntity(entity: string, id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  const config = getConfig(entity);
  if (!config) return unknownEntity;
  return id ? crudUpdate(config, id, input) : crudCreate(config, input);
}

export async function deleteEntity(entity: string, id: string): Promise<ActionResult> {
  const config = getConfig(entity);
  if (!config) return unknownEntity;
  return crudDelete(config, id);
}

export async function setEntityStatus(entity: string, id: string, status: ContentStatus): Promise<ActionResult> {
  const config = getConfig(entity);
  if (!config || !config.publishable) return unknownEntity;
  return crudSetStatus(config, id, status);
}

export async function reorderEntities(entity: string, ids: string[], offset = 0): Promise<ActionResult> {
  const config = getConfig(entity);
  if (!config) return unknownEntity;
  return crudReorder(config, ids, Number(offset) || 0);
}
