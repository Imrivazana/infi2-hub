"use client";

import { useState } from "react";
import { ALLM } from "@/content/course";
import type { NextStep } from "@/lib/hub/types";
import { Button, Dialog, Field, inputClass } from "../ui";

export function NextStepFields({ value, onChange }: { value: NextStep; onChange: (v: NextStep) => void }) {
  const set = (k: keyof NextStep) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="משימה">
        <select className={inputClass} value={value.m} onChange={set("m")}>
          {ALLM.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </Field>
      <Field label="יעד">
        <input className={inputClass} value={value.t} onChange={set("t")} placeholder="למשל: יחידה 2 – שיטות אינטגרציה" />
      </Field>
      <Field label="צעד ראשון קטנטן" hint="משהו שלוקח פחות מ-2 דקות להתחיל">
        <input className={inputClass} value={value.s} onChange={set("s")} placeholder="למשל: לפתוח את כרך א בעמוד 60" />
      </Field>
      <Field label="מתי">
        <input className={inputClass} value={value.w} onChange={set("w")} placeholder="למשל: מחר אחרי משמרת בוקר" />
      </Field>
    </div>
  );
}

export function NextStepDialog({
  open,
  initial,
  title,
  onClose,
  onSave,
}: {
  open: boolean;
  initial: NextStep;
  title: string;
  onClose: () => void;
  onSave: (v: NextStep) => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      {open && <NextStepForm initial={initial} onClose={onClose} onSave={onSave} />}
    </Dialog>
  );
}

function NextStepForm({ initial, onClose, onSave }: { initial: NextStep; onClose: () => void; onSave: (v: NextStep) => void }) {
  const [v, setV] = useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ m: v.m, t: v.t.trim(), s: v.s.trim(), w: v.w.trim() });
      }}
    >
      <NextStepFields value={v} onChange={setV} />
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          ביטול
        </Button>
        <Button variant="primary" type="submit">
          שמירה
        </Button>
      </div>
    </form>
  );
}
