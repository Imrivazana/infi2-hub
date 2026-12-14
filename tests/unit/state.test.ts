import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { stateFromImport, toExportFile } from "@/lib/state";

const fixture = JSON.parse(readFileSync(new URL("../../e2e/fixtures/progress.json", import.meta.url), "utf8"));

describe("progress import", () => {
  it("reads the export file format", () => {
    const s = stateFromImport(fixture);
    expect(s.lec).toEqual({ r1a: true, r1b: true });
    expect(s.pg).toEqual({ r1a: 15 });
  });
  it("reads a bare state object", () => {
    expect(stateFromImport({ g: { "1": { "0": true } } }).g).toEqual({ "1": { "0": true } });
  });
  it("rejects malformed files", () => {
    expect(() => stateFromImport({ format: "infi2-hub-progress", formatVersion: 1, state: { lec: { r1a: "yes" } } })).toThrow();
    expect(() => stateFromImport([1, 2, 3])).toThrow();
  });
  it("round-trips through the export format", () => {
    const s = stateFromImport(fixture);
    expect(stateFromImport(JSON.parse(JSON.stringify(toExportFile(s, 3, new Date()))))).toEqual(s);
  });
});
