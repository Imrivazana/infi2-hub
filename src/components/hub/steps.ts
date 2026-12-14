import { MISS, MT } from "@/content/course";
import type { Action } from "@/lib/hub/reducer";
import { isDone, subChecks } from "@/lib/hub/selectors";
import type { Hub } from "@/lib/hub/types";

/**
 * The step checklist for a mission. Core missions keep their checks per unit;
 * review missions (שליפה, ערבוב…) use the checks of the next-step card.
 */
export function stepModel(s: Hub, u: number, m: string) {
  const steps = MT[m]?.s ?? [];
  const i = MISS.indexOf(m);
  if (i >= 0) {
    const done = isDone(s, u, i);
    const checks = subChecks(s, u, i);
    return {
      steps,
      checked: (k: number) => done || !!checks[k],
      count: done ? steps.length : checks.filter(Boolean).length,
      toggle: (k: number): Action => ({ type: "toggleSub", u, i, k }),
      missionIndex: i,
      done,
    };
  }
  return {
    steps,
    checked: (k: number) => !!s.ns[k],
    count: s.ns.filter(Boolean).length,
    toggle: (k: number): Action => ({ type: "toggleNextStep", i: k }),
    missionIndex: -1,
    done: false,
  };
}

/** Reads "יחידה 3" out of a next-step target. */
export const unitFromText = (t: string, fallback: number) => {
  const m = /יחידה\s*(\d)/.exec(t);
  return m ? Number(m[1]) : fallback;
};
