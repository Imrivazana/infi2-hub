// The study state document. Field names are kept short and unchanged from the
// first version of the hub, so existing progress keeps loading.

export interface NextStep {
  /** mission name, e.g. "פירוק" */
  m: string;
  /** target, e.g. "יחידה 2 – שיטות אינטגרציה" */
  t: string;
  /** a tiny first step */
  s: string;
  /** when */
  w: string;
}

export interface SessionEntry {
  /** local date, YYYY-MM-DD */
  d: string;
  u: number;
  m: string;
  min: number;
  /** optional: page reached */
  pg?: number;
  /** optional: one-line note from the wrap-up */
  note?: string;
}

export interface RunningTimer {
  /** epoch ms when the current run started (or resumed) */
  st: number;
  u: number;
  m: string;
  /** ms accumulated before the current run (pauses) */
  acc?: number;
  paused?: boolean;
  /** target length in minutes (0 = open-ended) */
  target?: number;
}

export interface KeyQuestion {
  id: string;
  u: number;
  t: string;
  src?: string;
  note?: string;
  /** solo-solve streak */
  st: number;
  /** last attempt date, YYYY-MM-DD */
  last: string | null;
  /** date added, YYYY-MM-DD */
  add?: string;
}

export interface FlashResult {
  /** 1 knew, 0 not yet */
  r: number;
  /** epoch ms of last attempt */
  l: number;
  n?: number;
}

export interface ExamResult {
  d?: boolean;
  s?: number | "";
}

export interface LogEntry {
  d: string;
  m: string;
  t: string;
}

export interface Hub {
  /** g[unit][missionIndex] = done */
  g: Record<string, Record<string, boolean>>;
  /** w[week][taskIndex] = done */
  w: Record<string, Record<string, boolean>>;
  ex: Record<string, ExamResult>;
  next: NextStep | null;
  /** sub-step checks for the next-step card */
  ns: boolean[];
  log: LogEntry[];
  /** sub[unit][missionIndex] = step checks */
  sub: Record<string, Record<string, boolean[]>>;
  /** watched sittings: r{session}{a|b} (Regev), g{session} (Greenstein) */
  lec: Record<string, boolean>;
  /** page reached per sitting key */
  pg: Record<string, number>;
  sess: SessionEntry[];
  tm: RunningTimer | null;
  fc: Record<string, FlashResult>;
  /** open-questions notes per unit */
  q: Record<string, string>;
  kq: KeyQuestion[];
}

export const DEFAULT_HUB: Hub = {
  g: {},
  w: {},
  ex: {},
  next: { m: "סיור", t: "כל 7 היחידות – כותרות, משפטים עם שם, תרגילי סיום", s: "לפתוח את כרך א בתוכן העניינים", w: "היום" },
  ns: [],
  log: [],
  sub: {},
  lec: {},
  pg: {},
  sess: [],
  tm: null,
  fc: {},
  q: {},
  kq: [],
};

/** Fills in missing fields so older documents and partial imports are safe to read. */
export function normalize(raw: unknown): Hub {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Hub> & Record<string, unknown>;
  return {
    ...r,
    g: r.g ?? {},
    w: r.w ?? {},
    ex: r.ex ?? {},
    next: r.next === undefined ? DEFAULT_HUB.next : r.next,
    ns: Array.isArray(r.ns) ? r.ns : [],
    log: Array.isArray(r.log) ? r.log : [],
    sub: r.sub ?? {},
    lec: r.lec ?? {},
    pg: r.pg ?? {},
    sess: Array.isArray(r.sess) ? r.sess : [],
    tm: r.tm ?? null,
    fc: r.fc ?? {},
    q: r.q ?? {},
    kq: Array.isArray(r.kq) ? r.kq : [],
  } as Hub;
}
