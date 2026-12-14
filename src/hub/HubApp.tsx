"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DT } from "@/content/course";
import { authClient, signInWithGoogle } from "@/lib/auth-client";
import { detectDayType, type ShiftEvent } from "@/lib/shifts";
import { StateSync, SYNC_TEXT, type SyncStatus } from "@/lib/sync";
import type { HubState } from "@/lib/state";
import { HUB_HTML } from "./markup";
import { mountHub, type HubEngine } from "./engine";

const HTML = { __html: HUB_HTML };

// The hub markup is rendered once; after that the engine owns the DOM inside it.
const HubMarkup = memo(function HubMarkup({ rootRef }: { rootRef: React.RefObject<HTMLDivElement | null> }) {
  return <div ref={rootRef} dangerouslySetInnerHTML={HTML} />;
});

type CalResult = { status: "ok"; events: ShiftEvent[] } | { status: "reconnect" } | { status: "error" };

export default function HubApp({ email }: { email: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<HubEngine | null>(null);
  const syncRef = useRef<StateSync | null>(null);
  const [empty, setEmpty] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const sync = new StateSync({
      onRemote: (d) => engineRef.current?.applyRemote(d),
      onStatus: (s: SyncStatus) => {
        engineRef.current?.setSync(SYNC_TEXT[s]);
        if (s === "saved") setEmpty(false);
      },
      onSignedOut: () => router.replace("/signin"),
    });
    syncRef.current = sync;

    const engine = mountHub(root, {
      persist: (s) => sync.push(s),
      reconnect: () => void signInWithGoogle("/"),
    });
    engineRef.current = engine;
    engine.setSync(SYNC_TEXT.loading);

    sync.pull().then((has) => setEmpty(!has));

    // Calendar: fetch shifts every 30 minutes, re-evaluate the day type every 5.
    let events: ShiftEvent[] | null = null;
    let lastCal = 0;
    const applyDay = () => {
      if (!events) return;
      const k = events.length ? detectDayType(events) : "off";
      const label = DT[k][0];
      engine.setCal(k, events.length ? `זוהה מיומן Google: ${label}. אפשר לשנות ידנית.` : `ביומן Google אין משמרת היום, אז זה ${label}. אפשר לשנות ידנית.`);
    };
    const loadCal = async () => {
      lastCal = Date.now();
      try {
        const res = await fetch("/api/calendar", { cache: "no-store" });
        if (!res.ok) return;
        const r = (await res.json()) as CalResult;
        if (r.status === "ok") {
          events = r.events;
          applyDay();
        } else if (r.status === "reconnect") {
          engine.setCalReconnect();
        }
      } catch {
        /* offline: keep the manual choice */
      }
    };
    void loadCal();
    const calTimer = setInterval(() => void loadCal(), 30 * 60 * 1000);
    const dayTimer = setInterval(applyDay, 5 * 60 * 1000);
    const pullTimer = setInterval(() => {
      if (document.visibilityState === "visible") void sync.pull();
    }, 60 * 1000);

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void sync.pull();
      if (Date.now() - lastCal > 30 * 60 * 1000) void loadCal();
      else applyDay();
    };
    const onOnline = () => void sync.flush().then(() => sync.pull());
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      clearInterval(calTimer);
      clearInterval(dayTimer);
      clearInterval(pullTimer);
      sync.stop();
      engine.destroy();
      engineRef.current = null;
    };
  }, [router]);

  const importFile = useCallback(async (file: File) => {
    const sync = syncRef.current;
    if (!sync) return;
    if (sync.currentVersion > 0 && !window.confirm("הייבוא יחליף את כל ההתקדמות השמורה כרגע. להמשיך?")) return;
    setNotice("מייבא…");
    try {
      const res = await fetch("/api/state/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await file.text(),
      });
      if (!res.ok) throw new Error();
      sync.adopt(await res.json());
      setEmpty(false);
      setNotice("ההתקדמות יובאה.");
    } catch {
      setNotice("זה לא נראה כמו קובץ התקדמות תקין. אפשר לנסות קובץ אחר.");
    }
  }, []);

  const signOut = useCallback(async () => {
    await authClient.signOut();
    try {
      localStorage.removeItem("hub20475");
      // The offline copy of the page is per-person; drop it on sign-out.
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("pages-")).map((k) => caches.delete(k)));
    } catch {}
    router.replace("/signin");
  }, [router]);

  return (
    <>
      {empty && (
        <div className="band border-b border-[var(--line)] bg-[var(--amber2)]" role="region" aria-label="ייבוא התקדמות">
          <div className="wrap flex flex-wrap items-center gap-3">
            <p className="m-0 font-medium">עוד אין התקדמות שמורה כאן. יש לך את הקובץ שיצא מהמרכז הקודם?</p>
            <ImportButton onFile={importFile} label="ייבוא קובץ התקדמות" solid />
            {notice && <p className="m-0 text-sm">{notice}</p>}
          </div>
        </div>
      )}
      <HubMarkup rootRef={rootRef} />
      <footer className="band border-t border-[var(--line)]">
        <div className="wrap flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-[var(--mute)]">
          <span>מחובר כ־<b className="font-medium text-[var(--ink)]" dir="ltr">{email}</b></span>
          <a href="/api/export" download>הורדת גיבוי (JSON)</a>
          <ImportButton onFile={importFile} label="ייבוא מקובץ" />
          <button type="button" className="linkbtn" onClick={signOut}>
            יציאה
          </button>
          {!empty && notice && <span>{notice}</span>}
        </div>
      </footer>
    </>
  );
}

function ImportButton({ onFile, label, solid }: { onFile: (f: File) => void; label: string; solid?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={solid ? "btn solid" : "linkbtn"} onClick={() => ref.current?.click()}>
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
    </>
  );
}

export type { HubState };
