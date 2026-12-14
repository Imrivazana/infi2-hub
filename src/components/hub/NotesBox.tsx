"use client";

import { useEffect, useRef, useState } from "react";
import { bidi } from "@/content/course";
import { useHub } from "@/lib/hub/store";

/** Open questions for a unit; saves 800ms after typing stops. */
export function NotesBox({ unit, rows = 5 }: { unit: number; rows?: number }) {
  const { state, dispatch } = useHub();
  const saved = state.q[unit] ?? "";
  const [draft, setDraft] = useState(saved);
  const [status, setStatus] = useState<"idle" | "typing" | "saved">("idle");
  const focused = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Follow changes from another device while not typing here.
  useEffect(() => {
     
    if (!focused.current) setDraft(saved);
  }, [saved, unit]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div>
      <textarea
        value={draft}
        rows={rows}
        onFocus={() => (focused.current = true)}
        onBlur={() => (focused.current = false)}
        onChange={(e) => {
          const v = e.target.value;
          setDraft(v);
          setStatus("typing");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            dispatch({ type: "setNote", u: unit, text: v });
            setStatus("saved");
          }, 800);
        }}
        placeholder={bidi("מה לא ברור? לשאול בפורום או בהנחיה הטלפונית של גרינשטיין (חמישי 16:30–18:00)")}
        aria-label={`שאלות פתוחות ביחידה ${unit}`}
        className="w-full resize-y rounded-[10px] border border-line bg-surface p-3 text-[15px] leading-relaxed placeholder:text-muted/70 focus:border-accent focus:outline-none"
      />
      <p className="mt-1 text-xs text-muted" aria-live="polite">
        {status === "typing" ? "שומר…" : status === "saved" ? "נשמר" : "נשמר אוטומטית"}
      </p>
    </div>
  );
}
