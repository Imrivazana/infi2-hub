"use client";

import { ArrowRight, Check, Play } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MISS, MT, SIT, THM, rng } from "@/content/course";
import { AddKeyQuestion, KeyQuestionItem } from "@/components/hub/KeyQuestions";
import { NotesBox } from "@/components/hub/NotesBox";
import { NextSittingCard, SittingsList } from "@/components/hub/Sittings";
import { stepModel } from "@/components/hub/steps";
import { Button, CheckRow, ExternalLink, Panel, cx } from "@/components/ui";
import { keyQuestionDue } from "@/lib/hub/selectors";
import { isDone, missionProgress, missionResource, theoremsKnown, unitByN, unitDoneCount, unitMinutesLeft } from "@/lib/hub/selectors";
import { useHub } from "@/lib/hub/store";

export function UnitView({ n }: { n: number }) {
  const { state, dispatch } = useHub();
  const router = useRouter();
  const params = useSearchParams();
  const u = unitByN(n);
  const firstOpen = MISS.findIndex((_, k) => !isDone(state, n, k));
  const sel = Math.min(5, Math.max(0, params.get("m") !== null ? Number(params.get("m")) : firstOpen < 0 ? 5 : firstOpen));
  const m = MISS[sel];
  const model = stepModel(state, n, m);
  const res = missionResource(state, u, sel);
  const done = isDone(state, n, sel);
  const kq = state.kq.filter((q) => q.u === n).sort((a, b) => +keyQuestionDue(a) - +keyQuestionDue(b));
  const thm = THM.filter((t) => t[0] === n).length;

  const start = () => {
    if (!state.tm) dispatch({ type: "timerStart", u: n, m });
    router.push("/session");
  };

  return (
    <div className="grid grid-cols-1 gap-5">
      <div>
        <Link href="/units" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-accent">
          <ArrowRight className="size-4" aria-hidden /> כל היחידות
        </Link>
        <div className="mt-2 flex flex-wrap items-end gap-x-5 gap-y-2">
          <span className="text-[72px] leading-[0.85] font-bold text-accent">{n}</span>
          <div className="min-w-0">
            <h2 className="text-[clamp(26px,3vw,36px)] leading-tight font-bold">{u.t}</h2>
            <p className="text-muted">
              {u.b} · {unitDoneCount(state, n)} מתוך 6 משימות · נשארו כ-{Math.max(0, Math.round(unitMinutesLeft(state, n) / 30) / 2)} ש׳
              {u.x && <span className="text-danger"> · {u.x}</span>}
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="משימות ביחידה" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {MISS.map((x, i) => {
          const p = missionProgress(state, n, i);
          const d = isDone(state, n, i);
          return (
            <Link
              key={x}
              href={`/units/${n}?m=${i}`}
              replace
              scroll={false}
              aria-current={i === sel ? "true" : undefined}
              className={cx(
                "relative overflow-hidden rounded-[12px] border p-3 transition-colors",
                i === sel ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-accent",
              )}
            >
              <span className="flex items-center justify-between gap-1 font-semibold">
                {x}
                {d && <Check className="size-4" strokeWidth={3} aria-label="הושלם" />}
              </span>
              <span className={cx("block text-xs", i === sel ? "opacity-70" : "text-muted")}>
                {i === 1 ? `${SIT[n].length} ישיבות` : rng(MT[x].a, MT[x].b)}
              </span>
              <span className="absolute inset-x-0 bottom-0 h-1 bg-surface-2/40">
                <span className={cx("block h-full", i === sel ? "bg-signal" : "bg-accent")} style={{ width: `${p * 100}%` }} />
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Panel className="lg:col-span-7" title={`${m} · ${MT[m].t}`} action={<span className="num text-sm text-muted">{model.count}/{model.steps.length}</span>}>
          {sel === 1 ? (
            <div className="mb-4">
              <NextSittingCard unit={n} />
            </div>
          ) : (
            <p className="-mt-1 mb-3 text-sm">
              {res.text} · <ExternalLink href={res.href}>{res.label}</ExternalLink>
            </p>
          )}
          <ul className="divide-y divide-line">
            {model.steps.map((s, k) => (
              <li key={k}>
                <CheckRow checked={model.checked(k)} disabled={done} onToggle={() => dispatch(model.toggle(k))}>
                  {s}
                </CheckRow>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[13px] text-muted">{MT[m].w}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="signal" icon={<Play className="size-4 fill-current" aria-hidden />} onClick={start}>
              {state.tm ? "חזרה לסשן" : `סשן על ה${m}`}
            </Button>
            {done ? (
              <Button onClick={() => dispatch({ type: "setMission", u: n, i: sel, done: false })}>החזרה ללא גמור</Button>
            ) : (
              <Button variant={model.count === model.steps.length ? "primary" : "secondary"} onClick={() => dispatch({ type: "setMission", u: n, i: sel, done: true })}>
                סיימתי את ה{m}
              </Button>
            )}
          </div>
        </Panel>

        <div className="grid content-start gap-5 lg:col-span-5">
          <Panel title="שאלות מפתח" action={<span className="text-sm text-muted">{kq.length}</span>}>
            <p className="-mt-2 mb-3 text-sm text-muted">פותרים מאפס בלי להציץ. החזרה הבאה אחרי יום, 3, 7, 14 ו-30 ימים.</p>
            {kq.length ? (
              <ul>
                {kq.map((q) => (
                  <KeyQuestionItem key={q.id} q={q} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">עוד אין שאלות מפתח ביחידה הזו.</p>
            )}
            <AddKeyQuestion unit={n} />
          </Panel>
          <Panel title="משפטים והגדרות">
            <p className="-mt-1 text-sm">
              ידעת {theoremsKnown(state, n)} מתוך {thm} כרטיסים ביחידה.{" "}
              <Link href={`/review?u=${n}`} className="font-medium text-accent hover:underline">
                לשליפה
              </Link>
            </p>
          </Panel>
        </div>

        <Panel className="lg:col-span-7" title="ישיבות הקלטה">
          <SittingsList unit={n} />
        </Panel>
        <Panel className="lg:col-span-5" title="שאלות פתוחות">
          <NotesBox unit={n} />
        </Panel>
      </div>
    </div>
  );
}
