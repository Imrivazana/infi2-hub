"use client";

import Link from "next/link";
import { L, MISS, U, UNIT_A, UNIT_B, mmnUrl, rng, solUrl, span } from "@/content/course";
import { UnitMatrix } from "@/components/charts/UnitMatrix";
import { ExternalLink, Panel } from "@/components/ui";
import { parseDay, shortDate, today } from "@/lib/hub/dates";
import { focusMission, practicedUnits, unitDoneCount, unitMinutesLeft, unitProgress } from "@/lib/hub/selectors";
import { useHub } from "@/lib/hub/store";

export function UnitsView() {
  const { state } = useHub();
  const left = U.reduce((a, u) => a + unitMinutesLeft(state, u.n), 0);
  const f = focusMission(state);
  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Figure value={`${practicedUnits(state)}/7`} label="יחידות שתורגלו" />
        <Figure value={`כ-${Math.round(left / 60)} ש׳`} label="נשארו בכל היחידות" />
        <Figure value={rng(UNIT_A, UNIT_B)} label="יחידה מלאה, כולל ישיבות הקלטה" />
      </div>
      <Panel title="7 יחידות × 6 משימות">
        <p className="-mt-2 mb-3 text-sm text-muted">כל משבצת היא משימה ביחידה. לחיצה פותחת את היחידה על המשימה הזו.</p>
        <UnitMatrix state={state} />
      </Panel>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {U.map((u) => {
          const solOpen = today() >= parseDay(u.s);
          return (
            <Link
              key={u.n}
              href={`/units/${u.n}`}
              className="group rounded-[14px] border border-line bg-surface p-5 transition-colors hover:border-accent"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-[40px] leading-none font-bold text-accent">{u.n}</span>
                <span className="min-w-0">
                  <span className="block text-lg font-semibold">{u.t}</span>
                  <span className="block text-sm text-muted">
                    {u.b}
                    {u.x && <span className="text-danger"> · {u.x}</span>}
                  </span>
                </span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-accent" style={{ width: `${unitProgress(state, u.n) * 100}%` }} />
              </div>
              <p className="mt-2 flex justify-between text-sm text-muted">
                <span>
                  {unitDoneCount(state, u.n)} מתוך {MISS.length} משימות
                  {f?.unit.n === u.n && <span className="font-medium text-ink"> · הבא: {MISS[f.i]}</span>}
                </span>
                <span className="num">כ-{Math.max(0, Math.round(unitMinutesLeft(state, u.n) / 30) / 2)} ש׳</span>
              </p>
              <p className="mt-3 text-[13px] text-muted">
                רגב {span(u.r[0], u.r[1])} · גרינשטיין {span(u.g[0], u.g[1])} · פתרון ממ״ן {u.n <= 2 || solOpen ? "זמין" : `מ-${shortDate(parseDay(u.s))}`}
              </p>
            </Link>
          );
        })}
      </div>
      <Panel title="קבצים לכל יחידה">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 text-start font-medium">יחידה</th>
                <th className="py-2 text-start font-medium">ממ״ן</th>
                <th className="py-2 text-start font-medium">פתרון</th>
                <th className="py-2 text-start font-medium">הקלטות</th>
              </tr>
            </thead>
            <tbody>
              {U.map((u) => (
                <tr key={u.n} className="border-t border-line">
                  <td className="py-2.5 font-medium">
                    {u.n}. {u.t}
                  </td>
                  <td className="py-2.5">
                    <ExternalLink href={mmnUrl(u.n)}>ממ״ן 0{u.n}</ExternalLink>
                  </td>
                  <td className="py-2.5">
                    {u.n <= 2 ? (
                      <ExternalLink href={solUrl(u.n)}>פתרון</ExternalLink>
                    ) : today() >= parseDay(u.s) ? (
                      <ExternalLink href={L.sol}>פתרונות</ExternalLink>
                    ) : (
                      <span className="text-muted">עולה ב-{shortDate(parseDay(u.s))}</span>
                    )}
                  </td>
                  <td className="py-2.5">
                    <ExternalLink href={L.regev}>
                      רגב {span(u.r[0], u.r[1])}
                    </ExternalLink>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-[14px] border border-line bg-surface p-4">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-1 text-[32px] leading-tight font-bold">{value}</p>
    </div>
  );
}
