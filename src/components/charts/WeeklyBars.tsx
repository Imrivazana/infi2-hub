"use client";

import { useState } from "react";
import { W, WEEK_TARGET, span } from "@/content/course";
import { fmtMinutes, parseDay, shortDate } from "@/lib/hub/dates";
import { currentWeek, weeklyMinutes } from "@/lib/hub/selectors";
import type { Hub } from "@/lib/hub/types";
import { useWidth } from "@/lib/hooks/useWidth";
import { ChartTooltip, columnPath } from "./Tooltip";

/** Hours per plan week against the 11–16 hour target band. */
export function WeeklyBars({ state, height = 220 }: { state: Hub; height?: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const data = weeklyMinutes(state);
  const cw = currentWeek();
  const mt = 16, mb = 28, ms = 8, me = 40;
  const iw = Math.max(10, width - ms - me);
  const ih = height - mt - mb;
  const top = Math.max(18 * 60, ...data.map((d) => d.min));
  const topH = Math.ceil(top / 240) * 4;
  const slot = iw / data.length;
  const bw = Math.min(24, slot - 6);
  const xOf = (i: number) => width - ms - (i + 1) * slot + (slot - bw) / 2;
  const yOf = (m: number) => mt + ih - (m / (topH * 60)) * ih;
  const ticks = Array.from({ length: topH / 4 + 1 }, (_, k) => k * 4);
  const h = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="relative" dir="ltr">
      <svg width={width} height={height} role="img" aria-label="שעות לימוד בכל שבוע בתוכנית, מול יעד של 11 עד 16 שעות" className="block">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={ms} x2={width - me + 6} y1={yOf(v * 60)} y2={yOf(v * 60)} stroke={v === 0 ? "var(--axis)" : "var(--grid)"} />
            <text x={width - me + 12} y={yOf(v * 60) + 4} fontSize={11} fill="var(--muted)" className="num">
              {v}
            </text>
          </g>
        ))}
        {WEEK_TARGET.map((t) => (
          <g key={t}>
            <line x1={ms} x2={width - me + 6} y1={yOf(t)} y2={yOf(t)} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={ms + 2} y={yOf(t) - 5} fontSize={11} fill="var(--muted)">
              {t / 60} ש׳
            </text>
          </g>
        ))}
        {data.map((d, i) => (
          <g key={d.week} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            <rect x={width - ms - (i + 1) * slot} y={mt} width={slot} height={ih} fill="transparent" />
            {cw?.[0] === d.week && <rect x={width - ms - (i + 1) * slot + 1} y={mt} width={slot - 2} height={ih} fill="var(--accent-soft)" opacity={0.6} rx={6} />}
            <path d={columnPath(xOf(i), yOf(d.min), bw, mt + ih - yOf(d.min))} fill="var(--accent)" />
            <text x={xOf(i) + bw / 2} y={height - 8} fontSize={11} fill={cw?.[0] === d.week ? "var(--ink)" : "var(--muted)"} textAnchor="middle" fontWeight={cw?.[0] === d.week ? 700 : 400}>
              {d.week}
            </text>
          </g>
        ))}
      </svg>
      {h && hover !== null && (
        <ChartTooltip x={xOf(hover) + bw / 2} y={yOf(h.min)} width={width}>
          <span dir="rtl" className="block">
            <b>שבוע {h.week}</b> · {span(shortDate(parseDay(W[hover][1])), shortDate(parseDay(W[hover][2])))}
            <br />
            {h.min ? fmtMinutes(h.min) : "עוד אין"}
          </span>
        </ChartTooltip>
      )}
    </div>
  );
}
