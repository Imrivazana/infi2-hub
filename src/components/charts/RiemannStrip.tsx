"use client";

import { useMemo, useState } from "react";
import { CHECKPOINT_DATE, EXAM_DATE, W } from "@/content/course";
import { fmtMinutes, isoDay, shortDate, today } from "@/lib/hub/dates";
import { dailyMinutes } from "@/lib/hub/selectors";
import type { Hub } from "@/lib/hub/types";
import { useWidth } from "@/lib/hooks/useWidth";
import { ChartTooltip, columnPath } from "./Tooltip";

const DAILY_PACE = Math.round((11 * 60) / 7); // 11 hours a week ≈ 94 minutes a day

/**
 * Study minutes per day from the start of the plan to exam day, drawn as the
 * rectangles of a Riemann sum: the area so far is the time you've put in.
 * Time runs right to left, like the rest of the page.
 */
export function RiemannStrip({ state, height = 200 }: { state: Hub; height?: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const days = useMemo(() => dailyMinutes(state), [state]);
  const todayIso = isoDay(today());
  const todayIdx = days.findIndex((d) => d.iso === todayIso);
  const total = days.reduce((a, d) => a + d.min, 0);
  const studyDays = days.filter((d) => d.min > 0).length;

  const mt = 18, mb = 26, ms = 8, me = 44; // top, bottom, start (right), end (left, axis)
  const iw = Math.max(10, width - ms - me);
  const ih = height - mt - mb;
  const maxMin = Math.max(180, ...days.map((d) => d.min));
  const top = Math.ceil(maxMin / 60) * 60;
  const slot = iw / days.length;
  const bw = Math.max(2, Math.min(24, slot - 2));
  // index 0 sits at the right edge
  const xOf = (i: number) => width - ms - (i + 1) * slot + (slot - bw) / 2;
  const yOf = (m: number) => mt + ih - (m / top) * ih;
  const idxOf = (iso: string) => days.findIndex((d) => d.iso === iso);
  const ticks = Array.from({ length: top / 60 + 1 }, (_, k) => k * 60).filter((v, _, a) => a.length <= 5 || v % 120 === 0);

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const fromRight = rect.right - e.clientX - ms;
    const i = Math.floor(fromRight / slot);
    setHover(i >= 0 && i < days.length ? i : null);
  };

  const h = hover !== null ? days[hover] : null;
  const cp = idxOf(CHECKPOINT_DATE);
  const ex = idxOf(EXAM_DATE);

  return (
    <figure className="m-0">
      <figcaption className="mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <p className="text-[17px] font-semibold">דקות לימוד ביום, עד הבחינה</p>
          <p className="text-sm text-muted">כל עמודה היא יום. השטח עד עכשיו הוא הזמן שכבר השקעת.</p>
        </div>
        <p className="text-sm text-muted">
          <span className="text-2xl font-bold text-ink">{(total / 60).toFixed(1)}</span> שעות · {studyDays} ימי לימוד
        </p>
      </figcaption>
      <div ref={ref} className="relative" dir="ltr">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`דקות לימוד ביום מ-${shortDate(days[0].date)} עד ${shortDate(days[days.length - 1].date)}. סך הכול ${(total / 60).toFixed(1)} שעות ב-${studyDays} ימים.`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          className="block touch-pan-y"
        >
          {ticks.map((v) => (
            <g key={v}>
              <line x1={ms} x2={width - me + 6} y1={yOf(v)} y2={yOf(v)} stroke={v === 0 ? "var(--axis)" : "var(--grid)"} />
              <text x={width - me + 12} y={yOf(v) + 4} fontSize={11} fill="var(--muted)" textAnchor="start" className="num">
                {v === 0 ? "0" : `${v / 60} ש׳`}
              </text>
            </g>
          ))}
          {W.map((w) => {
            const i = idxOf(w[1]);
            if (i < 0) return null;
            const x = width - ms - i * slot;
            return (
              <g key={w[0]}>
                {i > 0 && <line x1={x} x2={x} y1={mt} y2={mt + ih} stroke="var(--grid)" />}
                <text x={x - (7 * slot) / 2} y={height - 8} fontSize={11} fill="var(--muted)" textAnchor="middle">
                  {width < 520 && w[0] % 2 === 0 ? "" : `ש׳ ${w[0]}`}
                </text>
              </g>
            );
          })}
          {todayIdx >= 0 && (
            <rect x={width - ms - (todayIdx + 1) * slot} y={mt} width={slot} height={ih} fill="var(--accent-soft)" opacity={0.7} />
          )}
          {days.map((d, i) =>
            d.min > 0 ? (
              <path
                key={d.iso}
                d={columnPath(xOf(i), yOf(Math.min(d.min, top)), bw, mt + ih - yOf(Math.min(d.min, top)))}
                fill="var(--accent)"
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
            ) : null,
          )}
          <line
            x1={ms}
            x2={width - me + 6}
            y1={yOf(DAILY_PACE)}
            y2={yOf(DAILY_PACE)}
            stroke="var(--muted)"
            strokeWidth={1.5}
            strokeDasharray="6 4"
          />
          <text x={ms + 2} y={yOf(DAILY_PACE) - 6} fontSize={11} fill="var(--muted)" textAnchor="start">
            קצב של 11 ש׳ בשבוע · {fmtMinutes(DAILY_PACE)} ביום
          </text>
          {cp >= 0 && (
            <g>
              <line x1={xOf(cp) + bw / 2} x2={xOf(cp) + bw / 2} y1={mt - 4} y2={mt + ih} stroke="var(--warn)" strokeWidth={1.5} strokeDasharray="6 4" />
              <text x={xOf(cp) + bw / 2 + 5} y={mt + 6} fontSize={11} fill="var(--warn)" fontWeight={600}>
                החלטה 10/1
              </text>
            </g>
          )}
          {ex >= 0 && (
            <g>
              <line x1={xOf(ex) + bw / 2} x2={xOf(ex) + bw / 2} y1={mt - 4} y2={mt + ih} stroke="var(--danger)" strokeWidth={2} />
              <text x={xOf(ex) + bw / 2 + 5} y={mt + 6} fontSize={11} fill="var(--danger)" fontWeight={600}>
                בחינה
              </text>
            </g>
          )}
        </svg>
        {h && hover !== null && (
          <ChartTooltip x={xOf(hover) + bw / 2} y={yOf(Math.min(h.min, top))} width={width}>
            <span dir="rtl" className="block">
              <b>{shortDate(h.date)}</b>
              {h.iso === todayIso ? " · היום" : ""}
              <br />
              {h.min ? `${fmtMinutes(h.min)} · ${h.sessions} ${h.sessions === 1 ? "סשן" : "סשנים"}` : "בלי לימוד"}
            </span>
          </ChartTooltip>
        )}
      </div>
      <details className="mt-2 text-sm text-muted">
        <summary className="cursor-pointer select-none">הצגה כטבלה</summary>
        <table className="mt-2 w-full max-w-md text-start">
          <thead>
            <tr className="text-muted">
              <th className="py-1 text-start font-medium">יום</th>
              <th className="py-1 text-start font-medium">דקות</th>
              <th className="py-1 text-start font-medium">סשנים</th>
            </tr>
          </thead>
          <tbody className="num">
            {days.filter((d) => d.min > 0).map((d) => (
              <tr key={d.iso} className="border-t border-line text-ink">
                <td className="py-1">{shortDate(d.date)}</td>
                <td className="py-1">{d.min}</td>
                <td className="py-1">{d.sessions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
