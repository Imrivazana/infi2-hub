import { describe, expect, it } from "vitest";
import { reduce } from "@/lib/hub/reducer";
import {
  dailyMinutes,
  dueKeyQuestions,
  focusMission,
  missionProgress,
  nextSitting,
  practicedUnits,
  sessionTarget,
  timerElapsed,
  unitsCovered,
  weeklyMinutes,
} from "@/lib/hub/selectors";
import { DEFAULT_HUB, normalize, type Hub } from "@/lib/hub/types";

const base = (): Hub => normalize(JSON.parse(JSON.stringify(DEFAULT_HUB)));

describe("normalize", () => {
  it("fills missing fields of an old document", () => {
    const s = normalize({ g: { "1": { "0": true } }, lec: { r1a: true } });
    expect(s.sess).toEqual([]);
    expect(s.kq).toEqual([]);
    expect(s.g["1"]["0"]).toBe(true);
  });
});

describe("missions", () => {
  it("walks to the first unfinished mission", () => {
    let s = base();
    expect(focusMission(s)).toMatchObject({ unit: { n: 1 }, i: 0 });
    s = reduce(s, { type: "setMission", u: 1, i: 0, done: true });
    expect(focusMission(s)).toMatchObject({ unit: { n: 1 }, i: 1 });
  });

  it("counts step checks as partial progress", () => {
    let s = base();
    s = reduce(s, { type: "toggleSub", u: 2, i: 2, k: 1 });
    expect(missionProgress(s, 2, 2)).toBeCloseTo(1 / 5);
    expect(s.sub[2][2]).toEqual([false, true]);
  });

  it("counts a unit as practiced when תרגול is done", () => {
    const s = reduce(base(), { type: "setMission", u: 3, i: 4, done: true });
    expect(practicedUnits(s)).toBe(1);
    expect(unitsCovered(s)).toBeGreaterThanOrEqual(1);
  });
});

describe("recordings", () => {
  it("moves to the next sitting and remembers the page", () => {
    let s = base();
    expect(nextSitting(s, 1)?.k).toBe("r1a");
    s = reduce(s, { type: "markSitting", key: "r1a", page: 15 });
    expect(nextSitting(s, 1)?.k).toBe("r1b");
    expect(s.pg.r1a).toBe(15);
  });

  it("clears the old whole-session key when a half is unticked", () => {
    let s = base();
    s.lec = { r1: true, r1a: true };
    s = reduce(s, { type: "setLecture", key: "r1a", seen: false });
    expect(s.lec.r1).toBeUndefined();
  });
});

describe("timer", () => {
  it("pauses and resumes without losing time", () => {
    let s = reduce(base(), { type: "timerStart", u: 1, m: "פירוק", now: 0 });
    s = reduce(s, { type: "timerPause", now: 10 * 60000 });
    expect(timerElapsed(s.tm, 99 * 60000)).toBe(10 * 60000);
    s = reduce(s, { type: "timerResume", now: 20 * 60000 });
    expect(timerElapsed(s.tm, 25 * 60000)).toBe(15 * 60000);
  });

  it("logs the session and stops the timer", () => {
    let s = reduce(base(), { type: "timerStart", u: 2, m: "תרגול", now: 0 });
    s = reduce(s, { type: "logSession", entry: { u: 2, m: "תרגול", min: 52, d: "2026-12-14", note: " נתקעתי בהצבה " }, stopTimer: true });
    expect(s.tm).toBeNull();
    expect(s.sess[0]).toEqual({ d: "2026-12-14", u: 2, m: "תרגול", min: 52, note: "נתקעתי בהצבה" });
  });

  it("starts sessions on the unit named in the next step", () => {
    const s = reduce(base(), { type: "setNext", next: { m: "פירוק", t: "יחידה 3 – האינטגרל המוכלל", s: "", w: "" } });
    expect(sessionTarget(s)).toEqual({ u: 3, m: "פירוק" });
  });
});

describe("next step handoff", () => {
  it("logs the finished step and proposes the next mission", () => {
    let s = reduce(base(), { type: "setMission", u: 1, i: 0, done: true });
    s = reduce(s, { type: "completeNext" });
    expect(s.log[0].m).toBe("סיור");
    expect(s.next?.m).toBe("תדריך");
  });
});

describe("time charts", () => {
  it("buckets minutes per day and per plan week", () => {
    let s = base();
    s = reduce(s, { type: "logSession", entry: { u: 1, m: "תדריך", min: 60, d: "2026-12-13" } });
    s = reduce(s, { type: "logSession", entry: { u: 1, m: "תדריך", min: 30, d: "2026-12-13" } });
    const day = dailyMinutes(s).find((d) => d.iso === "2026-12-13");
    expect(day).toMatchObject({ min: 90, sessions: 2 });
    expect(dailyMinutes(s)).toHaveLength(75);
    expect(weeklyMinutes(s)[1]).toEqual({ week: 2, min: 90 });
  });
});

describe("key questions", () => {
  it("schedules reviews at growing intervals", () => {
    const now = new Date(2026, 11, 14);
    let s = reduce(base(), { type: "addKeyQuestion", u: 1, t: "שאלה", now: new Date(2026, 11, 13) });
    expect(dueKeyQuestions(s, now)).toHaveLength(1);
    s = reduce(s, { type: "reviewKeyQuestion", id: s.kq[0].id, solved: true, now });
    expect(s.kq[0].st).toBe(1);
    expect(dueKeyQuestions(s, now)).toHaveLength(0);
    expect(dueKeyQuestions(s, new Date(2026, 11, 17))).toHaveLength(1);
  });
});
