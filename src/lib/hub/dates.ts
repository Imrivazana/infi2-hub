// Local-date helpers. Dates in the state are local YYYY-MM-DD strings.

export const parseDay = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const today = (now: Date = new Date()) => startOfDay(now);

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Whole days from `from` (default today) to `d`. */
export const daysUntil = (d: Date, from: Date = today()) => Math.round((startOfDay(d).getTime() - from.getTime()) / 864e5);

/** Short Israeli date, e.g. 18/2 */
export const shortDate = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;

/** Sunday-based week start (Israeli week). */
export const weekStart = (d: Date = today()) => addDays(startOfDay(d), -startOfDay(d).getDay());

export const HE_DAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

/** 95 → "1:35 ש׳", 40 → "40 דק׳" */
export const fmtMinutes = (m: number) =>
  m < 60 ? `${Math.round(m)} דק׳` : `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, "0")} ש׳`;

/** 612 → "10.2" */
export const hoursOneDecimal = (m: number) => (m / 60).toFixed(1);

/** mm:ss or h:mm:ss */
export const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};
