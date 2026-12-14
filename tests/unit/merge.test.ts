import { describe, expect, it } from "vitest";
import { deepEqual, merge3 } from "@/lib/merge";

describe("merge3", () => {
  const base = { g: { "1": { "0": true } }, lec: { r1a: true }, q: { "1": "x" } };

  it("keeps the remote copy when nothing changed locally", () => {
    const remote = { ...base, lec: { r1a: true, r1b: true } };
    expect(merge3(base, base, remote)).toEqual(remote);
  });

  it("combines edits to different keys from two devices", () => {
    const local = { ...base, g: { "1": { "0": true, "1": true } } };
    const remote = { ...base, lec: { r1a: true, r1b: true } };
    expect(merge3(base, local, remote)).toEqual({
      g: { "1": { "0": true, "1": true } },
      lec: { r1a: true, r1b: true },
      q: { "1": "x" },
    });
  });

  it("prefers the local value when both sides changed the same field", () => {
    const local = { ...base, q: { "1": "laptop" } };
    const remote = { ...base, q: { "1": "phone" } };
    expect(merge3(base, local, remote)).toEqual({ ...base, q: { "1": "laptop" } });
  });

  it("applies a local deletion", () => {
    const local = { g: base.g, lec: base.lec };
    expect(merge3(base, local, base)).toEqual(local);
  });

  it("treats arrays as whole values", () => {
    const b = { sess: [1] };
    expect(merge3(b, { sess: [2, 1] }, { sess: [3, 1] })).toEqual({ sess: [2, 1] });
  });

  it("compares deeply, ignoring key order", () => {
    expect(deepEqual({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
    expect(deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
  });
});
