"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { area, calendarEvent, inboxItem, task, taskList } from "@/db/schema";
import { zonedToUtc } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";
import { areaInput, eventInput, idInput, inboxInput, listInput, taskInput } from "@/lib/validation";

// Regra de segurança: toda leitura e escrita filtra por user.id da sessão,
// e ids vindos do formulário (lista, área) só valem se pertencerem ao usuário.

const fields = (data: FormData) => Object.fromEntries(data);

async function ownedListId(userId: string, listId?: string) {
  if (!listId) return null;
  const found = await db.query.taskList.findFirst({
    where: and(eq(taskList.id, listId), eq(taskList.userId, userId)), columns: { id: true },
  });
  return found ? listId : null;
}

async function ownedAreaId(userId: string, areaId?: string) {
  if (!areaId) return null;
  const found = await db.query.area.findFirst({
    where: and(eq(area.id, areaId), eq(area.userId, userId)), columns: { id: true },
  });
  return found ? areaId : null;
}

export async function createTask(data: FormData) {
  const user = await requireUser();
  const input = taskInput.parse(fields(data));
  await db.insert(task).values({
    userId: user.id, title: input.title, dueDate: input.dueDate ?? null, priority: input.priority,
    listId: await ownedListId(user.id, input.listId),
  });
  revalidatePath("/", "layout");
}

export async function toggleTask(data: FormData) {
  const user = await requireUser();
  const { id } = idInput.parse(fields(data));
  const current = await db.query.task.findFirst({ where: and(eq(task.id, id), eq(task.userId, user.id)) });
  if (!current) return;
  await db.update(task).set({ completedAt: current.completedAt ? null : new Date() })
    .where(and(eq(task.id, id), eq(task.userId, user.id)));
  revalidatePath("/", "layout");
}

export async function deleteTask(data: FormData) {
  const user = await requireUser();
  const { id } = idInput.parse(fields(data));
  await db.delete(task).where(and(eq(task.id, id), eq(task.userId, user.id)));
  revalidatePath("/", "layout");
}

export async function createArea(data: FormData) {
  const user = await requireUser();
  const input = areaInput.parse(fields(data));
  await db.insert(area).values({ userId: user.id, name: input.name });
  revalidatePath("/", "layout");
}

export async function createList(data: FormData) {
  const user = await requireUser();
  const input = listInput.parse(fields(data));
  await db.insert(taskList).values({
    userId: user.id, name: input.name, areaId: await ownedAreaId(user.id, input.areaId),
  });
  revalidatePath("/", "layout");
}

export async function deleteList(data: FormData) {
  const user = await requireUser();
  const { id } = idInput.parse(fields(data));
  await db.delete(taskList).where(and(eq(taskList.id, id), eq(taskList.userId, user.id)));
  revalidatePath("/", "layout");
}

export async function createEvent(data: FormData) {
  const user = await requireUser();
  const input = eventInput.parse(fields(data));
  const tz = user.timezone ?? DEFAULT_TIMEZONE;
  const startsAt = zonedToUtc(input.start, tz);
  const endsAt = input.end ? zonedToUtc(input.end, tz) : new Date(startsAt.getTime() + 3600_000);
  if (endsAt <= startsAt) throw new Error("O fim precisa ser depois do início");
  await db.insert(calendarEvent).values({
    userId: user.id, title: input.title, location: input.location ?? null, startsAt, endsAt,
  });
  revalidatePath("/", "layout");
}

export async function deleteEvent(data: FormData) {
  const user = await requireUser();
  const { id } = idInput.parse(fields(data));
  await db.delete(calendarEvent).where(and(eq(calendarEvent.id, id), eq(calendarEvent.userId, user.id)));
  revalidatePath("/", "layout");
}

export async function addInboxItem(data: FormData) {
  const user = await requireUser();
  const input = inboxInput.parse(fields(data));
  await db.insert(inboxItem).values({ userId: user.id, text: input.text });
  revalidatePath("/", "layout");
}

export async function deleteInboxItem(data: FormData) {
  const user = await requireUser();
  const { id } = idInput.parse(fields(data));
  await db.delete(inboxItem).where(and(eq(inboxItem.id, id), eq(inboxItem.userId, user.id)));
  revalidatePath("/", "layout");
}

/** Vira tarefa e sai da inbox, na mesma transação. */
export async function inboxToTask(data: FormData) {
  const user = await requireUser();
  const { id } = idInput.parse(fields(data));
  await db.transaction(async (tx) => {
    const [item] = await tx.delete(inboxItem)
      .where(and(eq(inboxItem.id, id), eq(inboxItem.userId, user.id))).returning();
    if (item) await tx.insert(task).values({ userId: user.id, title: item.text.slice(0, 200) });
  });
  revalidatePath("/", "layout");
}
