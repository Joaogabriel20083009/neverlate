import { addDays, isDateString } from "./dates";

/**
 * Interpretador de comandos em português, por regras (sem modelo de linguagem).
 * Ele só PROPÕE; nada é gravado sem o usuário confirmar.
 */

export type Proposal =
  | { kind: "task"; title: string; dueDate?: string }
  | { kind: "event"; title: string; start: string; end: string }
  | { kind: "inbox"; text: string }
  | { kind: "habit"; name: string }
  | { kind: "focus"; minutes: number };

export type Intent =
  | { type: "proposal"; summary: string; proposal: Proposal }
  | { type: "plan"; date: string }
  | { type: "free"; date: string }
  | { type: "help" };

export const HELP_TEXT =
  'Posso criar tarefas ("lembrar de ligar para a mãe amanhã"), marcar compromissos ("marcar dentista dia 20 às 15h por 1 hora"), ' +
  'guardar anotações ("anotar: ideia de presente"), criar hábitos ("criar hábito de beber água"), registrar foco ("registrar 30 min de foco") ' +
  'e mostrar sua agenda ("planejar meu dia", "quando estou livre amanhã"). Sempre peço confirmação antes de mudar algo.';

// Remove acentos preservando o tamanho do texto, para os índices valerem no original.
const plain = (s: string) => [...s].map((c) => c.normalize("NFD").replace(/\p{M}/gu, "")).join("").toLowerCase();

const WEEKDAYS = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
type Span = { start: number; end: number };
const span = (m: RegExpExecArray): Span => ({ start: m.index, end: m.index + m[0].length });
const pad = (n: number) => String(n).padStart(2, "0");

function findDate(n: string, today: string): ({ date: string } & Span) | null {
  let m: RegExpExecArray | null;
  if ((m = /\bdepois de amanha\b/.exec(n))) return { date: addDays(today, 2), ...span(m) };
  if ((m = /\bamanha\b/.exec(n))) return { date: addDays(today, 1), ...span(m) };
  if ((m = /\bhoje\b/.exec(n))) return { date: today, ...span(m) };
  if ((m = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(n))) {
    const year = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : Number(today.slice(0, 4));
    let date = `${year}-${pad(Number(m[2]))}-${pad(Number(m[1]))}`;
    if (!isDateString(date)) return null;
    if (!m[3] && date < today) date = `${year + 1}-${date.slice(5)}`;
    return { date, ...span(m) };
  }
  if ((m = /\bdia\s+(\d{1,2})\b/.exec(n))) {
    const day = Number(m[1]);
    let year = Number(today.slice(0, 4));
    let month = Number(today.slice(5, 7));
    for (let i = 0; i < 14; i++) {
      const date = `${year}-${pad(month)}-${pad(day)}`;
      if (isDateString(date) && date >= today) return { date, ...span(m) };
      if (++month > 12) { month = 1; year++; }
    }
    return null;
  }
  if ((m = /\b(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?\b/.exec(n))) {
    const todayDow = new Date(`${today}T00:00:00Z`).getUTCDay();
    const delta = ((WEEKDAYS.indexOf(m[1]) - todayDow + 7) % 7) || 7;
    return { date: addDays(today, delta), ...span(m) };
  }
  return null;
}

function findDuration(n: string): ({ minutes: number } & Span) | null {
  const m = /\bpor\s+(\d+(?:[.,]\d+)?)\s*(horas?|h|minutos?|min)\b/.exec(n);
  if (!m) return null;
  const value = Number(m[1].replace(",", "."));
  const minutes = Math.round(/^h/.test(m[2]) ? value * 60 : value);
  return minutes >= 1 && minutes <= 1440 ? { minutes, ...span(m) } : null;
}

function findTime(n: string): ({ h: number; m: number } & Span) | null {
  let m: RegExpExecArray | null;
  const build = (h: number, min: number, period: string | undefined, s: Span) => {
    if (period && period !== "manha" && h < 12) h += 12;
    if (period === "manha" && h === 12) h = 0;
    return h <= 23 && min <= 59 ? { h, m: min, ...s } : null;
  };
  if ((m = /\bmeio[- ]?dia\b/.exec(n))) return { h: 12, m: 0, ...span(m) };
  if ((m = /\bas\s+(\d{1,2})(?:[:h](\d{2}))?\s*(?:h|horas?)?(?:\s*(?:da|de)\s+(manha|tarde|noite))?\b/.exec(n))) return build(Number(m[1]), Number(m[2] ?? 0), m[3], span(m));
  if ((m = /\b(\d{1,2}):(\d{2})\b/.exec(n))) return build(Number(m[1]), Number(m[2]), undefined, span(m));
  if ((m = /\b(\d{1,2})\s*h(?:(\d{2}))?\b(?:\s*(?:da|de)\s+(manha|tarde|noite))?/.exec(n))) return build(Number(m[1]), Number(m[2] ?? 0), m[3], span(m));
  return null;
}

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function cleanTitle(raw: string, spans: Span[]) {
  const chars = [...raw];
  // `raw` e `plain(raw)` têm o mesmo comprimento em unidades UTF-16; os spans valem nas duas
  let text = "";
  for (let i = 0, pos = 0; i < chars.length; pos += chars[i].length, i++) {
    text += spans.some((s) => pos >= s.start && pos < s.end) ? " " : chars[i];
  }
  text = text.replace(/\s+/g, " ").trim();
  // tira verbos de comando do começo ("criar tarefa ...", "marcar uma ...")
  for (let i = 0; i < 2; i++) {
    const lead = /^(?:por favor,?\s*)?(?:(?:criar|adicionar|marcar|marca|agendar|agenda|anotar|lembrar|lembre-me|me lembre|nova tarefa|tarefa|preciso|tenho que|fazer)\b(?:\s+(?:uma|um)\b)?(?:\s+(?:de|que|para|a|o)\b)?)\s*[:,-]?\s*/.exec(plain(text));
    if (!lead) break;
    text = text.slice(lead[0].length);
  }
  for (let i = 0; i < 4; i++) text = text.replace(/\s+(?:para|em|no|na|as|a|de|do|da|dia|por)$/i, "");
  return capitalize(text.replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, "").replace(/^(?:para|de|que)\s+/i, ""));
}

export function interpret(text: string, today: string): Intent {
  const raw = text.trim().replace(/\s+/g, " ");
  if (!raw) return { type: "help" };
  const n = plain(raw);
  const date = findDate(n, today);

  if (/^(ajuda|help|o que (voce )?(faz|sabe fazer)|como (voce )?funciona)/.test(n)) return { type: "help" };
  if (/\b(planej\w*|plano do dia|organiz\w+ (o |meu )?dia|minha agenda|o que tenho)\b/.test(n)) return { type: "plan", date: date?.date ?? today };
  if (/\b(quando (estou|estarei|tenho|posso)|horarios? livres?|estou livre|livre)\b/.test(n)) return { type: "free", date: date?.date ?? today };

  const habit = /^(?:criar|novo|adicionar|quero)\s+(?:um\s+)?(?:novo\s+)?habito(?:\s+(?:de|para|:))?\s+(.+)$/.exec(n);
  if (habit) {
    const name = capitalize(raw.slice(raw.length - habit[1].length).trim()).slice(0, 80);
    return { type: "proposal", summary: `Criar o hábito "${name}".`, proposal: { kind: "habit", name } };
  }

  const inbox = /^(?:anotar|anota|anotacao|nota|ideia)\s*[:,-]?\s+(.+)$/.exec(n);
  if (inbox) {
    const body = raw.slice(raw.length - inbox[1].length).trim().slice(0, 500);
    return { type: "proposal", summary: `Guardar na Inbox: "${body}".`, proposal: { kind: "inbox", text: body } };
  }

  const focus = /(\d+)\s*(minutos?|min|horas?|h)\b/.exec(n);
  if (focus && /\b(foco|focad\w+|foquei|estudei|estudo)\b/.test(n) && /\b(registr\w+|foquei|estudei|fiz|anot\w+)\b/.test(n)) {
    const minutes = /^h/.test(focus[2]) ? Number(focus[1]) * 60 : Number(focus[1]);
    if (minutes >= 1 && minutes <= 480) {
      return { type: "proposal", summary: `Registrar ${minutes} min de foco hoje.`, proposal: { kind: "focus", minutes } };
    }
  }

  const duration = findDuration(n);
  const masked = duration ? n.slice(0, duration.start) + " ".repeat(duration.end - duration.start) + n.slice(duration.end) : n;
  const time = findTime(masked);
  const spans = [date, time, duration].filter((s): s is NonNullable<typeof s> => s !== null);
  const title = cleanTitle(raw, spans);
  if (!title) return { type: "help" };

  const taskVerb = /^(?:por favor,?\s*)?(criar|adicionar|nova|tarefa|lembrar|lembre|me lembre|preciso|tenho que|fazer)\b/.test(n);
  const eventVerb = /^(?:por favor,?\s*)?(marcar|marca|agendar|agenda)\b/.test(n);

  if (eventVerb || (time && !taskVerb)) {
    const day = date?.date ?? today;
    const h = time ?? { h: 9, m: 0 };
    const startMin = h.h * 60 + h.m;
    const endMin = Math.min(startMin + (duration?.minutes ?? 60), 24 * 60 - 1);
    const start = `${day}T${pad(h.h)}:${pad(h.m)}`;
    const end = `${day}T${pad(Math.floor(endMin / 60))}:${pad(endMin % 60)}`;
    return {
      type: "proposal",
      summary: `Marcar "${title}" em ${day.split("-").reverse().join("/")}, das ${start.slice(11)} às ${end.slice(11)}.${time ? "" : " (Você não disse o horário; usei 9h.)"}`,
      proposal: { kind: "event", title: title.slice(0, 200), start, end },
    };
  }

  if (taskVerb || date) {
    return {
      type: "proposal",
      summary: `Criar a tarefa "${title}"${date ? ` para ${date.date.split("-").reverse().join("/")}` : ""}.`,
      proposal: { kind: "task", title: title.slice(0, 200), dueDate: date?.date },
    };
  }

  return {
    type: "proposal",
    summary: `Não reconheci um comando. Guardar "${raw.slice(0, 120)}" na Inbox para organizar depois?`,
    proposal: { kind: "inbox", text: raw.slice(0, 500) },
  };
}
