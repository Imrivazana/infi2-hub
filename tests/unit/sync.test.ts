import { describe, expect, it, vi } from "vitest";
import { StateSync } from "@/lib/sync";

function server(initial: { data: object | null; version: number }) {
  let doc = initial;
  const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    if (!init || !init.method || init.method === "GET") return Response.json({ ...doc, updatedAt: null });
    const body = JSON.parse(String(init.body));
    if (body.baseVersion !== doc.version) return Response.json({ current: { ...doc, updatedAt: null } }, { status: 409 });
    doc = { data: body.data, version: doc.version + 1 };
    return Response.json({ ...doc, updatedAt: null });
  });
  return { fetchImpl: fetchImpl as unknown as typeof fetch, get: () => doc, set: (d: typeof doc) => (doc = d) };
}

describe("StateSync", () => {
  it("saves edits with the version they were based on", async () => {
    const s = server({ data: { g: {} }, version: 1 });
    const remote: object[] = [];
    const sync = new StateSync({ fetchImpl: s.fetchImpl, onRemote: (d) => remote.push(d), onStatus: () => {}, onSignedOut: () => {}, debounceMs: 0 });
    await sync.pull();
    sync.push({ g: { "1": { "0": true } } });
    await sync.flush();
    expect(s.get()).toEqual({ data: { g: { "1": { "0": true } } }, version: 2 });
  });

  it("merges when another device saved first", async () => {
    const s = server({ data: { g: {}, q: {} }, version: 1 });
    const remote: object[] = [];
    const sync = new StateSync({ fetchImpl: s.fetchImpl, onRemote: (d) => remote.push(d), onStatus: () => {}, onSignedOut: () => {}, debounceMs: 0 });
    await sync.pull();
    s.set({ data: { g: {}, q: { "1": "phone" } }, version: 2 });
    sync.push({ g: { "1": { "0": true } }, q: {} });
    await sync.flush();
    expect(s.get()).toEqual({ data: { g: { "1": { "0": true } }, q: { "1": "phone" } }, version: 3 });
    expect(remote.at(-1)).toEqual({ g: { "1": { "0": true } }, q: { "1": "phone" } });
  });

  it("reports an empty server", async () => {
    const s = server({ data: null, version: 0 });
    const statuses: string[] = [];
    const sync = new StateSync({ fetchImpl: s.fetchImpl, onRemote: () => {}, onStatus: (x) => statuses.push(x), onSignedOut: () => {} });
    expect(await sync.pull()).toBe(false);
    expect(statuses).toContain("empty");
  });
});
