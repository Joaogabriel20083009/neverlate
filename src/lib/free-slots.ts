import { mergeIntervals, type Interval } from "./availability";

/** Intervalos livres dentro de [from, to), com pelo menos `minMinutes`. */
export function freeSlots(busy: Interval[], from: Date, to: Date, minMinutes = 30): Interval[] {
  const clipped = busy
    .filter((b) => b.end > from && b.start < to)
    .map((b) => ({ start: b.start < from ? from : b.start, end: b.end > to ? to : b.end }));
  const min = minMinutes * 60_000;
  const out: Interval[] = [];
  let cursor = from;
  for (const b of mergeIntervals(clipped)) {
    if (b.start.getTime() - cursor.getTime() >= min) out.push({ start: cursor, end: b.start });
    if (b.end > cursor) cursor = b.end;
  }
  if (to.getTime() - cursor.getTime() >= min) out.push({ start: cursor, end: to });
  return out;
}
