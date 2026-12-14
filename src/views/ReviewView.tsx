"use client";

import { Eye, SkipForward } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { THM, U } from "@/content/course";
import { KeyQuestionItem } from "@/components/hub/KeyQuestions";
import { Button, Chip, Panel } from "@/components/ui";
import { shortDate } from "@/lib/hub/dates";
import { dueKeyQuestions, flashcardOrder, keyQuestionDue, theoremsKnown } from "@/lib/hub/selectors";
import { useHub } from "@/lib/hub/store";

export function ReviewView() {
  const { state } = useHub();
  const due = dueKeyQuestions(state);
  const upcoming = state.kq.filter((q) => !due.includes(q)).sort((a, b) => +keyQuestionDue(a) - +keyQuestionDue(b));
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="grid content-start gap-5 lg:col-span-7">
        <Flashcards />
      </div>
      <div className="grid content-start gap-5 lg:col-span-5">
        <Panel title="שאלות מפתח להיום" action={<span className="num text-sm text-muted">{due.length}</span>}>
          {due.length ? (
            <ul>
              {due.map((q) => (
                <KeyQuestionItem key={q.id} q={q} showUnit />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">אין שאלות לחזרה היום. שאלות מפתח מוסיפים מעמוד היחידה או מהסשן.</p>
          )}
        </Panel>
        {upcoming.length > 0 && (
          <Panel title="בהמשך">
            <ul className="divide-y divide-line text-sm">
              {upcoming.map((q) => (
                <li key={q.id} className="flex justify-between gap-3 py-2">
                  <span className="min-w-0 truncate">{q.t}</span>
                  <span className="num shrink-0 text-muted">{shortDate(keyQuestionDue(q))}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
}

function Flashcards() {
  const { state, dispatch } = useHub();
  const params = useSearchParams();
  const router = useRouter();
  const unit = params.get("u") ? Number(params.get("u")) : null;
  const order = useMemo(() => flashcardOrder(state, unit), [state, unit]);
  const [show, setShow] = useState(false);
  const card = order[0];
  const total = THM.filter((t) => unit === null || t[0] === unit).length;
  const known = theoremsKnown(state, unit);

  const answer = (knew: boolean | null) => {
    if (!card) return;
    dispatch({ type: "flashcard", i: card.i, knew });
    setShow(false);
  };

  return (
    <Panel title="שליפה: משפטים והגדרות" action={<span className="num text-sm text-muted">ידעת {known}/{total}</span>}>
      <div className="-mt-1 mb-4 flex flex-wrap gap-1.5" role="group" aria-label="סינון לפי יחידה">
        <Chip pressed={unit === null} onClick={() => router.replace("/review", { scroll: false })}>
          הכול
        </Chip>
        {U.map((u) => (
          <Chip key={u.n} pressed={unit === u.n} onClick={() => router.replace(`/review?u=${u.n}`, { scroll: false })} title={u.t}>
            {u.n}
          </Chip>
        ))}
      </div>
      {card ? (
        <div className="rounded-[18px] bg-hero p-6 text-hero-ink sm:p-8">
          <p className="text-sm text-hero-muted">יחידה {card.t[0]} · {U[card.t[0] - 1].t}</p>
          <p className="mt-2 text-[clamp(24px,3vw,34px)] leading-tight font-bold">{card.t[1]}</p>
          {show ? (
            <div className="mt-5 rounded-[12px] bg-white/12 p-4">
              <p className="text-[17px] leading-relaxed" dir="auto">
                {card.t[2]}
              </p>
              <p className="mt-3 text-sm text-hero-muted">תנאים: {card.t[3]}</p>
            </div>
          ) : (
            <p className="mt-5 text-hero-muted">נסח לעצמך את המשפט ואת התנאים שלו, ורק אז תציץ.</p>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            {show ? (
              <>
                <Button variant="signal" onClick={() => answer(true)}>
                  ידעתי
                </Button>
                <Button className="border-white/30 bg-transparent text-hero-ink hover:border-white hover:text-hero-ink" onClick={() => answer(false)}>
                  עוד לא
                </Button>
              </>
            ) : (
              <Button variant="signal" icon={<Eye className="size-4" aria-hidden />} onClick={() => setShow(true)}>
                הצגת הניסוח
              </Button>
            )}
            <Button variant="ghost" className="text-hero-muted hover:bg-white/10 hover:text-hero-ink" icon={<SkipForward className="size-4" aria-hidden />} onClick={() => answer(null)}>
              הבא
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-muted">אין כרטיסים ביחידה הזו.</p>
      )}
      <ul className="mt-5 grid grid-cols-7 gap-2" aria-label="כרטיסים שידעת לפי יחידה">
        {U.map((u) => {
          const t = THM.filter((x) => x[0] === u.n).length;
          const k = theoremsKnown(state, u.n);
          return (
            <li key={u.n} className="text-center text-xs text-muted" title={`${u.t}: ${k} מתוך ${t}`}>
              <div className="mx-auto flex h-16 w-full max-w-10 items-end overflow-hidden rounded-[6px] bg-surface-2">
                <div className="w-full rounded-t-[4px] bg-accent" style={{ height: `${(k / t) * 100}%` }} />
              </div>
              <span className="mt-1 block font-medium text-ink">{u.n}</span>
              <span className="num">
                {k}/{t}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
