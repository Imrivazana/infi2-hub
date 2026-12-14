import { merge3, type Json } from "./merge";
import type { HubState } from "./state";

// Keeps the hub's state in step with the server.
// - Edits are pushed after a short pause, with the version they were based on.
// - If another device saved in between (HTTP 409), the two versions are merged
//   three-way and pushed again, so neither device's edits are lost.
// - Pulls happen on start, when the tab becomes visible again, and every minute.
// - Offline, edits stay in localStorage (the engine does that) and are pushed
//   when the connection returns.

export type SyncStatus = "loading" | "saving" | "saved" | "offline" | "error" | "empty";

interface Stored {
  data: HubState | null;
  version: number;
  updatedAt: string | null;
}

export interface SyncOptions {
  onRemote: (data: HubState) => void;
  onStatus: (s: SyncStatus) => void;
  onSignedOut: () => void;
  fetchImpl?: typeof fetch;
  debounceMs?: number;
}

export class StateSync {
  private base: HubState | null = null;
  private version = 0;
  private dirty: HubState | null = null;
  private inflight = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private readonly f: typeof fetch;

  constructor(private readonly o: SyncOptions) {
    this.f = o.fetchImpl ?? ((...a) => fetch(...a));
  }

  get currentVersion() {
    return this.version;
  }

  /** Loads the server copy. Returns false if there is none yet. */
  async pull(): Promise<boolean> {
    if (this.inflight) return true;
    let res: Response;
    try {
      res = await this.f("/api/state", { cache: "no-store" });
    } catch {
      this.o.onStatus("offline");
      return true;
    }
    if (res.status === 401) {
      this.o.onSignedOut();
      return true;
    }
    if (!res.ok) {
      this.o.onStatus("error");
      return true;
    }
    const s = (await res.json()) as Stored;
    if (s.data === null) {
      this.version = 0;
      this.o.onStatus("empty");
      return false;
    }
    if (s.version !== this.version) this.adopt(s);
    else if (!this.dirty) this.o.onStatus("saved");
    return true;
  }

  /** Takes a server document as the new base, merging any unsaved local edits on top. */
  adopt(s: Stored) {
    const remote = (s.data ?? {}) as HubState;
    if (this.dirty) {
      const merged = merge3(this.base as Json, this.dirty as Json, remote as Json) as HubState;
      this.base = remote;
      this.version = s.version;
      this.dirty = merged;
      this.o.onRemote(merged);
      this.schedule(0);
    } else {
      this.base = remote;
      this.version = s.version;
      this.o.onRemote(remote);
      this.o.onStatus("saved");
    }
  }

  /** Called by the engine after every change. */
  push(state: HubState) {
    this.dirty = state;
    this.o.onStatus("saving");
    this.schedule(this.o.debounceMs ?? 600);
  }

  private schedule(ms: number) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), ms);
  }

  async flush(): Promise<void> {
    if (this.inflight || !this.dirty) return;
    this.inflight = true;
    const sent = this.dirty;
    let again = false;
    try {
      const res = await this.f("/api/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: sent, baseVersion: this.version }),
      });
      if (res.status === 401) {
        this.o.onSignedOut();
      } else if (res.status === 409) {
        // Another device saved first: merge its version with ours and try again.
        const { current } = (await res.json()) as { current: Stored };
        const remote = (current.data ?? {}) as HubState;
        const merged = merge3(this.base as Json, this.dirty as Json, remote as Json) as HubState;
        this.base = remote;
        this.version = current.version;
        this.dirty = merged;
        this.o.onRemote(merged);
        again = true;
      } else if (!res.ok) {
        throw new Error(String(res.status));
      } else {
        const saved = (await res.json()) as Stored;
        this.base = sent;
        this.version = saved.version;
        if (this.dirty === sent) {
          this.dirty = null;
          this.o.onStatus("saved");
        } else {
          again = true;
        }
      }
    } catch {
      this.o.onStatus(typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "error");
      clearTimeout(this.retry);
      this.retry = setTimeout(() => void this.flush(), 15000);
    } finally {
      this.inflight = false;
    }
    if (again) await this.flush();
  }

  stop() {
    clearTimeout(this.timer);
    clearTimeout(this.retry);
  }
}

export const SYNC_TEXT: Record<SyncStatus, string> = {
  loading: "טוען את ההתקדמות מהשרת…",
  saving: "שומר…",
  saved: "ההתקדמות נשמרה ומסונכרנת בין המחשב לטלפון.",
  offline: "אין חיבור כרגע. ההתקדמות נשמרת בדפדפן ותסונכרן כשהחיבור יחזור.",
  error: "השמירה בשרת לא הצליחה. ההתקדמות נשמרת בדפדפן, וננסה שוב בעוד רגע.",
  empty: "עוד אין התקדמות שמורה בשרת. אפשר לייבא קובץ התקדמות, או פשוט להתחיל.",
};
