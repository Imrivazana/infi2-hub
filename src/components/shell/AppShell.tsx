"use client";

import { CalendarCheck2, CloudOff, Download, LogOut, Menu, RefreshCw, Upload } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { DT } from "@/content/course";
import { clock } from "@/lib/hub/dates";
import { dueKeyQuestions, timerElapsed } from "@/lib/hub/selectors";
import { useHub, useNow } from "@/lib/hub/store";
import { Button, Dialog, cx } from "../ui";
import { NAV, isActive } from "./nav";
import { ThemeToggle } from "./ThemeToggle";

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { state, sync, ready } = useHub();
  const focusMode = path === "/session" && !!state.tm && !state.tm.paused;
  const due = dueKeyQuestions(state).length;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <Sidebar due={due} dim={focusMode} />
      <div className="flex min-h-dvh min-w-0 flex-col">
        <TopBar />
        {sync.empty && <ImportBanner />}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pt-4 pb-28 sm:px-6 lg:px-8 lg:pt-6 lg:pb-12">
          {ready ? children : <PageSkeleton />}
        </main>
      </div>
      <BottomNav due={due} />
    </div>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3 rounded-[10px]">
      <span aria-hidden className="grid size-10 place-items-center rounded-[11px] bg-hero text-[26px] leading-none text-hero-ink">
        ∫
      </span>
      <span className="leading-tight">
        <span className="block text-[17px] font-bold">אינפי 2</span>
        <span className="block text-xs text-muted">20475 · מרכז הקורס</span>
      </span>
    </Link>
  );
}

function Sidebar({ due, dim }: { due: number; dim: boolean }) {
  const path = usePathname();
  return (
    <aside
      className={cx(
        "sticky top-0 hidden h-dvh flex-col border-e border-line bg-surface px-4 py-5 transition-opacity lg:flex",
        dim && "opacity-40 hover:opacity-100 focus-within:opacity-100",
      )}
    >
      <Brand />
      <nav aria-label="ניווט ראשי" className="mt-8 grid gap-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(href, path);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex h-11 items-center gap-3 rounded-[10px] px-3 font-medium transition-colors",
                active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              <Icon className="size-[19px]" aria-hidden strokeWidth={active ? 2.4 : 2} />
              <span className="flex-1">{label}</span>
              {href === "/review" && due > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-white">{due}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto">
        <AccountBlock />
      </div>
    </aside>
  );
}

function AccountBlock() {
  const { email, signOut, importFile } = useHub();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="grid gap-3 border-t border-line pt-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <ThemeToggle />
      </div>
      <div className="grid gap-0.5">
        <a href="/api/export" download className="flex h-9 items-center gap-2 rounded-[8px] px-2 text-muted hover:bg-surface-2 hover:text-ink">
          <Download className="size-4" aria-hidden /> הורדת גיבוי
        </a>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-9 items-center gap-2 rounded-[8px] px-2 text-start text-muted hover:bg-surface-2 hover:text-ink"
        >
          <Upload className="size-4" aria-hidden /> ייבוא מקובץ
        </button>
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex h-9 items-center gap-2 rounded-[8px] px-2 text-start text-muted hover:bg-surface-2 hover:text-ink"
        >
          <LogOut className="size-4" aria-hidden /> יציאה
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          const r = await importFile(f);
          setMsg(r === "ok" ? "ההתקדמות יובאה." : r === "invalid" ? "הקובץ לא נראה כמו קובץ התקדמות." : null);
        }}
      />
      {msg && <p className="text-xs text-muted">{msg}</p>}
      <p className="truncate text-xs text-muted" dir="ltr" title={email}>
        {email}
      </p>
    </div>
  );
}

function TopBar() {
  const path = usePathname();
  const current = NAV.find((n) => isActive(n.href, path));
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1320px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div className="lg:hidden">
          <Brand />
        </div>
        <h1 className="hidden text-xl font-semibold lg:block">{current?.label}</h1>
        <div className="ms-auto flex items-center gap-2">
          <SyncBadge />
          <DayBadge />
          <TimerPill />
        </div>
      </div>
    </header>
  );
}

function SyncBadge() {
  const { sync } = useHub();
  if (sync.status === "offline" || sync.status === "error") {
    return (
      <span
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-warn-soft px-3 text-sm font-medium text-warn"
        title={sync.status === "offline" ? "אין חיבור. ההתקדמות נשמרת במכשיר ותסונכרן כשהחיבור יחזור." : "השמירה בשרת נכשלה. ננסה שוב בעוד רגע."}
      >
        {sync.status === "offline" ? <CloudOff className="size-4" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
        <span className="hidden sm:inline">{sync.status === "offline" ? "לא מחובר" : "שמירה נכשלה"}</span>
      </span>
    );
  }
  return (
    <span className="hidden text-sm text-muted sm:inline" aria-live="polite">
      {sync.status === "saving" ? "שומר…" : sync.status === "loading" ? "טוען…" : "נשמר"}
    </span>
  );
}

function DayBadge() {
  const { day } = useHub();
  return (
    <Link
      href="/#day"
      className="hidden h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-sm font-medium hover:border-accent md:inline-flex"
      title={day.source === "calendar" ? "זוהה מיומן Google" : day.source === "manual" ? "נבחר ידנית להיום" : "ברירת מחדל"}
    >
      {day.source === "calendar" && <CalendarCheck2 className="size-4 text-accent" aria-hidden />}
      {DT[day.type][0]}
    </Link>
  );
}

function TimerPill() {
  const { state } = useHub();
  const now = useNow(1000, !!state.tm && !state.tm.paused);
  const path = usePathname();
  if (!state.tm || path === "/session") return null;
  return (
    <Link
      href="/session"
      className={cx(
        "inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold",
        state.tm.paused ? "border border-signal bg-surface text-ink" : "bg-signal text-signal-ink",
      )}
    >
      <span className="num">{clock(timerElapsed(state.tm, now))}</span>
      <span className="hidden font-medium sm:inline">{state.tm.paused ? "מושהה" : state.tm.m}</span>
    </Link>
  );
}

function BottomNav({ due }: { due: number }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const extra = NAV.filter((n) => !n.primary);
  const extraActive = extra.some((n) => isActive(n.href, path));
  return (
    <>
      <nav
        aria-label="ניווט ראשי"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {NAV.filter((n) => n.primary).map(({ href, label, icon: Icon }) => {
            const active = isActive(href, path);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx("relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-accent" : "text-muted")}
              >
                <Icon className="size-[22px]" aria-hidden strokeWidth={active ? 2.4 : 2} />
                {label.split(" ")[0]}
                {href === "/review" && due > 0 && (
                  <span className="absolute top-2 start-[calc(50%+6px)] grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                    {due}
                  </span>
                )}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMore(true)}
            className={cx("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", extraActive ? "text-accent" : "text-muted")}
          >
            <Menu className="size-[22px]" aria-hidden />
            עוד
          </button>
        </div>
      </nav>
      <Dialog open={more} onClose={() => setMore(false)} title="עוד">
        <div className="grid gap-1">
          {extra.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMore(false)}
              className="flex h-12 items-center gap-3 rounded-[10px] px-3 font-medium hover:bg-surface-2"
            >
              <Icon className="size-5 text-muted" aria-hidden />
              {label}
            </Link>
          ))}
        </div>
        <div className="mt-4">
          <AccountBlock />
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={() => setMore(false)}>סגירה</Button>
        </div>
      </Dialog>
    </>
  );
}

function ImportBanner() {
  const { importFile } = useHub();
  const ref = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div role="region" aria-label="ייבוא התקדמות" className="border-b border-line bg-warn-soft">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <p className="font-medium">עוד אין כאן התקדמות שמורה. יש לך קובץ התקדמות או גיבוי?</p>
        <Button variant="primary" size="sm" icon={<Upload className="size-4" aria-hidden />} onClick={() => ref.current?.click()}>
          ייבוא קובץ התקדמות
        </Button>
        {msg && <p className="text-sm">{msg}</p>}
        <input
          ref={ref}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const r = await importFile(f);
            setMsg(r === "invalid" ? "הקובץ לא נראה כמו קובץ התקדמות." : null);
          }}
        />
      </div>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-12" aria-busy="true" aria-label="טוען">
      <div className="h-72 rounded-[22px] bg-surface-2 lg:col-span-8" />
      <div className="grid grid-cols-2 gap-3 lg:col-span-4">
        {[0, 1, 2, 3].map((k) => (
          <div key={k} className="h-32 rounded-[14px] bg-surface-2" />
        ))}
      </div>
      <div className="h-56 rounded-[14px] bg-surface-2 lg:col-span-12" />
    </div>
  );
}
