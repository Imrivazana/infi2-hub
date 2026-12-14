"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { DayType } from "@/content/course";
import { authClient, signInWithGoogle } from "@/lib/auth-client";
import { detectDayType, type ShiftEvent } from "@/lib/shifts";
import { StateSync, type SyncStatus } from "@/lib/sync";
import type { HubState } from "@/lib/state";
import { reduce, type Action } from "./reducer";
import { DEFAULT_HUB, normalize, type Hub } from "./types";

const CACHE_KEY = "hub20475";
const DAY_KEY = "hubDay";

type CalStatus = "loading" | "ok" | "reconnect" | "error";

interface HubContextValue {
  state: Hub;
  ready: boolean;
  dispatch: (a: Action) => void;
  email: string;
  sync: { status: SyncStatus; empty: boolean };
  day: {
    type: DayType;
    source: "calendar" | "manual" | "default";
    setManual: (t: DayType | null) => void;
  };
  calendar: { status: CalStatus; shiftsToday: ShiftEvent[]; reconnect: () => void };
  importFile: (file: File) => Promise<"ok" | "invalid" | "cancelled">;
  signOut: () => Promise<void>;
}

const HubContext = createContext<HubContextValue | null>(null);

export function useHub() {
  const v = useContext(HubContext);
  if (!v) throw new Error("useHub must be used inside <HubProvider>");
  return v;
}

/** Re-renders every `ms` while `enabled` (for clocks). */
export function useNow(ms: number, enabled = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const first = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [ms, enabled]);
  return now;
}

const todayKey = () => new Date().toDateString();

export function HubProvider({ email, children }: { email: string; children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<Hub>(DEFAULT_HUB);
  const [ready, setReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("loading");
  const [empty, setEmpty] = useState(false);
  const [manualDay, setManualDay] = useState<DayType | null>(null);
  const [events, setEvents] = useState<ShiftEvent[] | null>(null);
  const [calStatus, setCalStatus] = useState<CalStatus>("loading");
  const stateRef = useRef<Hub>(DEFAULT_HUB);
  const syncRef = useRef<StateSync | null>(null);
  const dayTick = useNow(5 * 60 * 1000);

  const commit = useCallback((next: Hub, push: boolean) => {
    stateRef.current = next;
    setState(next);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(next));
    } catch {}
    if (push) syncRef.current?.push(next as unknown as HubState);
  }, []);

  const dispatch = useCallback(
    (a: Action) => {
      const prev = stateRef.current;
      const next = reduce(prev, a);
      if (next !== prev) commit(next, true);
    },
    [commit],
  );

  // Load the device cache, then the server copy; keep them in sync.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- hydrate from localStorage once, after mount */
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const s = normalize(JSON.parse(cached));
        stateRef.current = s;
        setState(s);
        setReady(true);
      }
      const d = JSON.parse(localStorage.getItem(DAY_KEY) ?? "null");
      if (d && d.date === todayKey()) setManualDay(d.t);
    } catch {}
    /* eslint-enable react-hooks/set-state-in-effect */

    const sync = new StateSync({
      onRemote: (d) => commit(normalize(d), false),
      onStatus: (st) => {
        setSyncStatus(st);
        if (st === "saved") setEmpty(false);
      },
      onSignedOut: () => router.replace("/signin"),
    });
    syncRef.current = sync;
    sync.pull().then((has) => {
      setEmpty(!has);
      setReady(true);
    });
    const fallback = setTimeout(() => setReady(true), 2500);

    const pullTimer = setInterval(() => {
      if (document.visibilityState === "visible") void sync.pull();
    }, 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void sync.pull();
    };
    const onOnline = () => void sync.flush().then(() => sync.pull());
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    return () => {
      clearTimeout(fallback);
      clearInterval(pullTimer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      sync.stop();
    };
  }, [commit, router]);

  // Calendar shifts, refreshed every 30 minutes and when the tab comes back.
  useEffect(() => {
    let last = 0;
    const load = async () => {
      last = Date.now();
      try {
        const res = await fetch("/api/calendar", { cache: "no-store" });
        if (!res.ok) return setCalStatus("error");
        const r = (await res.json()) as { status: "ok"; events: ShiftEvent[] } | { status: "reconnect" | "error" };
        if (r.status === "ok") {
          setEvents(r.events);
          setCalStatus("ok");
        } else setCalStatus(r.status);
      } catch {
        setCalStatus("error");
      }
    };
    void load();
    const id = setInterval(() => void load(), 30 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - last > 30 * 60 * 1000) void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const calType = useMemo<DayType | null>(
    () => (events ? detectDayType(events, new Date(dayTick)) : null),
    [events, dayTick],
  );

  const shiftsToday = useMemo(() => {
    const t = new Date(dayTick).toDateString();
    return (events ?? []).filter((e) => new Date(e.start).toDateString() === t || new Date(e.end).toDateString() === t);
  }, [events, dayTick]);

  const setManual = useCallback((t: DayType | null) => {
    setManualDay(t);
    try {
      if (t) localStorage.setItem(DAY_KEY, JSON.stringify({ date: todayKey(), t }));
      else localStorage.removeItem(DAY_KEY);
    } catch {}
  }, []);

  const importFile = useCallback(
    async (file: File): Promise<"ok" | "invalid" | "cancelled"> => {
      const sync = syncRef.current;
      if (!sync) return "cancelled";
      if (sync.currentVersion > 0 && !window.confirm("הייבוא יחליף את כל ההתקדמות השמורה כרגע. להמשיך?")) return "cancelled";
      try {
        const res = await fetch("/api/state/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: await file.text(),
        });
        if (!res.ok) return "invalid";
        sync.adopt(await res.json());
        setEmpty(false);
        return "ok";
      } catch {
        return "invalid";
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    await authClient.signOut();
    try {
      localStorage.removeItem(CACHE_KEY);
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("pages-")).map((k) => caches.delete(k)));
    } catch {}
    router.replace("/signin");
  }, [router]);

  const value = useMemo<HubContextValue>(
    () => ({
      state,
      ready,
      dispatch,
      email,
      sync: { status: syncStatus, empty },
      day: {
        type: manualDay ?? calType ?? "off",
        source: manualDay ? "manual" : calType ? "calendar" : "default",
        setManual,
      },
      calendar: { status: calStatus, shiftsToday, reconnect: () => void signInWithGoogle("/") },
      importFile,
      signOut,
    }),
    [state, ready, dispatch, email, syncStatus, empty, manualDay, calType, setManual, calStatus, shiftsToday, importFile, signOut],
  );

  return <HubContext value={value}>{children}</HubContext>;
}
