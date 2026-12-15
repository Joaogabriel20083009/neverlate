import { dayRange } from "./dates";

export type Interval = { start: Date; end: Date };

/** Une intervalos que se sobrepõem ou encostam. */
export function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = [...intervals].sort((a, b) => a.start.getTime() - b.start.getTime());
  const merged: Interval[] = [];
  for (const i of sorted) {
    const last = merged[merged.length - 1];
    if (last && i.start <= last.end) {
      if (i.end > last.end) last.end = i.end;
    } else merged.push({ start: i.start, end: i.end });
  }
  return merged;
}

/** Horários ocupados por dia civil: recorta eventos que atravessam a meia-noite e une sobreposições. */
export function busyByDay(events: Interval[], days: string[], timeZone: string) {
  return days.map((day) => {
    const { start, end } = dayRange(day, timeZone);
    const clipped = events
      .filter((e) => e.start < end && e.end > start)
      .map((e) => ({ start: e.start < start ? start : e.start, end: e.end > end ? end : e.end }));
    return { day, busy: mergeIntervals(clipped) };
  });
}
