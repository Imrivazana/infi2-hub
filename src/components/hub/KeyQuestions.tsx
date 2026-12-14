"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { shortDate, today } from "@/lib/hub/dates";
import { keyQuestionDue } from "@/lib/hub/selectors";
import { useHub } from "@/lib/hub/store";
import type { KeyQuestion } from "@/lib/hub/types";
import { Button, cx, inputClass } from "../ui";

export function KeyQuestionItem({ q, showUnit }: { q: KeyQuestion; showUnit?: boolean }) {
  const { dispatch } = useHub();
  const due = keyQuestionDue(q);
  const late = due <= today();
  return (
    <li className="border-t border-line py-4 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <p className="min-w-0 flex-1 text-[16px] font-semibold">{q.t}</p>
        <span
          className={cx(
            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
            late ? "bg-danger-soft text-danger" : "bg-ok-soft text-ok",
          )}
        >
          {late ? "לחזרה היום" : `הבא: ${shortDate(due)}`}
        </span>
      </div>
      <p className="mt-1 text-[13px] text-muted">
        {showUnit && <>יחידה {q.u} · </>}
        {q.src}
        {q.st > 0 && ` · נפתרה לבד ${q.st} ${q.st === 1 ? "פעם" : "פעמים"}`}
      </p>
      {q.note && (
        <details className="mt-2">
          <summary className="cursor-pointer text-sm font-medium text-accent select-none">הרעיון של הפתרון</summary>
          <p className="mt-2 rounded-[10px] bg-surface-2 p-3 text-sm leading-relaxed">{q.note}</p>
        </details>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant={late ? "primary" : "secondary"} onClick={() => dispatch({ type: "reviewKeyQuestion", id: q.id, solved: true })}>
          פתרתי לבד מאפס
        </Button>
        <Button size="sm" onClick={() => dispatch({ type: "reviewKeyQuestion", id: q.id, solved: false })}>
          נתקעתי
        </Button>
      </div>
    </li>
  );
}

export function AddKeyQuestion({ unit }: { unit: number }) {
  const { dispatch } = useHub();
  const [t, setT] = useState("");
  const [src, setSrc] = useState("");
  return (
    <form
      className="mt-4 grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!t.trim()) return;
        dispatch({ type: "addKeyQuestion", u: unit, t, src });
        setT("");
        setSrc("");
      }}
    >
      <input className={inputClass} value={t} onChange={(e) => setT(e.target.value)} placeholder="שאלה שחייבים לדעת לפתור לבד" aria-label="שאלת מפתח חדשה" />
      <div className="flex gap-2">
        <input className={inputClass} value={src} onChange={(e) => setSrc(e.target.value)} placeholder="מקור: מפגש, עמוד, בחינה" aria-label="מקור השאלה" />
        <Button type="submit" icon={<Plus className="size-4" aria-hidden />} disabled={!t.trim()}>
          הוספה
        </Button>
      </div>
    </form>
  );
}
