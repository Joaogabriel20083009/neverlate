"use server";
import { and, asc, eq, gt, isNull, lt, lte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { assistantUsage, calendarEvent, focusSession, habit, inboxItem, task, user as userTable } from "@/db/schema";
import { busyByDay } from "@/lib/availability";
import { HELP_TEXT, interpret, type Proposal } from "@/lib/assistant";
import { dayRange, formatDay, formatTime, todayIn, zonedToUtc } from "@/lib/dates";
import { freeSlots } from "@/lib/free-slots";
import { planOf } from "@/lib/plans";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";
import { assistantMessage, proposalInput } from "@/lib/validation";

export type AssistantReply =
  | { type: "answer"; text: string }
  | { type: "proposal"; summary: string; proposal: Proposal }
  | { type: "limit"; text: string };

const range = (a: Date, b: Date, tz: string) => `${formatTime(a, tz)}–${formatTime(b, tz)}`;

/** Interpreta uma mensagem. Só lê dados; nada é gravado aqui (exceto o contador de uso). */
export async function askAssistant(message: string): Promise<AssistantReply> {
  const user = await requireUser();
  const tz = user.timezone ?? DEFAULT_TIMEZONE;
  const text = assistantMessage.safeParse(message);
  if (!text.success) return { type: "answer", text: "Escreva uma mensagem de até 500 caracteres." };

  const today = todayIn(tz);
  const [{ plan }] = await db.select({ plan: userTable.plan }).from(userTable).where(eq(userTable.id, user.id));
  const limit = planOf(plan).assistantPerDay;
  // Incremento condicional e atômico: só conta se ainda houver cota.
  await db.insert(assistantUsage).values({ userId: user.id, day: today, count: 0 }).onConflictDoNothing();
  const used = await db.update(assistantUsage).set({ count: sql`${assistantUsage.count} + 1` })
    .where(and(eq(assistantUsage.userId, user.id), eq(assistantUsage.day, today), lt(assistantUsage.count, limit)))
    .returning({ id: assistantUsage.id });
  if (used.length === 0) return { type: "limit", text: `Você usou as ${limit} mensagens de hoje do plano ${planOf(plan).label}. Volta amanhã.` };

  const intent = interpret(text.data, today);
  if (intent.type === "help") return { type: "answer", text: HELP_TEXT };
  if (intent.type === "proposal") return { type: "proposal", summary: intent.summary, proposal: intent.proposal };

  const { start, end } = dayRange(intent.date, tz);
  const events = await db.select().from(calendarEvent)
    .where(and(eq(calendarEvent.userId, user.id), lt(calendarEvent.startsAt, end), gt(calendarEvent.endsAt, start)))
    .orderBy(asc(calendarEvent.startsAt));
  const busy = busyByDay(events.map((e) => ({ start: e.startsAt, end: e.endsAt })), [intent.date], tz)[0].busy;
  const now = new Date();
  const from = new Date(Math.max(zonedToUtc(`${intent.date}T08:00`, tz).getTime(), intent.date === today ? now.getTime() : 0));
  const slots = freeSlots(busy, from, zonedToUtc(`${intent.date}T22:00`, tz), 30);
  const freeText = slots.length ? slots.map((s) => range(s.start, s.end, tz)).join(", ") : "nenhum intervalo de 30 min ou mais entre 8h e 22h";
  const title = formatDay(intent.date);

  if (intent.type === "free") return { type: "answer", text: `Horários livres em ${title}: ${freeText}.` };

  const due = await db.select({ title: task.title, priority: task.priority }).from(task)
    .where(and(eq(task.userId, user.id), isNull(task.completedAt), lte(task.dueDate, intent.date)))
    .orderBy(sql`${task.priority} desc`, asc(task.dueDate)).limit(8);
  const lines = [`Resumo de ${title}:`];
  lines.push(events.length ? `Compromissos: ${events.map((e) => `${e.title} (${range(e.startsAt, e.endsAt, tz)})`).join("; ")}.` : "Nenhum compromisso.");
  lines.push(due.length ? `Tarefas pendentes até essa data: ${due.map((t) => t.title).join("; ")}.` : "Nenhuma tarefa pendente com prazo até essa data.");
  lines.push(`Horários livres: ${freeText}.`);
  if (due.length && slots.length) lines.push(`Sugestão: faça "${due[0].title}" às ${formatTime(slots[0].start, tz)}, no primeiro intervalo livre.`);
  return { type: "answer", text: lines.join("\n") };
}

/** Executa uma proposta já confirmada pelo usuário. Revalida tudo no servidor. */
export async function confirmProposal(input: unknown): Promise<{ ok: boolean; text: string }> {
  const user = await requireUser();
  const tz = user.timezone ?? DEFAULT_TIMEZONE;
  const parsed = proposalInput.safeParse(input);
  if (!parsed.success) return { ok: false, text: "Não consegui validar esse pedido. Tente escrever de novo." };
  const p = parsed.data;

  switch (p.kind) {
    case "task":
      await db.insert(task).values({ userId: user.id, title: p.title, dueDate: p.dueDate ?? null });
      break;
    case "event": {
      const startsAt = zonedToUtc(p.start, tz);
      const endsAt = zonedToUtc(p.end, tz);
      if (endsAt <= startsAt) return { ok: false, text: "O fim precisa ser depois do início." };
      await db.insert(calendarEvent).values({ userId: user.id, title: p.title, startsAt, endsAt });
      break;
    }
    case "inbox":
      await db.insert(inboxItem).values({ userId: user.id, text: p.text });
      break;
    case "habit":
      await db.insert(habit).values({ userId: user.id, name: p.name });
      break;
    case "focus":
      await db.insert(focusSession).values({ userId: user.id, day: todayIn(tz), minutes: p.minutes, label: null });
      break;
  }
  revalidatePath("/", "layout");
  return { ok: true, text: "Pronto, feito." };
}
