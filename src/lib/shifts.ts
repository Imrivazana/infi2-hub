import type { DayType } from "@/content/course";

// A work shift from Google Calendar, already filtered on the server to events
// whose title mentions a shift. Times are ISO strings.
export interface ShiftEvent {
  title: string;
  start: string;
  end: string;
}

export const SHIFT_TITLE = /shift|משמרת/i;

type Kind = "morning" | "evening" | "night" | "long" | "other";

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export function shiftKind(title: string, start: Date, end: Date): Kind {
  const t = title.toLowerCase();
  if (/night|לילה/.test(t)) return "night";
  if (/evening|ערב/.test(t)) return "evening";
  if (/morning|בוקר/.test(t)) return "morning";
  const hours = (end.getTime() - start.getTime()) / 36e5;
  if (hours >= 10) return "long";
  const h = start.getHours();
  if (h >= 20) return "night";
  if (h >= 12) return "evening";
  if (h < 9) return "morning";
  return "other";
}

/**
 * Picks the hub's day type from today's shifts, in the browser's time zone.
 * off: no shift · be: before an evening shift · am: after a day shift
 * bn: before a night shift · wk: at work (or just before an early start)
 * an: the day after a night shift
 */
export function detectDayType(events: ShiftEvent[], now: Date = new Date()): DayType {
  const shifts = events
    .filter((e) => SHIFT_TITLE.test(e.title))
    .map((e) => {
      const s = new Date(e.start);
      const en = new Date(e.end);
      return { s, e: en, kind: shiftKind(e.title, s, en) };
    })
    .filter((x) => !isNaN(x.s.getTime()) && !isNaN(x.e.getTime()));

  if (shifts.some((x) => x.s <= now && now < x.e)) return "wk";

  const nightEndedToday = shifts.find((x) => x.kind === "night" && sameDay(x.e, now) && x.e <= now);
  if (nightEndedToday && now.getHours() < 16) return "an";

  const today = shifts.filter((x) => sameDay(x.s, now)).sort((a, b) => +a.s - +b.s);
  const next = today.find((x) => x.s > now);
  if (next) {
    if (next.kind === "night") return "bn";
    if (next.kind === "evening" || next.s.getHours() >= 12) return "be";
    return "wk";
  }
  const ended = today.filter((x) => x.e <= now).pop();
  if (ended) {
    if (ended.kind === "night") return "an";
    return ended.e.getHours() < 19 ? "am" : "wk";
  }
  return "off";
}
