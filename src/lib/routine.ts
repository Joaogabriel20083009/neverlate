import { addDays } from "./dates";

/** Dias seguidos com o hábito feito. Se hoje ainda não foi feito, a sequência de ontem continua valendo. */
export function streak(done: ReadonlySet<string>, today: string) {
  let day = done.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (done.has(day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

/** Minutos entre dormir e acordar ("HH:MM"), atravessando a meia-noite quando preciso. */
export function sleepMinutes(bed: string, wake: string) {
  const [bh, bm] = bed.split(":").map(Number);
  const [wh, wm] = wake.split(":").map(Number);
  return ((((wh * 60 + wm) - (bh * 60 + bm)) % 1440) + 1440) % 1440;
}

/** Os últimos `n` dias terminando em `today`, do mais antigo ao mais recente. */
export function lastDays(today: string, n: number) {
  return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)));
}

export function formatDuration(minutes: number) {
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
}

export function average(values: number[]) {
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;
}
