"use client";

import { CalendarCheck2, CalendarX2, CheckCheck, Pencil, Play, Timer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DT, LONG, MT, THM, WEEK_TARGET, span, type DayType } from "@/content/course";
import { RiemannStrip } from "@/components/charts/RiemannStrip";
import { UnitMatrix } from "@/components/charts/UnitMatrix";
import { NextStepDialog } from "@/components/hub/NextStepDialog";
import { stepModel, unitFromText } from "@/components/hub/steps";
import { Button, CheckRow, Chip, Meter, Panel, cx } from "@/components/ui";
import { clock, fmtMinutes, hoursOneDecimal, parseDay, shortDate } from "@/lib/hub/dates";
import {
  currentWeek,
  daysToCheckpoint,
  daysToExam,
  dueKeyQuestions,
  focusMission,
  minutesThisWeek,
  minutesToday,
  plannedUnitsNow,
  practicedUnits,
  sessionTarget,
  suggestNext,
  theoremsKnown,
  timerElapsed,
} from "@/lib/hub/selectors";
import { useHub, useNow } from "@/lib/hub/store";

export function TodayView() {
  const { state } = useHub();
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <Hero className="lg:col-span-8" />
      <StatTiles className="lg:col-span-4" />
      <Panel className="lg:col-span-12">
        <RiemannStrip state={state} />
      </Panel>
      <DayCard className="lg:col-span-4" />
      <WeekCard className="lg:col-span-4" />
      <RecentCard className="lg:col-span-4" />
      <Panel
        className="lg:col-span-12"
        title="יחידות ומשימות"
        action={
          <Link href="/units" className="text-sm font-medium text-accent hover:underline">
            לכל היחידות
          </Link>
        }
      >
        <UnitMatrix state={state} compact />
      </Panel>
    </div>
  );
}

function Hero({ className }: { className?: string }) {
  const { state, dispatch, day } = useHub();
  const router = useRouter();
  const [editing, setEditing] = useState<null | "edit" | "after">(null);
  const now = useNow(1000, !!state.tm && !state.tm.paused);
  const next = state.next;
  const target = sessionTarget(state);
  const unit = next ? unitFromText(next.t, target.u) : target.u;
  const model = next ? stepModel(state, unit, next.m) : null;
  const tight = next && ["wk", "an", "bad"].includes(day.type) && LONG.includes(next.m);

  const start = () => {
    if (!state.tm) dispatch({ type: "timerStart", u: unit, m: next?.m ?? target.m });
    router.push("/session");
  };

  return (
    <section className={cx("relative overflow-hidden rounded-[22px] bg-hero p-6 text-hero-ink sm:p-8", className)}>
      {state.tm ? (
        <div className="flex h-full flex-col">
          <p className="text-hero-muted">{state.tm.paused ? "סשן מושהה" : "סשן פעיל"} · יחידה {state.tm.u}</p>
          <p className="mt-1 text-[clamp(40px,5vw,60px)] leading-none font-bold">{state.tm.m}</p>
          <p className="num mt-4 text-[clamp(56px,8vw,96px)] leading-none font-bold tracking-tight">{clock(timerElapsed(state.tm, now))}</p>
          <div className="mt-auto flex flex-wrap gap-3 pt-6">
            <Button variant="signal" size="lg" icon={<Timer className="size-5" aria-hidden />} onClick={() => router.push("/session")}>
              חזרה לסשן
            </Button>
          </div>
        </div>
      ) : next ? (
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-4">
            <p className="text-hero-muted">הצעד הבא, כפי שכתבת בסוף הסשן הקודם</p>
            {model && model.steps.length > 0 && (
              <span className="num shrink-0 rounded-full bg-white/12 px-3 py-1 text-sm">
                {model.count}/{model.steps.length} שלבים
              </span>
            )}
          </div>
          <p className="mt-2 text-[clamp(44px,6vw,72px)] leading-[0.95] font-bold tracking-tight">{next.m}</p>
          {next.t && <p className="mt-2 text-[clamp(18px,2vw,24px)] font-medium">{next.t}</p>}
          <p className="mt-5 rounded-[12px] bg-white/12 px-4 py-3 text-[17px]">
            <span className="font-semibold">צעד ראשון: </span>
            {next.s || "עוד לא נכתב. מה הפעולה הכי קטנה שתתחיל אותך?"}
          </p>
          <p className="mt-3 text-sm text-hero-muted">
            {next.w ? `מתי: ${next.w}` : "מתי: לא נקבע"}
            {MT[next.m] && ` · ${MT[next.m].t}`}
          </p>
          {tight && (
            <p className="mt-3 text-sm font-medium text-signal">
              היום ({DT[day.type][0]}) קצר מדי ל{next.m}. כדאי שליפה של יחידות קודמות, ולהשאיר את {next.m} לחלון ארוך.
            </p>
          )}
          <div className="mt-auto flex flex-wrap gap-3 pt-6">
            <Button variant="signal" size="lg" icon={<Play className="size-5 fill-current" aria-hidden />} onClick={start}>
              התחלת סשן
            </Button>
            <Button
              size="lg"
              className="border-white/30 bg-transparent text-hero-ink hover:border-white hover:text-hero-ink"
              icon={<CheckCheck className="size-5" aria-hidden />}
              onClick={() => {
                dispatch({ type: "completeNext" });
                setEditing("after");
              }}
            >
              בוצע
            </Button>
            <Button
              size="lg"
              variant="ghost"
              className="text-hero-ink/85 hover:bg-white/10 hover:text-hero-ink"
              icon={<Pencil className="size-4" aria-hidden />}
              onClick={() => setEditing("edit")}
            >
              עריכה
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <p className="text-[32px] font-bold">מה עושים בפעם הבאה?</p>
          <Button variant="signal" size="lg" className="mt-6" onClick={() => setEditing("edit")}>
            כתיבת הצעד הבא
          </Button>
        </div>
      )}
      <NextStepDialog
        open={editing !== null}
        title={editing === "after" ? "יפה. מה הצעד הבא?" : "עריכת הצעד הבא"}
        initial={editing === "after" ? state.next ?? suggestNext(state) : next ?? suggestNext(state)}
        onClose={() => setEditing(null)}
        onSave={(v) => {
          dispatch({ type: "setNext", next: v });
          setEditing(null);
        }}
      />
    </section>
  );
}

function Stat({
  value,
  label,
  sub,
  tone,
  href,
  children,
}: {
  value: React.ReactNode;
  label: string;
  sub?: React.ReactNode;
  tone?: "danger";
  href?: "/review" | "/plan" | "/units";
  children?: React.ReactNode;
}) {
  const body = (
    <>
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className={cx("mt-1 text-[clamp(34px,3.4vw,46px)] leading-none font-bold tracking-tight", tone === "danger" && "text-danger")}>{value}</p>
      {sub && <p className="mt-2 text-[13px] text-muted">{sub}</p>}
      {children}
    </>
  );
  const cls = "flex flex-col rounded-[14px] border border-line bg-surface p-4";
  return href ? (
    <Link href={href} className={cx(cls, "transition-colors hover:border-accent")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function StatTiles({ className }: { className?: string }) {
  const { state } = useHub();
  const week = minutesThisWeek(state);
  const due = dueKeyQuestions(state).length;
  return (
    <div className={cx("grid grid-cols-2 gap-3", className)}>
      <Stat value={daysToExam()} label="ימים לבחינה" tone="danger" sub={`חמישי 18/2 · החלטה בעוד ${daysToCheckpoint()} ימים`} />
      <Stat value={<>{hoursOneDecimal(week)}<span className="text-lg font-semibold text-muted"> ש׳</span></>} label="למידה השבוע" href="/plan">
        <Meter
          className="mt-3"
          value={week}
          max={WEEK_TARGET[1]}
          label="שעות השבוע מול יעד של 11 עד 16"
          marks={[{ at: WEEK_TARGET[0], label: "11" }]}
        />
      </Stat>
      <Stat value={<span dir="ltr" className="inline-block">{practicedUnits(state)}<span className="text-lg font-semibold text-muted">/7</span></span>} label="יחידות שתורגלו" href="/units" sub={`לפי התוכנית: ${plannedUnitsNow()} עד סוף השבוע`} />
      <Stat
        value={due}
        label="שאלות לחזרה היום"
        href="/review"
        sub={`משפטים שידעת: ${theoremsKnown(state, null)} מתוך ${THM.length}`}
      />
    </div>
  );
}

function DayCard({ className }: { className?: string }) {
  const { day, calendar } = useHub();
  const d = DT[day.type];
  return (
    <Panel className={className} id="day">
      <p className="text-sm font-medium text-muted">סוג היום</p>
      <p className="mt-1 text-[28px] leading-tight font-bold">{d[0]}</p>
      <p className="mt-2 text-[17px] font-semibold text-accent">{d[1]}</p>
      <p className="mt-1">{d[2]}</p>
      {calendar.shiftsToday.length > 0 && (
        <ul className="mt-3 grid gap-1 text-sm">
          {calendar.shiftsToday.map((e) => (
            <li key={e.start} className="flex items-center gap-2 text-muted">
              <CalendarCheck2 className="size-4 text-accent" aria-hidden />
              <span className="font-medium text-ink">{e.title}</span>
              <span className="num">
                {span(
                  new Date(e.start).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }),
                  new Date(e.end).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }),
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="בחירה ידנית של סוג היום">
        {(Object.keys(DT) as DayType[]).map((k) => (
          <Chip key={k} pressed={day.type === k} onClick={() => day.setManual(day.source === "manual" && day.type === k ? null : k)}>
            {DT[k][0]}
          </Chip>
        ))}
      </div>
      <p className="mt-3 text-[13px] text-muted">
        {calendar.status === "reconnect" ? (
          <span className="inline-flex flex-wrap items-center gap-2">
            <CalendarX2 className="size-4" aria-hidden /> יומן Google צריך אישור מחדש.
            <button type="button" className="font-medium text-accent underline" onClick={calendar.reconnect}>
              לחיבור היומן
            </button>
          </span>
        ) : day.source === "calendar" ? (
          "זוהה מיומן Google. אפשר לבחור ידנית."
        ) : day.source === "manual" ? (
          <>
            נבחר ידנית להיום.{" "}
            <button type="button" className="font-medium text-accent underline" onClick={() => day.setManual(null)}>
              חזרה לזיהוי מהיומן
            </button>
          </>
        ) : (
          "אפשר לבחור ידנית. כשיומן Google מחובר, היום מזוהה לבד."
        )}
      </p>
    </Panel>
  );
}

function WeekCard({ className }: { className?: string }) {
  const { state, dispatch } = useHub();
  const w = currentWeek();
  if (!w) return <Panel className={className} title="התוכנית הסתיימה">בהצלחה בבחינה.</Panel>;
  const t = state.w[w[0]] ?? {};
  return (
    <Panel
      id="main-week"
      className={className}
      title={`שבוע ${w[0]} מתוך 11`}
      action={
        <Link href="/plan" className="text-sm font-medium text-accent hover:underline">
          לתוכנית
        </Link>
      }
    >
      <p className="-mt-2 text-sm text-muted">
        {span(shortDate(parseDay(w[1])), shortDate(parseDay(w[2])))} · {w[3]} · יחידות {w[4]}
      </p>
      {w[6] && <p className="mt-2 rounded-[10px] bg-warn-soft px-3 py-2 text-sm font-medium text-warn">{w[6]}</p>}
      <ul className="mt-2 divide-y divide-line">
        {w[5].map((task, i) => (
          <li key={i}>
            <CheckRow checked={!!t[i]} onToggle={() => dispatch({ type: "toggleWeekTask", w: w[0], i })}>
              {task}
            </CheckRow>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function RecentCard({ className }: { className?: string }) {
  const { state } = useHub();
  const f = focusMission(state);
  return (
    <Panel
      className={className}
      title="סשנים אחרונים"
      action={
        <Link href="/session" className="text-sm font-medium text-accent hover:underline">
          לסשן
        </Link>
      }
    >
      <div className="-mt-1 flex gap-6">
        <p>
          <span className="block text-sm text-muted">היום</span>
          <span className="text-2xl font-bold">{fmtMinutes(minutesToday(state))}</span>
        </p>
        <p>
          <span className="block text-sm text-muted">השבוע</span>
          <span className="text-2xl font-bold">{fmtMinutes(minutesThisWeek(state))}</span>
        </p>
      </div>
      {state.sess.length ? (
        <ul className="mt-3 divide-y divide-line text-sm">
          {state.sess.slice(0, 5).map((x, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-2">
              <span>
                <span className="font-medium">{x.m}</span> <span className="text-muted">· יחידה {x.u}</span>
              </span>
              <span className="num text-muted">
                {shortDate(parseDay(x.d))} · {fmtMinutes(x.min)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted">עוד אין סשנים. הסשן הראשון מתחיל מהכפתור הצהוב.</p>
      )}
      {f && <p className="mt-3 text-[13px] text-muted">הבא בסדר היחידות: {f.unit.n}. {f.unit.t}</p>}
    </Panel>
  );
}
