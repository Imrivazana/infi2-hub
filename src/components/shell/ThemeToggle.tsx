"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Mode = "auto" | "light" | "dark";

function apply(mode: Mode) {
  const dark = mode === "dark" || (mode === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("auto");
  useEffect(() => {
    const saved = localStorage.getItem("theme");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from storage after mount
    if (saved === "light" || saved === "dark") setMode(saved);
  }, []);
  useEffect(() => {
    if (mode !== "auto") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => apply("auto");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [mode]);
  const set = (m: Mode) => {
    setMode(m);
    try {
      if (m === "auto") localStorage.removeItem("theme");
      else localStorage.setItem("theme", m);
    } catch {}
    apply(m);
  };
  const opts: { m: Mode; label: string; Icon: typeof Sun }[] = [
    { m: "light", label: "בהיר", Icon: Sun },
    { m: "auto", label: "לפי המערכת", Icon: Monitor },
    { m: "dark", label: "כהה", Icon: Moon },
  ];
  return (
    <div role="radiogroup" aria-label="ערכת צבעים" className="inline-flex rounded-[10px] border border-line bg-surface p-0.5">
      {opts.map(({ m, label, Icon }) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          title={label}
          onClick={() => set(m)}
          className={`grid size-8 place-items-center rounded-[8px] ${mode === m ? "bg-surface-2 text-ink" : "text-muted hover:text-ink"}`}
        >
          <Icon className="size-4" aria-hidden />
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}
