import { describe, expect, it } from "vitest";
import { detectDayType, shiftKind, type ShiftEvent } from "@/lib/shifts";

const at = (s: string) => new Date(s);
const ev = (title: string, start: string, end: string): ShiftEvent => ({ title, start, end });

const morning = ev("Morning shift", "2026-12-14T06:30:00+02:00", "2026-12-14T15:00:00+02:00");
const evening = ev("Evening shift", "2026-12-14T14:30:00+02:00", "2026-12-14T23:00:00+02:00");
const night = ev("Night shift", "2026-12-14T22:30:00+02:00", "2026-12-15T07:00:00+02:00");
const long = ev("Long shift", "2026-12-11T09:30:00+02:00", "2026-12-11T21:30:00+02:00");

describe("detectDayType", () => {
  it("is a day off with no shifts", () => {
    expect(detectDayType([], at("2026-12-14T10:00:00+02:00"))).toBe("off");
  });
  it("is at work during a shift", () => {
    expect(detectDayType([morning], at("2026-12-14T10:00:00+02:00"))).toBe("wk");
  });
  it("is after a morning shift", () => {
    expect(detectDayType([morning], at("2026-12-14T17:00:00+02:00"))).toBe("am");
  });
  it("is before an evening shift", () => {
    expect(detectDayType([evening], at("2026-12-14T09:00:00+02:00"))).toBe("be");
  });
  it("is before a night shift", () => {
    expect(detectDayType([night], at("2026-12-14T12:00:00+02:00"))).toBe("bn");
  });
  it("is the morning after a night shift", () => {
    expect(detectDayType([night], at("2026-12-15T10:00:00+02:00"))).toBe("an");
  });
  it("handles the 12-hour long shift the old hub missed", () => {
    expect(detectDayType([long], at("2026-12-11T12:00:00+02:00"))).toBe("wk");
    expect(detectDayType([long], at("2026-12-11T22:30:00+02:00"))).toBe("wk");
  });
  it("recognises Hebrew titles", () => {
    expect(shiftKind("משמרת לילה", at("2026-12-14T22:30:00+02:00"), at("2026-12-15T07:00:00+02:00"))).toBe("night");
    expect(detectDayType([ev("משמרת ערב", evening.start, evening.end)], at("2026-12-14T10:00:00+02:00"))).toBe("be");
  });
  it("ignores events that are not shifts", () => {
    expect(detectDayType([ev("Run · Easy", morning.start, morning.end)], at("2026-12-14T10:00:00+02:00"))).toBe("off");
  });
});
