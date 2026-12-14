"use client";

import { Check, ExternalLink as ExternalIcon } from "lucide-react";
import { forwardRef, useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "ghost" | "signal" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:brightness-110",
  secondary: "bg-surface text-ink border border-line hover:border-accent hover:text-accent",
  ghost: "text-muted hover:text-ink hover:bg-surface-2",
  signal: "bg-signal text-signal-ink hover:brightness-105",
  danger: "bg-surface text-danger border border-line hover:border-danger",
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; icon?: ReactNode }
>(function Button({ variant = "secondary", size = "md", icon, className, children, type = "button", ...rest }, ref) {
  const sizes = { sm: "h-9 px-3 text-sm gap-1.5", md: "h-11 px-4 text-[15px] gap-2", lg: "h-14 px-6 text-lg gap-2.5" };
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-[10px] font-medium transition-[filter,color,border-color,background-color] disabled:cursor-not-allowed disabled:opacity-50",
        sizes[size],
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
});

export function Panel({
  title,
  action,
  className,
  children,
  id,
}: {
  title?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className={cx("rounded-[14px] border border-line bg-surface p-5", className)}>
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[17px] font-semibold leading-tight">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function CheckRow({
  checked,
  onToggle,
  children,
  hint,
  disabled,
  strike = true,
}: {
  checked: boolean;
  onToggle: () => void;
  children: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
  /** cross out the text when checked (for to-do items, not confirmations) */
  strike?: boolean;
}) {
  return (
    <label
      className={cx(
        "group flex cursor-pointer items-start gap-3 py-2.5",
        disabled && "cursor-default opacity-70",
      )}
    >
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={onToggle} disabled={disabled} />
      <span
        aria-hidden
        className={cx(
          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-[6px] border-2 transition-colors peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-accent/50",
          checked ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface group-hover:border-accent",
        )}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cx("block", checked && strike && "text-muted line-through decoration-muted/50")}>{children}</span>
        {hint && <span className="mt-0.5 block text-[13px] text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function Chip({
  pressed,
  onClick,
  children,
  title,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      title={title}
      onClick={onClick}
      className={cx(
        "h-9 rounded-full border px-3.5 text-sm font-medium transition-colors",
        pressed ? "border-ink bg-ink text-bg" : "border-line bg-surface text-ink hover:border-accent",
      )}
    >
      {children}
    </button>
  );
}

/** A thin horizontal meter; fills from the start edge (right in RTL). */
export function Meter({
  value,
  max,
  tone = "accent",
  marks,
  label,
  className,
}: {
  value: number;
  max: number;
  tone?: "accent" | "ok" | "danger" | "signal";
  marks?: { at: number; label: string }[];
  label: string;
  className?: string;
}) {
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  const fill = { accent: "bg-accent", ok: "bg-ok", danger: "bg-danger", signal: "bg-signal" }[tone];
  return (
    <div className={cx("relative", marks && "pt-5", className)}>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.round(value)}
        className="relative h-2.5 overflow-hidden rounded-full bg-surface-2"
      >
        <div className={cx("absolute inset-y-0 start-0 rounded-full", fill)} style={{ width: pct(value) }} />
      </div>
      {marks?.map((m) => (
        <div key={m.label} className="absolute top-0 bottom-0" style={{ insetInlineStart: pct(m.at) }}>
          <span className="absolute top-0 -translate-x-1/2 text-[11px] whitespace-nowrap text-muted rtl:translate-x-1/2">{m.label}</span>
          <span className="absolute top-4 bottom-0 w-px bg-ink/40" />
        </div>
      ))}
    </div>
  );
}

export function ExternalLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cx("inline-flex items-center gap-1 font-medium text-accent hover:underline", className)}
    >
      {children}
      <ExternalIcon className="size-3.5 opacity-70" aria-hidden />
      <span className="sr-only">(נפתח בלשונית חדשה)</span>
    </a>
  );
}

/** Native <dialog> with a backdrop; closes on Escape and outside click. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cx(
        "m-auto w-[calc(100%-2rem)] rounded-[18px] border border-line bg-surface p-0 text-ink backdrop:bg-black/50 backdrop:backdrop-blur-[2px]",
        wide ? "max-w-3xl" : "max-w-lg",
      )}
    >
      <div className="p-6">
        <h2 id={titleId} className="mb-4 text-xl font-semibold">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "h-11 w-full rounded-[10px] border border-line bg-surface px-3 text-[15px] text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none";
