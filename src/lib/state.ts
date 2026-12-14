import { z } from "zod";

// The study state is one JSON document, the same shape the claude.ai hub used
// (fields: g, w, ex, next, log, ns, sub, lec, pg, sess, tm, fc, q, kq).
// Validation stays loose on purpose so older and newer hub versions can both save.

export const MAX_STATE_BYTES = 512 * 1024;

export const StateSchema = z
  .object({
    g: z.record(z.string(), z.record(z.string(), z.boolean())).optional(),
    w: z.record(z.string(), z.unknown()).optional(),
    ex: z.record(z.string(), z.unknown()).optional(),
    next: z.record(z.string(), z.unknown()).optional(),
    log: z.array(z.unknown()).optional(),
    ns: z.array(z.unknown()).optional(),
    sub: z.record(z.string(), z.unknown()).optional(),
    lec: z.record(z.string(), z.boolean()).optional(),
    pg: z.record(z.string(), z.number()).optional(),
    sess: z.array(z.unknown()).max(1000).optional(),
    tm: z.unknown().optional(),
    fc: z.record(z.string(), z.unknown()).optional(),
    q: z.record(z.string(), z.string()).optional(),
    kq: z.array(z.unknown()).optional(),
  })
  .catchall(z.unknown());

export type HubState = z.infer<typeof StateSchema>;

export const ExportFileSchema = z.object({
  format: z.literal("infi2-hub-progress"),
  formatVersion: z.number().int().min(1),
  state: StateSchema,
});

/** Accepts either the export file ({ format: "infi2-hub-progress", state }) or a bare state object. */
export function stateFromImport(input: unknown): HubState {
  const isExportFile =
    typeof input === "object" && input !== null && (input as { format?: unknown }).format === "infi2-hub-progress";
  return isExportFile ? ExportFileSchema.parse(input).state : StateSchema.parse(input);
}

export function toExportFile(state: HubState, version: number, updatedAt: Date) {
  return {
    format: "infi2-hub-progress" as const,
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    source: { app: "infi2-hub", documentVersion: version, lastUpdated: updatedAt.toISOString() },
    state,
  };
}

export function byteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}
