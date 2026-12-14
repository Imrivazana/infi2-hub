import {
  CHECKPOINT_DATE,
  EX,
  EXAM_DATE,
  IV,
  L,
  MISS,
  MT,
  PLAN,
  PLAN_START,
  RG,
  SIT,
  THM,
  U,
  W,
  mmnUrl,
  sits,
  type Unit,
  type Week,
} from "@/content/course";
import { addDays, daysUntil, isoDay, parseDay, today, weekStart } from "./dates";
import type { Hub, KeyQuestion, NextStep, RunningTimer } from "./types";

export const unitByN = (n: number) => U[n - 1];

// ---- missions ---------------------------------------------------------------

export const isDone = (s: Hub, u: number, i: number) => !!s.g[u]?.[i];

export const subChecks = (s: Hub, u: number, i: number): boolean[] => s.sub[u]?.[i] ?? [];

/** 0..1 progress of one mission in one unit (sub-steps count until it's marked done). */
export const missionProgress = (s: Hub, u: number, i: number) => {
  if (isDone(s, u, i)) return 1;
  const n = MT[MISS[i]].s.length;
  return subChecks(s, u, i).filter(Boolean).length / n;
};

export const unitDoneCount = (s: Hub, u: number) => MISS.filter((_, i) => isDone(s, u, i)).length;

export const unitProgress = (s: Hub, u: number) => unitDoneCount(s, u) / MISS.length;

/** Units whose practice mission (index 4, תרגול) is done. */
export const practicedUnits = (s: Hub) => U.filter((u) => isDone(s, u.n, 4)).length;

/** Fractional units covered, for the pace meter (done practice = 1, otherwise 80% of mission share). */
export const unitsCovered = (s: Hub) =>
  Math.min(7, practicedUnits(s) + U.reduce((a, u) => a + (isDone(s, u.n, 4) ? 0 : unitProgress(s, u.n) * 0.8), 0));

/** The first unfinished mission, walking units in order. */
export const focusMission = (s: Hub): { unit: Unit; i: number } | null => {
  for (const unit of U) {
    const i = MISS.findIndex((_, k) => !isDone(s, unit.n, k));
    if (i >= 0) return { unit, i };
  }
  return null;
};

// ---- recordings ---------------------------------------------------------------

export type Sitting = ReturnType<typeof sits>[number];

export const sittingSeen = (s: Hub, x: Sitting) => !!(s.lec[x.k] || s.lec["r" + x.n]);

export const nextSitting = (s: Hub, u: number) => sits(u).find((x) => !sittingSeen(s, x)) ?? null;

export const sittingTopic = (x: Sitting) => String(RG[x.n - 1][1]);

/** Where to start in the session's slide file for this sitting. */
export const sittingStartPage = (s: Hub, x: Sitting): number | null => {
  if (x.p === "a") return 1;
  const pa = s.pg["r" + x.n + "a"];
  return pa ? Number(pa) + 1 : null;
};

// ---- resources per mission --------------------------------------------------------

export interface MissionResource {
  text: string;
  href: string;
  label: string;
}

export const missionResource = (s: Hub, unit: Unit, i: number): MissionResource => {
  const m = MISS[i];
  if (m === "סיור") return { text: `לדפדף ביחידה ${unit.n} (${unit.b}): כותרות, משפטים עם שם, תרגילי סיום`, href: L.books, label: "ספרי הקורס" };
  if (m === "תדריך") {
    const nx = nextSitting(s, unit.n);
    return {
      text: nx ? `הישיבה הבאה: רגב ${nx.lab}, ${nx.rg} בהקלטה` : `כל ${SIT[unit.n].length} הישיבות של היחידה נצפו`,
      href: L.regev,
      label: "ההקלטות של רגב",
    };
  }
  if (m === "פירוק") return { text: `קריאה פעילה ביחידה ${unit.n} עם עט, כל דוגמה מחדש`, href: L.books, label: "ספרי הקורס" };
  if (m === "חיקוי") return { text: `דוגמאות פתורות ביחידה ${unit.n}; גרינשטיין ${unit.g[0]}–${unit.g[1]}`, href: L.green, label: "ההקלטות של גרינשטיין" };
  if (m === "תרגול") return { text: `תרגילי הסיום של יחידה ${unit.n}, קודם להתאמץ`, href: L.books, label: "ספרי הקורס" };
  return { text: `ממ"ן 0${unit.n} כתרגול, ובדיקה מול הפתרון הרשמי`, href: mmnUrl(unit.n), label: `ממ"ן 0${unit.n} (PDF)` };
};

/** Estimated minutes left in a unit. */
export const unitMinutesLeft = (s: Hub, u: number) =>
  MISS.reduce((x, m, i) => {
    if (i === 1) return x + (isDone(s, u, 1) ? 0 : sits(u).filter((y) => !sittingSeen(s, y)).length * 67.5);
    return x + ((MT[m].a + MT[m].b) / 2) * (1 - missionProgress(s, u, i));
  }, 0);

// ---- plan & time ----------------------------------------------------------------------

export const currentWeek = (now: Date = new Date()): Week | null => {
  const t = today(now);
  for (const w of W) {
    if (t <= parseDay(w[2])) return t < parseDay(w[1]) ? W[0] : w;
  }
  return null;
};

export const weekTasksDone = (s: Hub, w: Week) => w[5].filter((_, i) => s.w[w[0]]?.[i]).length;

export const daysToExam = (now?: Date) => Math.max(0, daysUntil(parseDay(EXAM_DATE), today(now)));
export const daysToCheckpoint = (now?: Date) => Math.max(0, daysUntil(parseDay(CHECKPOINT_DATE), today(now)));

/** Planned units covered by the end of the current week. */
export const plannedUnitsNow = (now?: Date) => {
  const w = currentWeek(now);
  return w ? PLAN[w[0] - 1] : 7;
};

export const minutesSince = (s: Hub, from: Date) =>
  s.sess.filter((x) => parseDay(x.d) >= from).reduce((a, x) => a + (x.min || 0), 0);

export const minutesThisWeek = (s: Hub, now?: Date) => minutesSince(s, weekStart(today(now)));
export const minutesToday = (s: Hub, now?: Date) => minutesSince(s, today(now));

/** Minutes per day from the plan start to exam day, oldest first. */
export const dailyMinutes = (s: Hub) => {
  const start = parseDay(PLAN_START);
  const end = parseDay(EXAM_DATE);
  const byDay = new Map<string, { min: number; n: number }>();
  for (const x of s.sess) {
    const cur = byDay.get(x.d) ?? { min: 0, n: 0 };
    byDay.set(x.d, { min: cur.min + (x.min || 0), n: cur.n + 1 });
  }
  const out: { date: Date; iso: string; min: number; sessions: number }[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const iso = isoDay(d);
    const v = byDay.get(iso);
    out.push({ date: d, iso, min: v?.min ?? 0, sessions: v?.n ?? 0 });
  }
  return out;
};

/** Minutes per plan week (11 weeks). */
export const weeklyMinutes = (s: Hub) =>
  W.map((w) => {
    const a = parseDay(w[1]);
    const b = addDays(parseDay(w[2]), 1);
    const min = s.sess.filter((x) => {
      const d = parseDay(x.d);
      return d >= a && d < b;
    }).reduce((acc, x) => acc + (x.min || 0), 0);
    return { week: w[0], min };
  });

// ---- timer --------------------------------------------------------------------------------

export const timerElapsed = (tm: RunningTimer | null, now: number = Date.now()) => {
  if (!tm) return 0;
  return (tm.acc ?? 0) + (tm.paused ? 0 : Math.max(0, now - tm.st));
};

// ---- review -------------------------------------------------------------------------------

export const keyQuestionDue = (q: KeyQuestion, now?: Date) =>
  q.last ? addDays(parseDay(q.last), IV[Math.min(q.st || 0, 4)]) : addDays(parseDay(q.add ?? isoDay(today(now))), 1);

export const dueKeyQuestions = (s: Hub, now?: Date) => s.kq.filter((q) => keyQuestionDue(q, now) <= today(now));

/** Theorem cards for a unit, least-known and least-recent first. */
export const flashcardOrder = (s: Hub, unit: number | null) => {
  const list = THM.map((t, i) => ({ t, i })).filter((x) => unit === null || x.t[0] === unit);
  const score = (i: number) => {
    const r = s.fc["t" + i];
    return r ? (r.r ? 2 : 1) * 1e13 + (r.l || 0) : 0;
  };
  return list.sort((a, b) => score(a.i) - score(b.i));
};

export const theoremsKnown = (s: Hub, unit: number | null) =>
  THM.filter((t, i) => (unit === null || t[0] === unit) && s.fc["t" + i]?.r).length;

/** Cards not yet answered "knew it", or answered more than 7 days ago. */
export const theoremsDue = (s: Hub, now: number = Date.now()) =>
  THM.filter((_, i) => {
    const r = s.fc["t" + i];
    return !r || !r.r || now - r.l > 7 * 864e5;
  }).length;

// ---- exams ----------------------------------------------------------------------------------

export const examStats = (s: Hub) => {
  const scores = EX.map((e) => s.ex[e[0]]?.s).filter((v): v is number => typeof v === "number" && !isNaN(v));
  return {
    done: EX.filter((e) => s.ex[e[0]]?.d).length,
    total: EX.length,
    avg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    best: scores.length ? Math.max(...scores) : null,
  };
};

/** How each past exam is meant to be used in the plan. */
export const examUse = (i: number) => (i < 8 ? "לפי נושא" : i < 16 ? "אש חיה" : "שמורה לסוף");

// ---- next step ------------------------------------------------------------------------------

/** A suggested next step after finishing one. */
export const suggestNext = (s: Hub): NextStep => {
  const f = focusMission(s);
  return f
    ? { m: MISS[f.i], t: `יחידה ${f.unit.n} – ${f.unit.t}`, s: "", w: "" }
    : { m: "אש חיה", t: "בחינה קודמת", s: "", w: "" };
};

/** Resolves which unit and mission a session should start on. */
export const sessionTarget = (s: Hub): { u: number; m: string } => {
  if (s.tm) return { u: s.tm.u, m: s.tm.m };
  const f = focusMission(s);
  const next = s.next;
  if (next) {
    const match = /יחידה\s*(\d)/.exec(next.t);
    const u = match ? Number(match[1]) : f?.unit.n ?? 1;
    return { u, m: next.m };
  }
  return f ? { u: f.unit.n, m: MISS[f.i] } : { u: 7, m: "אש חיה" };
};
