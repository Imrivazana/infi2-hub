"use client";

import { Pause, Play, Plus, Square, Sun, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ALLM, MISS, MT, U, WEEK_TARGET, bidi } from "@/content/course";
import { AddKeyQuestion } from "@/components/hub/KeyQuestions";
import { NextStepFields } from "@/components/hub/NextStepDialog";
import { NotesBox } from "@/components/hub/NotesBox";
import { NextSittingCard } from "@/components/hub/Sittings";
import { stepModel } from "@/components/hub/steps";
import { Button, CheckRow, Dialog, ExternalLink, Field, Meter, Panel, cx, inputClass } from "@/components/ui";
import { clock, fmtMinutes, parseDay, shortDate } from "@/lib/hub/dates";
import {
  isDone,
  minutesThisWeek,
  minutesToday,
  missionResource,
  nextSitting,
  sessionTarget,
  suggestNext,
  timerElapsed,
  unitByN,
} from "@/lib/hub/selectors";
import { useHub, useNow } from "@/lib/hub/store";
import type { NextStep } from "@/lib/hub/types";

const TARGETS = [25, 50, 75, 90, 0];

export function SessionView() {
  const { state } = useHub();
  const tm = state.tm;
  const initial = sessionTarget(state);
  const [pick, setPick] = useState(initial);
  const u = tm ? tm.u : pick.u;
  const m = tm ? tm.m : pick.m;
  const [wrapUp, setWrapUp] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-5">
      <SessionPicker u={u} m={m} locked={!!tm} onChange={setPick} />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <TimerPanel u={u} m={m} onFinish={() => setWrapUp(true)} className="lg:col-span-7" />
        <StepsPanel u={u} m={m} className="lg:sticky lg:top-20 lg:col-span-5 lg:row-span-4" />
        <Panel title={`שאלות פתוחות · יחידה ${u}`} className="lg:col-span-7">
          <NotesBox unit={u} rows={4} />
        </Panel>
        <LogPanel u={u} m={m} className="lg:col-span-7" />
        <Panel title="שאלת מפתח חדשה" className="lg:col-span-7">
          <p className="-mt-2 text-sm text-muted">שאלה שחייבים לדעת לפתור לבד. היא תחזור אליך בחזרה המרווחת.</p>
          <AddKeyQuestion unit={u} />
        </Panel>
      </div>
      {wrapUp && tm && <WrapUpDialog u={u} m={m} onClose={() => setWrapUp(false)} onDone={() => setWrapUp(false)} />}
      {!tm && state.sess.length === 0 && (
        <p className="text-center text-sm text-muted">
          טיפ: מקש הרווח מתחיל ומשהה את הטיימר.{" "}
          <Link href="/" className="text-accent underline">
            חזרה להיום
          </Link>
        </p>
      )}
      <KeyboardShortcuts onFinish={() => setWrapUp(true)} u={u} m={m} />
      <TitleClock />
    </div>
  );
}

function SessionPicker({
  u,
  m,
  locked,
  onChange,
}: {
  u: number;
  m: string;
  locked: boolean;
  onChange: (v: { u: number; m: string }) => void;
}) {
  const { state } = useHub();
  const unit = unitByN(u);
  return (
    <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
      <div className="w-full sm:w-auto">
        <p className="text-sm font-medium text-muted">יחידה</p>
        <div className="mt-1.5 grid grid-cols-7 gap-1.5 sm:flex" role="radiogroup" aria-label="יחידה">
          {U.map((x) => (
            <button
              key={x.n}
              type="button"
              role="radio"
              aria-checked={x.n === u}
              disabled={locked && x.n !== u}
              title={x.t}
              onClick={() => onChange({ u: x.n, m })}
              className={cx(
                "grid h-11 place-items-center rounded-[10px] border text-lg font-bold transition-colors disabled:opacity-35 sm:w-11",
                x.n === u ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface hover:border-accent",
              )}
            >
              {x.n}
            </button>
          ))}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-muted">משימה</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="משימה">
          {ALLM.map((x) => {
            const i = MISS.indexOf(x);
            const done = i >= 0 && isDone(state, u, i);
            return (
              <button
                key={x}
                type="button"
                role="radio"
                aria-checked={x === m}
                disabled={locked && x !== m}
                onClick={() => onChange({ u, m: x })}
                className={cx(
                  "h-11 rounded-[10px] border px-3.5 font-medium transition-colors disabled:opacity-35",
                  x === m ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-accent",
                  i < 0 && x !== m && "border-dashed",
                )}
              >
                {x}
                {done && <span className="ms-1 text-xs opacity-70">✓</span>}
              </button>
            );
          })}
        </div>
      </div>
      <p className="w-full text-[15px] text-muted lg:w-auto">
        <span className="font-semibold text-ink">{unit.t}</span> · {unit.b}
        {unit.x && <span className="text-danger"> · {unit.x}</span>}
      </p>
    </div>
  );
}

function TimerPanel({ u, m, onFinish, className }: { u: number; m: string; onFinish: () => void; className?: string }) {
  const { state, dispatch } = useHub();
  const tm = state.tm;
  const now = useNow(1000, !!tm && !tm.paused);
  const elapsed = timerElapsed(tm, now);
  const [pending, setPending] = useState(50);
  const target = tm?.target ?? pending;
  const reached = !!tm && target > 0 && elapsed >= target * 60000;
  const running = !!tm && !tm.paused;

  return (
    <section
      className={cx(
        "rounded-[22px] p-6 sm:p-8",
        running ? "bg-hero text-hero-ink" : "border border-line bg-surface",
        className,
      )}
      aria-label="טיימר"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className={cx("text-[clamp(32px,4vw,48px)] leading-none font-bold", running ? "" : "text-ink")}>{m}</p>
        <p className={cx("text-sm", running ? "text-hero-muted" : "text-muted")}>
          {tm ? (tm.paused ? "מושהה" : "רץ") : "מוכן להתחלה"} · {MT[m]?.t}
        </p>
      </div>
      <p
        className="num mt-6 text-center text-[clamp(72px,13vw,148px)] leading-none font-bold tracking-tight"
        aria-live="off"
        role="timer"
      >
        {clock(elapsed)}
      </p>
      {target > 0 && (
        <Meter
          className="mt-6"
          value={elapsed / 60000}
          max={target}
          tone={running ? "signal" : "accent"}
          label={`התקדמות ליעד של ${target} דקות`}
        />
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="יעד לסשן">
          <span className={cx("me-1 text-sm", running ? "text-hero-muted" : "text-muted")}>יעד</span>
          {TARGETS.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={target === t}
              onClick={() => (tm ? dispatch({ type: "timerTarget", target: t }) : setPending(t))}
              className={cx(
                "h-8 rounded-full px-3 text-sm font-medium transition-colors disabled:opacity-60",
                target === t
                  ? running
                    ? "bg-white text-hero"
                    : "bg-ink text-bg"
                  : running
                    ? "text-hero-muted hover:bg-white/10"
                    : "text-muted hover:bg-surface-2",
              )}
            >
              {t ? `${t} דק׳` : "חופשי"}
            </button>
          ))}
        </div>
        {tm && <WakeLock running={running} />}
      </div>
      {reached && (
        <p className="mt-4 rounded-[12px] bg-signal px-4 py-3 font-medium text-signal-ink">
          הגעת ליעד של {target} דקות. אפשר להמשיך, או לסיים ולכתוב את הצעד הבא.
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        {!tm && (
          <Button variant="signal" size="lg" icon={<Play className="size-5 fill-current" aria-hidden />} onClick={() => dispatch({ type: "timerStart", u, m, target: pending })}>
            התחלה
          </Button>
        )}
        {tm && !tm.paused && (
          <Button
            size="lg"
            className="border-white/30 bg-transparent text-hero-ink hover:border-white hover:text-hero-ink"
            icon={<Pause className="size-5" aria-hidden />}
            onClick={() => dispatch({ type: "timerPause" })}
          >
            השהיה
          </Button>
        )}
        {tm?.paused && (
          <Button variant="signal" size="lg" icon={<Play className="size-5 fill-current" aria-hidden />} onClick={() => dispatch({ type: "timerResume" })}>
            המשך
          </Button>
        )}
        {tm && (
          <Button variant={running ? "signal" : "primary"} size="lg" icon={<Square className="size-4 fill-current" aria-hidden />} onClick={onFinish}>
            סיום הסשן
          </Button>
        )}
        {tm && (
          <Button
            variant="ghost"
            size="lg"
            className={running ? "text-hero-muted hover:bg-white/10 hover:text-hero-ink" : ""}
            icon={<X className="size-4" aria-hidden />}
            onClick={() => {
              if (window.confirm("לבטל את הסשן בלי לשמור את הזמן?")) dispatch({ type: "timerCancel" });
            }}
          >
            ביטול
          </Button>
        )}
      </div>
    </section>
  );
}

/** Keeps the screen on during a running session (phones, tablets). */
function WakeLock({ running }: { running: boolean }) {
  const [on, setOn] = useState(false);
  const lock = useRef<WakeLockSentinel | null>(null);
  const supported = typeof navigator !== "undefined" && "wakeLock" in navigator;
  useEffect(() => {
    if (!on || !running || !supported) return;
    let cancelled = false;
    const acquire = async () => {
      try {
        const l = await navigator.wakeLock.request("screen");
        if (cancelled) void l.release();
        else lock.current = l;
      } catch {}
    };
    void acquire();
    const onVis = () => document.visibilityState === "visible" && void acquire();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVis);
      void lock.current?.release();
      lock.current = null;
    };
  }, [on, running, supported]);
  if (!supported) return null;
  return (
    <label className={cx("inline-flex cursor-pointer items-center gap-2 text-sm", running ? "text-hero-muted" : "text-muted")}>
      <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="size-4 accent-current" />
      <Sun className="size-4" aria-hidden /> מסך דלוק
    </label>
  );
}

function StepsPanel({ u, m, className }: { u: number; m: string; className?: string }) {
  const { state, dispatch } = useHub();
  const model = stepModel(state, u, m);
  const i = MISS.indexOf(m);
  const res = i >= 0 ? missionResource(state, unitByN(u), i) : null;
  return (
    <Panel
      className={className}
      title={`שלבים · ${m}`}
      action={
        model.steps.length > 0 && (
          <span className="num text-sm text-muted">
            {model.count}/{model.steps.length}
          </span>
        )
      }
    >
      {m === "תדריך" && (
        <div className="mb-4">
          <NextSittingCard unit={u} />
        </div>
      )}
      {res && m !== "תדריך" && (
        <p className="-mt-1 mb-3 text-sm">
          {res.text} · <ExternalLink href={res.href}>{res.label}</ExternalLink>
        </p>
      )}
      <ul className="divide-y divide-line">
        {model.steps.map((s, k) => (
          <li key={k}>
            <CheckRow checked={model.checked(k)} disabled={model.done} onToggle={() => dispatch(model.toggle(k))}>
              {s}
            </CheckRow>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-muted">{MT[m]?.w}</p>
    </Panel>
  );
}

function LogPanel({ u, m, className }: { u: number; m: string; className?: string }) {
  const { state, dispatch } = useHub();
  const [manual, setManual] = useState("");
  const week = minutesThisWeek(state);
  return (
    <Panel title="הזמן שלך" className={className}>
      <div className="-mt-1 flex gap-8">
        <p>
          <span className="block text-sm text-muted">היום</span>
          <span className="text-2xl font-bold">{fmtMinutes(minutesToday(state))}</span>
        </p>
        <p>
          <span className="block text-sm text-muted">השבוע</span>
          <span className="text-2xl font-bold">{fmtMinutes(week)}</span>
        </p>
      </div>
      <Meter
        className="mt-3"
        value={week}
        max={WEEK_TARGET[1]}
        label="שעות השבוע מול היעד"
        marks={[
          { at: 90, label: "מינימום" },
          { at: WEEK_TARGET[0], label: "11 ש׳" },
        ]}
      />
      <p className="mt-2 text-[13px] text-muted">{bidi("יעד במעבר הראשון: 11–16 שעות בשבוע. בשבוע רע מספיקות 90 דקות.")}</p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Number(manual);
          if (v > 0 && v <= 600) {
            dispatch({ type: "logSession", entry: { u, m, min: v } });
            setManual("");
          }
        }}
      >
        <input
          className={`${inputClass} w-28`}
          type="number"
          min={1}
          max={600}
          inputMode="numeric"
          placeholder="דקות"
          aria-label="דקות להוספה ידנית"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
        />
        <Button type="submit" icon={<Plus className="size-4" aria-hidden />}>
          הוספה ידנית
        </Button>
      </form>
      {state.sess.length > 0 && (
        <ul className="mt-4 divide-y divide-line text-sm">
          {state.sess.slice(0, 6).map((x, k) => (
            <li key={k} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 truncate">
                <span className="font-medium">{x.m}</span> <span className="text-muted">· יחידה {x.u}</span>
                {x.note && <span className="text-muted"> · {x.note}</span>}
              </span>
              <span className="num shrink-0 text-muted">
                {shortDate(parseDay(x.d))} · {fmtMinutes(x.min)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function WrapUpDialog({ u, m, onClose, onDone }: { u: number; m: string; onClose: () => void; onDone: () => void }) {
  const { state, dispatch } = useHub();
  const i = MISS.indexOf(m);
  const minutes = Math.max(1, Math.round(timerElapsed(state.tm) / 60000));
  const [min, setMin] = useState(String(minutes));
  const [page, setPage] = useState("");
  const [note, setNote] = useState("");
  const [missionDone, setMissionDone] = useState(false);
  const [watched, setWatched] = useState(m === "תדריך");
  const nx = m === "תדריך" ? nextSitting(state, u) : null;
  const [next, setNext] = useState<NextStep>(() => ({ m, t: `יחידה ${u} – ${unitByN(u).t}`, s: "", w: "" }));

  // When the mission is marked done, propose the following one.
  const toggleDone = () => {
    const v = !missionDone;
    setMissionDone(v);
    if (v && i >= 0) {
      const after = { ...state, g: { ...state.g, [u]: { ...(state.g[u] ?? {}), [i]: true } } };
      setNext({ ...suggestNext(after), s: next.s, w: next.w });
    }
  };

  const save = () => {
    const minutesNum = Math.max(0, Math.min(600, Number(min) || 0));
    const pg = Number(page) || undefined;
    if (nx && watched) dispatch({ type: "markSitting", key: nx.k, page: pg });
    if (missionDone && i >= 0) dispatch({ type: "setMission", u, i, done: true });
    dispatch({ type: "logSession", entry: { u, m, min: minutesNum, pg, note }, stopTimer: true });
    if (next.t.trim() || next.s.trim()) {
      dispatch({ type: "completeNext" });
      dispatch({ type: "setNext", next: { m: next.m, t: next.t.trim(), s: next.s.trim(), w: next.w.trim() } });
    }
    onDone();
  };

  return (
    <Dialog open onClose={onClose} title="סיום הסשן" wide>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="grid gap-6"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="דקות">
            <input className={inputClass} type="number" min={0} max={600} inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} />
          </Field>
          {(m === "תדריך" || m === "פירוק") && (
            <Field label={m === "תדריך" ? "הגעתי עד עמוד (בקובץ המפגש)" : "הגעתי עד עמוד (בספר)"}>
              <input className={inputClass} type="number" min={1} max={500} inputMode="numeric" value={page} onChange={(e) => setPage(e.target.value)} />
            </Field>
          )}
          <Field label="משפט אחד על הסשן (לא חובה)">
            <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="מה למדתי, איפה נתקעתי" />
          </Field>
        </div>
        <div className="grid gap-1">
          {nx && (
            <CheckRow strike={false} checked={watched} onToggle={() => setWatched(!watched)} hint={`${nx.rg} בהקלטה`}>
              צפיתי בישיבה: רגב {nx.lab}
            </CheckRow>
          )}
          {i >= 0 && !isDone(state, u, i) && (
            <CheckRow strike={false} checked={missionDone} onToggle={toggleDone} hint="מסמן את המשבצת בטבלת היחידות">
              סיימתי את ה{m} ביחידה {u}
            </CheckRow>
          )}
        </div>
        <div>
          <p className="mb-3 text-[17px] font-semibold">הצעד הבא</p>
          <p className="-mt-2 mb-3 text-sm text-muted">מה שתכתוב כאן יחכה לך בעמוד הבית בפעם הבאה שתתיישב.</p>
          <NextStepFields value={next} onChange={setNext} />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            חזרה לסשן
          </Button>
          <Button variant="primary" type="submit">
            שמירה וסיום
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Space starts or pauses; Enter while paused opens the wrap-up. */
function KeyboardShortcuts({ u, m, onFinish }: { u: number; m: string; onFinish: () => void }) {
  const { state, dispatch } = useHub();
  const ref = useRef({ state, u, m, onFinish });
  useEffect(() => {
    ref.current = { state, u, m, onFinish };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el && el !== document.body) return;
      if (document.querySelector("dialog[open]")) return;
      const { state: s, u: uu, m: mm, onFinish: fin } = ref.current;
      if (e.code === "Space") {
        e.preventDefault();
        if (!s.tm) dispatch({ type: "timerStart", u: uu, m: mm });
        else dispatch({ type: s.tm.paused ? "timerResume" : "timerPause" });
      } else if (e.key === "Enter" && s.tm) {
        e.preventDefault();
        fin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);
  return null;
}

/** Shows the running clock in the browser tab title. */
function TitleClock() {
  const { state } = useHub();
  const now = useNow(1000, !!state.tm && !state.tm.paused);
  useEffect(() => {
    const base = "סשן לימוד · אינפי 2";
    if (!state.tm) {
      document.title = base;
      return;
    }
    document.title = `${state.tm.paused ? "⏸ " : ""}${clock(timerElapsed(state.tm, now))} · ${state.tm.m}`;
    return () => {
      document.title = base;
    };
  }, [state.tm, now]);
  return null;
}
