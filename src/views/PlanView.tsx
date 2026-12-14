"use client";

import { useState } from "react";
import { PLAN, W, bidi, span } from "@/content/course";
import { WeeklyBars } from "@/components/charts/WeeklyBars";
import { CheckRow, Meter, Panel, cx } from "@/components/ui";
import { parseDay, shortDate } from "@/lib/hub/dates";
import { currentWeek, daysToCheckpoint, practicedUnits, unitsCovered, weekTasksDone } from "@/lib/hub/selectors";
import { useHub } from "@/lib/hub/store";

export function PlanView() {
  const { state, dispatch } = useHub();
  const cw = currentWeek();
  const [sel, setSel] = useState(cw ? cw[0] : 11);
  const w = W[sel - 1];
  const t = state.w[w[0]] ?? {};
  const covered = unitsCovered(state);
  const planned = cw ? PLAN[cw[0] - 1] : 7;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <Panel className="lg:col-span-12" title="11 שבועות עד הבחינה">
        <div className="grid grid-cols-11 gap-1.5" role="tablist" aria-label="שבועות">
          {W.map((x) => {
            const done = weekTasksDone(state, x);
            const all = done === x[5].length;
            const isCur = cw?.[0] === x[0];
            return (
              <button
                key={x[0]}
                type="button"
                role="tab"
                aria-selected={sel === x[0]}
                onClick={() => setSel(x[0])}
                className={cx(
                  "relative h-16 overflow-hidden rounded-[10px] border text-start transition-colors",
                  sel === x[0] ? "border-ink" : "border-line hover:border-accent",
                  all ? "bg-accent text-accent-ink" : "bg-surface",
                )}
              >
                <span className="block px-2 pt-1.5 text-lg leading-none font-bold">{x[0]}</span>
                <span className={cx("block px-2 text-[11px]", all ? "opacity-80" : "text-muted")}>{shortDate(parseDay(x[1]))}</span>
                {!all && done > 0 && <span className="absolute inset-x-0 bottom-0 h-1 bg-accent" style={{ width: `${(done / x[5].length) * 100}%` }} />}
                {isCur && <span className="absolute top-1.5 end-1.5 size-2 rounded-full bg-danger" aria-label="השבוע" />}
              </button>
            );
          })}
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <p className="text-sm text-muted">
              {span(shortDate(parseDay(w[1])), shortDate(parseDay(w[2])))}
              {cw?.[0] === w[0] && " · השבוע"}
            </p>
            <p className="mt-1 text-2xl font-bold">
              שבוע {w[0]}: יחידות {w[4]}
            </p>
            <p className="mt-1">
              <span className="rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent">{w[3]}</span>
            </p>
            {w[6] && <p className="mt-3 rounded-[10px] bg-warn-soft px-3 py-2 text-sm font-medium text-warn">{w[6]}</p>}
          </div>
          <ul className="divide-y divide-line">
            {w[5].map((task, i) => (
              <li key={i}>
                <CheckRow checked={!!t[i]} onToggle={() => dispatch({ type: "toggleWeekTask", w: w[0], i })}>
                  {task}
                </CheckRow>
              </li>
            ))}
          </ul>
        </div>
      </Panel>

      <Panel className="lg:col-span-8" title="שעות לימוד בשבוע">
        <p className="-mt-2 mb-2 text-sm text-muted">היעד במעבר הראשון: בין 11 ל-16 שעות בשבוע.</p>
        <WeeklyBars state={state} />
      </Panel>

      <Panel className="lg:col-span-4" title="הקצב מול התוכנית">
        <p className="text-[44px] leading-none font-bold">
          {covered.toFixed(1)}
          <span className="text-lg font-semibold text-muted"> / {planned} יחידות</span>
        </p>
        <p className="mt-2 text-sm text-muted">
          {covered >= planned ? "בקצב או לפניו." : `חסרות ${(planned - covered).toFixed(1)} יחידות לקצב של סוף השבוע.`} יחידות שתורגלו: {practicedUnits(state)}.
        </p>
        <Meter className="mt-4" value={covered} max={7} label="יחידות שכוסו מתוך 7" marks={[{ at: planned, label: "התוכנית" }]} />
        <div className="mt-6 rounded-[12px] bg-warn-soft p-4">
          <p className="font-semibold text-warn">נקודת החלטה: שבת 10/1 · בעוד {daysToCheckpoint()} ימים</p>
          <p className="mt-1 text-sm">
            אם יש לפחות 5 יחידות עם &quot;תרגול&quot; מסומן, ממשיכים ל-18/2. אם לא, עוברים ל-8/4 בלי רגשות אשם ומאריכים את התוכנית.
          </p>
        </div>
      </Panel>

      <Panel className="lg:col-span-12" title="איך עובדים">
        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <p className="font-semibold">בכל סשן</p>
            <ol className="mt-2 list-decimal space-y-1 ps-5 text-[15px]">
              <li>פותחים את &quot;היום&quot; ולוחצים על התחלת סשן.</li>
              <li>{bidi("חימום: 3–5 משפטים מהזיכרון, או טעויות ישנות.")}</li>
              <li>המשימה עצמה, שלב אחר שלב.</li>
              <li>טעויות ליומן, משפטים חדשים לקובץ המשפטים.</li>
              <li>סיום הסשן: דקות, מה הושלם, והצעד הבא עם צעד ראשון קטנטן.</li>
            </ol>
          </div>
          <div>
            <p className="font-semibold">כמה זמן זה</p>
            <p className="mt-2 text-[15px]">
              {bidi("יחידה מלאה לוקחת בערך 11–16 שעות, ומזה 3–5 שעות הן ישיבות הקלטה: כל מפגש של 3 שעות מתחלק לשתי ישיבות של כשעה במהירות 1.5. בקצב של יחידה לשבוע זה 11–16 שעות בשבוע.")}
            </p>
          </div>
          <div>
            <p className="font-semibold">שבוע רע</p>
            <p className="mt-2 text-[15px]">שתי ישיבות של 45 דקות: שליפה ותרגיל אחד מהיומן. שבוע כזה הוא חלק מהתוכנית, לא כישלון.</p>
          </div>
        </div>
      </Panel>
    </div>
  );
}
