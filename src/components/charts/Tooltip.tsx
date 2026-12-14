"use client";

import type { ReactNode } from "react";

/** Positioned tooltip for SVG charts; x/y are in the chart's pixel space. */
export function ChartTooltip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const left = Math.min(Math.max(x, 80), width - 80);
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-[10px] border border-line bg-surface px-3 py-2 text-[13px] whitespace-nowrap shadow-[0_6px_24px_rgba(8,12,30,0.16)]"
      style={{ left, top: y - 10 }}
    >
      {children}
    </div>
  );
}

/** Path for a column with a 4px rounded top and a square base. */
export function columnPath(x: number, y: number, w: number, h: number, r = 4) {
  if (h <= 0) return "";
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}
