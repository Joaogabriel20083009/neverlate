/**
 * Datas e fusos. Instantes ficam em UTC no banco; "dia" e "hora" só fazem sentido
 * dentro do fuso do usuário, então toda conversão passa por aqui.
 */

function offsetMinutes(instant: Date, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric",
    }).formatToParts(instant).map((p) => [p.type, Number(p.value)]),
  );
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return Math.round((asUtc - Math.floor(instant.getTime() / 1000) * 1000) / 60000);
}

/** "2026-12-15T09:30" no fuso informado → instante UTC. */
export function zonedToUtc(local: string, timeZone: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!match) throw new Error("Data inválida");
  const [y, mo, d, h, mi] = match.slice(1).map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let result = guess - offsetMinutes(new Date(guess), timeZone) * 60000;
  result = guess - offsetMinutes(new Date(result), timeZone) * 60000; // corrige horário de verão
  return new Date(result);
}

export function isDateString(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

export function addDays(dateStr: string, days: number) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Data civil de hoje no fuso do usuário. */
export function todayIn(timeZone: string, now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** [início, fim) de um dia civil, em UTC. */
export function dayRange(dateStr: string, timeZone: string) {
  return {
    start: zonedToUtc(`${dateStr}T00:00`, timeZone),
    end: zonedToUtc(`${addDays(dateStr, 1)}T00:00`, timeZone),
  };
}

export function dateKey(instant: Date, timeZone: string) {
  return todayIn(timeZone, instant);
}

export function formatTime(instant: Date, timeZone: string) {
  return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone }).format(instant);
}

export function formatDay(dateStr: string, style: "long" | "short" = "long") {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: style === "long" ? "long" : "short", day: "numeric", month: style === "long" ? "long" : "short", timeZone: "UTC",
  }).format(new Date(`${dateStr}T00:00:00Z`));
}

export function monthTitle(dateStr: string) {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${dateStr}T00:00:00Z`));
}

/** Semanas (domingo a sábado) que cobrem o mês de `dateStr`. */
export function monthGrid(dateStr: string) {
  const first = `${dateStr.slice(0, 7)}-01`;
  const dow = new Date(`${first}T00:00:00Z`).getUTCDay();
  const start = addDays(first, -dow);
  const month = dateStr.slice(0, 7);
  const days: { date: string; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const date = addDays(start, i);
    days.push({ date, inMonth: date.startsWith(month) });
    if (i >= 34 && date.slice(0, 7) !== month && new Date(`${date}T00:00:00Z`).getUTCDay() === 6) break;
  }
  return days;
}

export function shiftMonth(dateStr: string, delta: number) {
  const d = new Date(`${dateStr.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 10);
}
