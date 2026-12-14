import { describe, expect, it } from "vitest";
import { DT, MISS, MT, SIT, U, W, sits, type DayType } from "@/content/course";

describe("course content", () => {
  it("splits all 14 Regev sessions into 28 sittings, each used once", () => {
    const all = Object.values(SIT).flat().map(([n, p]) => `${n}${p}`);
    expect(all).toHaveLength(28);
    expect(new Set(all).size).toBe(28);
    for (let n = 1; n <= 14; n++) expect(all).toEqual(expect.arrayContaining([`${n}a`, `${n}b`]));
  });
  it("has 7 units with sittings and 11 consecutive weeks ending on exam day", () => {
    expect(U).toHaveLength(7);
    for (const u of U) expect(sits(u.n).length).toBeGreaterThan(0);
    expect(W).toHaveLength(11);
    expect(W[10][2]).toBe("2027-02-18");
  });
  it("defines every mission and day type the engine uses", () => {
    for (const m of MISS) expect(MT[m]?.s.length).toBeGreaterThan(0);
    const keys: DayType[] = ["off", "be", "am", "bn", "wk", "an", "bad"];
    for (const k of keys) expect(DT[k]).toHaveLength(3);
  });
});
