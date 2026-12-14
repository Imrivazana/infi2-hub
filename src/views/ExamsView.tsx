"use client";

import { Check } from "lucide-react";
import { EX, EXAM_DATES, L, bidi, exUrl } from "@/content/course";
import { ExternalLink, Panel, cx } from "@/components/ui";
import { parseDay } from "@/lib/hub/dates";
import { daysToExam, examStats, examUse } from "@/lib/hub/selectors";
import { useHub } from "@/lib/hub/store";

export function ExamsView() {
  const { state, dispatch } = useHub();
  const st = examStats(state);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="grid grid-cols-3 gap-3 lg:col-span-12">
        <Big value={`${st.done}/${st.total}`} label="בחינות שנפתרו" />
        <Big value={st.avg ?? "—"} label="ממוצע ציונים" />
        <Big value={daysToExam()} label="ימים לבחינה" danger />
      </div>
      <Panel className="lg:col-span-8" title="בחינות קודמות">
        <p className="-mt-2 mb-3 text-sm text-muted">
          {bidi("1–8 לתרגול לפי נושא, 9–16 לאש חיה בתנאי בחינה, 17–18 שמורות לסוף. כל הקבצים באתר הקורס.")}
        </p>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 text-start font-medium">#</th>
                <th className="py-2 text-start font-medium">בחינה</th>
                <th className="py-2 text-start font-medium">שימוש</th>
                <th className="py-2 text-start font-medium">קבצים</th>
                <th className="py-2 text-start font-medium">נפתרה</th>
                <th className="py-2 text-start font-medium">ציון</th>
              </tr>
            </thead>
            <tbody>
              {EX.map((e, i) => {
                const r = state.ex[e[0]] ?? {};
                const score = typeof r.s === "number" ? r.s : null;
                return (
                  <tr key={e[0]} className="border-t border-line">
                    <td className="num py-2 text-muted">{i + 1}</td>
                    <td className="py-2 font-semibold" dir="ltr">
                      <span className="block text-start">{e[0]}</span>
                    </td>
                    <td className="py-2">
                      <span
                        className={cx(
                          "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                          i < 8 ? "bg-surface-2 text-ink" : i < 16 ? "bg-accent-soft text-accent" : "bg-warn-soft text-warn",
                        )}
                      >
                        {examUse(i)}
                      </span>
                    </td>
                    <td className="py-2">
                      <span className="flex gap-3">
                        <ExternalLink href={exUrl(e[1], e[0])}>בחינה</ExternalLink>
                        <ExternalLink href={exUrl(e[2], "solution-" + e[0])}>פתרון</ExternalLink>
                      </span>
                    </td>
                    <td className="py-2">
                      <button
                        type="button"
                        aria-pressed={!!r.d}
                        aria-label={`בחינה ${e[0]} נפתרה`}
                        onClick={() => dispatch({ type: "setExam", id: e[0], patch: { d: !r.d } })}
                        className={cx(
                          "grid size-8 place-items-center rounded-[8px] border-2",
                          r.d ? "border-accent bg-accent text-accent-ink" : "border-line hover:border-accent",
                        )}
                      >
                        {r.d && <Check className="size-4" strokeWidth={3} />}
                      </button>
                    </td>
                    <td className="py-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          inputMode="numeric"
                          aria-label={`ציון ${e[0]}`}
                          key={`${e[0]}-${r.s ?? ""}`}
                          defaultValue={score ?? ""}
                          onBlur={(ev) => {
                            const v = ev.target.value.trim();
                            const next = v === "" ? "" : Math.max(0, Math.min(100, Number(v)));
                            if (next !== (r.s ?? "")) dispatch({ type: "setExam", id: e[0], patch: { s: next, d: v === "" ? r.d : true } });
                          }}
                          className="num h-9 w-16 rounded-[8px] border border-line bg-surface px-2 text-center focus:border-accent focus:outline-none"
                        />
                        {score !== null && (
                          <span className="hidden h-2 w-20 overflow-hidden rounded-full bg-surface-2 sm:block" aria-hidden>
                            <span className={cx("block h-full rounded-full", score >= 60 ? "bg-accent" : "bg-danger")} style={{ width: `${score}%` }} />
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3">
          <ExternalLink href={L.exams}>כל הבחינות באתר הקורס</ExternalLink>
        </p>
      </Panel>
      <div className="grid content-start gap-5 lg:col-span-4">
        <Panel title="מועדי בחינה">
          <ul className="grid gap-2">
            {EXAM_DATES.map((d, i) => (
              <li key={d.moed} className={cx("rounded-[12px] p-3", i === 0 ? "bg-danger-soft" : "bg-surface-2")}>
                <span className={cx("block text-lg font-bold", i === 0 && "text-danger")}>
                  {parseDay(d.date).toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "numeric", year: "numeric" })}
                </span>
                <span className="text-sm text-muted">
                  מועד {d.moed} · {d.note}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted">
            ההרשמה דרך <ExternalLink href={L.sheilta}>שאילתא</ExternalLink> בלבד, וצריך תמונה במערכת.
          </p>
        </Panel>
        <Panel title="מה מותר להכניס">
          <p className="text-sm leading-relaxed">
            ספרי אינפי 2 עם מפתח המונחים, ספרי אינפי 1 עם חוברת ההגדרות והמשפטים, מחשבון מדעי, מרקר ודגלונים, והערות קצרות בכתב יד. אסור כל חומר מודפס אחר.
          </p>
          <p className="mt-2 text-sm">
            <ExternalLink href={L.allowed}>חומר העזר המותר באתר</ExternalLink>
          </p>
        </Panel>
        <Panel title="אש חיה, בקצרה">
          <ol className="list-decimal space-y-1 ps-5 text-sm">
            <li>רק חומר העזר המותר, טלפון בחדר אחר.</li>
            <li>טיימר ל-3 שעות, את כל הבחינה ברצף.</li>
            <li>בדיקה מול הפתרון וציון בטבלה.</li>
            <li>תחקיר: נושאים חלשים ליומן הטעויות.</li>
          </ol>
        </Panel>
      </div>
    </div>
  );
}

function Big({ value, label, danger }: { value: React.ReactNode; label: string; danger?: boolean }) {
  return (
    <div className="rounded-[14px] border border-line bg-surface p-4">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className={cx("mt-1 text-[clamp(28px,3.4vw,44px)] leading-none font-bold", danger && "text-danger")}>{value}</p>
    </div>
  );
}
