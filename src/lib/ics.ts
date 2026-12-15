import { createHash } from "node:crypto";
import { isDateString, zonedToUtc } from "./dates";
import { isValidTimezone } from "./timezone";

export type IcsEvent = { uid: string; title: string; location: string | null; startsAt: Date; endsAt: Date };

const MAX_EVENTS = 500;
const HOUR = 3600_000;

/* ---------- gerar ---------- */

const escapeText = (v: string) => v.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Quebra linhas em 75 bytes (RFC 5545), sem partir caracteres multibyte. */
export function fold(line: string) {
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const size = Buffer.byteLength(ch);
    if (bytes + size > (out.length === 0 ? 75 : 74)) {
      out.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join("\r\n ");
}

export function buildIcs(events: IcsEvent[], now = new Date()) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NeverLate//PT-BR", "CALSCALE:GREGORIAN"];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${utc(now)}`,
      `DTSTART:${utc(e.startsAt)}`,
      `DTEND:${utc(e.endsAt)}`,
      `SUMMARY:${escapeText(e.title)}`,
    );
    if (e.location) lines.push(`LOCATION:${escapeText(e.location)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/* ---------- ler ---------- */

const unescapeText = (v: string) => v.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();

type Prop = { params: Record<string, string>; value: string };

function parseDate(prop: Prop | undefined, userTz: string): { at: Date; allDay: boolean } | null {
  if (!prop) return null;
  const v = prop.value.trim();
  const date = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if (date) {
    const day = `${date[1]}-${date[2]}-${date[3]}`;
    return isDateString(day) ? { at: zonedToUtc(`${day}T00:00`, userTz), allDay: true } : null;
  }
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/.exec(v);
  if (!m) return null;
  const day = `${m[1]}-${m[2]}-${m[3]}`;
  if (!isDateString(day) || Number(m[4]) > 23 || Number(m[5]) > 59) return null;
  const local = `${day}T${m[4]}:${m[5]}`;
  if (m[7]) return { at: new Date(`${local}:${m[6] ?? "00"}Z`), allDay: false };
  const tzid = prop.params.TZID;
  return { at: zonedToUtc(local, tzid && isValidTimezone(tzid) ? tzid : userTz), allDay: false };
}

/** Lê VEVENTs. Eventos recorrentes (RRULE), cancelados ou sem data válida são ignorados e contados. */
export function parseIcs(text: string, userTz: string): { events: IcsEvent[]; skipped: number } {
  const lines = text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  const events: IcsEvent[] = [];
  let skipped = 0;
  let props: Map<string, Prop> | null = null;

  for (const line of lines) {
    if (line.toUpperCase() === "BEGIN:VEVENT") { props = new Map(); continue; }
    if (line.toUpperCase() === "END:VEVENT" && props) {
      const current = props;
      props = null;
      if (events.length >= MAX_EVENTS) { skipped++; continue; }
      const start = parseDate(current.get("DTSTART"), userTz);
      if (!start || current.has("RRULE") || current.get("STATUS")?.value.toUpperCase() === "CANCELLED") { skipped++; continue; }
      const end = parseDate(current.get("DTEND"), userTz);
      let endsAt = end?.at ?? new Date(start.at.getTime() + (start.allDay ? 24 * HOUR : HOUR));
      if (endsAt <= start.at) endsAt = new Date(start.at.getTime() + HOUR);
      const title = unescapeText(current.get("SUMMARY")?.value ?? "").slice(0, 200) || "(Sem título)";
      const location = unescapeText(current.get("LOCATION")?.value ?? "").slice(0, 200) || null;
      const uid = (current.get("UID")?.value.trim().slice(0, 200))
        || `import-${createHash("sha1").update(`${title}|${start.at.toISOString()}`).digest("hex").slice(0, 24)}`;
      events.push({ uid, title, location, startsAt: start.at, endsAt });
      continue;
    }
    if (!props) continue;
    const colon = line.indexOf(":");
    if (colon < 1) continue;
    const [name, ...rawParams] = line.slice(0, colon).split(";");
    const params: Record<string, string> = {};
    for (const p of rawParams) {
      const eq = p.indexOf("=");
      if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, "");
    }
    props.set(name.toUpperCase(), { params, value: line.slice(colon + 1) });
  }
  return { events, skipped };
}
