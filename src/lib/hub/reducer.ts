import { MISS, MT } from "@/content/course";
import { isoDay, shortDate, today } from "./dates";
import { suggestNext, timerElapsed } from "./selectors";
import type { ExamResult, Hub, NextStep, SessionEntry } from "./types";

// Every change to the study state goes through here, so the logic is testable
// and the UI never mutates the document directly.

export type Action =
  | { type: "replace"; state: Hub }
  | { type: "setMission"; u: number; i: number; done: boolean }
  | { type: "toggleSub"; u: number; i: number; k: number }
  | { type: "toggleWeekTask"; w: number; i: number }
  | { type: "setLecture"; key: string; seen: boolean }
  | { type: "markSitting"; key: string; page?: number }
  | { type: "setNext"; next: NextStep }
  | { type: "toggleNextStep"; i: number }
  | { type: "completeNext" }
  | { type: "timerStart"; u: number; m: string; target?: number; now?: number }
  | { type: "timerPause"; now?: number }
  | { type: "timerResume"; now?: number }
  | { type: "timerTarget"; target: number }
  | { type: "timerCancel" }
  | { type: "logSession"; entry: Omit<SessionEntry, "d"> & { d?: string }; stopTimer?: boolean }
  | { type: "setNote"; u: number; text: string }
  | { type: "addKeyQuestion"; u: number; t: string; src?: string; now?: Date }
  | { type: "reviewKeyQuestion"; id: string; solved: boolean; now?: Date }
  | { type: "removeKeyQuestion"; id: string }
  | { type: "flashcard"; i: number; knew: boolean | null; now?: number }
  | { type: "setExam"; id: string; patch: ExamResult };

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

export function reduce(prev: Hub, a: Action): Hub {
  if (a.type === "replace") return a.state;
  const s = clone(prev);
  switch (a.type) {
    case "setMission": {
      s.g[a.u] = { ...(s.g[a.u] ?? {}), [a.i]: a.done };
      return s;
    }
    case "toggleSub": {
      const unit = (s.sub[a.u] ??= {});
      const arr = (unit[a.i] ?? []).slice();
      arr[a.k] = !arr[a.k];
      for (let k = 0; k < arr.length; k++) arr[k] = !!arr[k];
      unit[a.i] = arr;
      return s;
    }
    case "toggleWeekTask": {
      const wk = (s.w[a.w] ??= {});
      wk[a.i] = !wk[a.i];
      return s;
    }
    case "setLecture": {
      s.lec[a.key] = a.seen;
      // Unticking a half also clears the old whole-session key (r1) it may have come from.
      if (!a.seen) {
        const whole = a.key.replace(/^r(\d+)[ab]$/, "r$1");
        if (whole !== a.key) delete s.lec[whole];
      }
      return s;
    }
    case "markSitting": {
      s.lec[a.key] = true;
      if (a.page && a.page > 0) s.pg[a.key] = a.page;
      return s;
    }
    case "setNext": {
      s.next = a.next;
      s.ns = [];
      return s;
    }
    case "toggleNextStep": {
      const ns = s.ns.slice();
      ns[a.i] = !ns[a.i];
      for (let k = 0; k < ns.length; k++) ns[k] = !!ns[k];
      s.ns = ns;
      return s;
    }
    case "completeNext": {
      if (s.next) {
        s.log.unshift({ d: shortDate(today()), m: s.next.m, t: s.next.t });
        s.log = s.log.slice(0, 30);
      }
      s.next = suggestNext(s);
      s.ns = [];
      return s;
    }
    case "timerStart": {
      s.tm = { st: a.now ?? Date.now(), u: a.u, m: a.m, acc: 0, paused: false, target: a.target ?? 50 };
      return s;
    }
    case "timerPause": {
      if (!s.tm || s.tm.paused) return prev;
      const now = a.now ?? Date.now();
      s.tm = { ...s.tm, acc: timerElapsed(s.tm, now), paused: true, st: now };
      return s;
    }
    case "timerResume": {
      if (!s.tm || !s.tm.paused) return prev;
      s.tm = { ...s.tm, paused: false, st: a.now ?? Date.now() };
      return s;
    }
    case "timerTarget": {
      if (!s.tm) return prev;
      s.tm = { ...s.tm, target: a.target };
      return s;
    }
    case "timerCancel": {
      s.tm = null;
      return s;
    }
    case "logSession": {
      const min = Math.round(a.entry.min);
      if (min > 0) {
        const entry: SessionEntry = { d: a.entry.d ?? isoDay(today()), u: a.entry.u, m: a.entry.m, min };
        if (a.entry.pg) entry.pg = a.entry.pg;
        if (a.entry.note?.trim()) entry.note = a.entry.note.trim();
        s.sess.unshift(entry);
        s.sess = s.sess.slice(0, 600);
      }
      if (a.stopTimer) s.tm = null;
      return s;
    }
    case "setNote": {
      s.q[a.u] = a.text;
      return s;
    }
    case "addKeyQuestion": {
      const t = a.t.trim();
      if (!t) return prev;
      s.kq.push({ id: "k" + Date.now().toString(36), u: a.u, t, src: a.src?.trim() ?? "", note: "", st: 0, last: null, add: isoDay(today(a.now)) });
      return s;
    }
    case "reviewKeyQuestion": {
      const q = s.kq.find((x) => x.id === a.id);
      if (!q) return prev;
      q.st = a.solved ? (q.st || 0) + 1 : 0;
      q.last = isoDay(today(a.now));
      return s;
    }
    case "removeKeyQuestion": {
      s.kq = s.kq.filter((x) => x.id !== a.id);
      return s;
    }
    case "flashcard": {
      const k = "t" + a.i;
      const now = a.now ?? Date.now();
      if (a.knew === null) s.fc[k] = { ...(s.fc[k] ?? { r: 0, n: 0 }), l: now };
      else s.fc[k] = { r: a.knew ? 1 : 0, l: now, n: (s.fc[k]?.n ?? 0) + 1 };
      return s;
    }
    case "setExam": {
      s.ex[a.id] = { ...(s.ex[a.id] ?? {}), ...a.patch };
      return s;
    }
  }
}

/** Mission index by name, or -1 for review missions (שליפה, ערבוב…). */
export const missionIndex = (m: string) => MISS.indexOf(m);

export const missionSteps = (m: string) => MT[m]?.s ?? [];
