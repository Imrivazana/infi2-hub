import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { CurrentUser } from "./session";
import { isE2EUser } from "./session";
import type { HubState } from "./state";

export interface StoredState {
  data: HubState | null;
  version: number;
  updatedAt: string | null;
}

async function ensureTestUser(user: CurrentUser) {
  if (!isE2EUser(user)) return;
  await db
    .insert(schema.user)
    .values({ id: user.id, email: user.email, name: user.name, emailVerified: true })
    .onConflictDoNothing();
}

export async function readState(user: CurrentUser): Promise<StoredState> {
  const [row] = await db.select().from(schema.hubState).where(eq(schema.hubState.userId, user.id)).limit(1);
  if (!row) return { data: null, version: 0, updatedAt: null };
  return { data: row.data as HubState, version: row.version, updatedAt: row.updatedAt.toISOString() };
}

export type WriteResult = { ok: true; state: StoredState } | { ok: false; current: StoredState };

/**
 * Saves the state only if the stored version still equals `baseVersion`
 * (0 means "no document yet"). Otherwise returns the current document so the
 * client can merge and retry.
 */
export async function writeState(user: CurrentUser, data: HubState, baseVersion: number): Promise<WriteResult> {
  await ensureTestUser(user);
  if (baseVersion === 0) {
    const inserted = await db
      .insert(schema.hubState)
      .values({ userId: user.id, data, version: 1 })
      .onConflictDoNothing()
      .returning();
    if (inserted[0]) return { ok: true, state: toStored(inserted[0]) };
  } else {
    const updated = await db
      .update(schema.hubState)
      .set({ data, version: sql`${schema.hubState.version} + 1`, updatedAt: new Date() })
      .where(and(eq(schema.hubState.userId, user.id), eq(schema.hubState.version, baseVersion)))
      .returning();
    if (updated[0]) return { ok: true, state: toStored(updated[0]) };
  }
  return { ok: false, current: await readState(user) };
}

/** Replaces the state regardless of version (used by import). */
export async function replaceState(user: CurrentUser, data: HubState): Promise<StoredState> {
  await ensureTestUser(user);
  const [row] = await db
    .insert(schema.hubState)
    .values({ userId: user.id, data, version: 1 })
    .onConflictDoUpdate({
      target: schema.hubState.userId,
      set: { data, version: sql`${schema.hubState.version} + 1`, updatedAt: new Date() },
    })
    .returning();
  return toStored(row);
}

function toStored(row: typeof schema.hubState.$inferSelect): StoredState {
  return { data: row.data as HubState, version: row.version, updatedAt: row.updatedAt.toISOString() };
}
