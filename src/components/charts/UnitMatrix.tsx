"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { MISS, MT, U, rng } from "@/content/course";
import { focusMission, isDone, missionProgress, subChecks, unitDoneCount } from "@/lib/hub/selectors";
import type { Hub } from "@/lib/hub/types";
import { cx } from "../ui";

/**
 * Units × missions. A cell fills with its progress: empty, partly filled by
 * checked steps, solid when the mission is marked done. The next mission to do
 * carries a ring.
 */
export function UnitMatrix({ state, compact }: { state: Hub; compact?: boolean }) {
  const f = focusMission(state);
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[620px] border-separate" style={{ borderSpacing: compact ? "4px" : "6px" }}>
        <thead>
          <tr>
            <th className="w-[34%] text-start text-sm font-medium text-muted">יחידה</th>
            {MISS.map((m) => (
              <th key={m} className="text-center text-sm font-semibold">
                {m}
                {!compact && <span className="block text-[11px] font-normal text-muted">{rng(MT[m].a, MT[m].b)}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {U.map((u) => (
            <tr key={u.n}>
              <th scope="row" className="text-start font-normal">
                <Link href={`/units/${u.n}`} className="group flex items-baseline gap-2 rounded-[8px] py-1 hover:text-accent">
                  <span className="text-lg font-bold tabular-nums">{u.n}</span>
                  <span className="min-w-0 truncate font-medium">{u.t}</span>
                  <span className="ms-auto text-xs text-muted tabular-nums">{unitDoneCount(state, u.n)}/6</span>
                </Link>
              </th>
              {MISS.map((m, i) => {
                const p = missionProgress(state, u.n, i);
                const done = isDone(state, u.n, i);
                const next = f?.unit.n === u.n && f.i === i;
                const steps = subChecks(state, u.n, i).filter(Boolean).length;
                const label = `${m} ביחידה ${u.n}: ${done ? "הושלם" : `${steps} מתוך ${MT[m].s.length} שלבים`}${next ? " · הבא בתור" : ""}`;
                return (
                  <td key={m} className="p-0">
                    <Link
                      href={`/units/${u.n}?m=${i}`}
                      aria-label={label}
                      title={label}
                      className={cx(
                        "relative grid overflow-hidden rounded-[8px] transition-transform hover:scale-[1.04]",
                        compact ? "h-9" : "h-12",
                        done ? "bg-accent text-accent-ink" : "bg-surface-2",
                        next && "ring-2 ring-signal ring-offset-2 ring-offset-surface",
                      )}
                    >
                      {!done && p > 0 && <span className="absolute inset-y-0 start-0 bg-accent-mid/70" style={{ width: `${p * 100}%` }} />}
                      {done && <Check className="relative m-auto size-4" strokeWidth={3} aria-hidden />}
                    </Link>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[3px] bg-surface-2 ring-1 ring-line" />לא התחיל</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[3px] bg-accent-mid/70" />בתהליך, לפי השלבים</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[3px] bg-accent" />הושלם</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[3px] ring-2 ring-signal" />הבא בתור</span>
      </div>
    </div>
  );
}
