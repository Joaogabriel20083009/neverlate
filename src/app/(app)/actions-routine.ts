"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { focusSession, goal, habit, habitLog, sleepLog } from "@/db/schema";
import { addDays, todayIn } from "@/lib/dates";
import { sleepMinutes } from "@/lib/routine";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";
import { focusInput, goalInput, goalProgressInput, habitInput, habitToggleInput, idInput, sleepInput } from "@/lib/validation";

// Regra de segurança (igual à Fase 2): toda leitura e escrita filtra por user.id da sessão.

const fields = (data: FormData) => Object.fromEntries(data);
const refresh = () => revalidatePath("/", "layout");

export async function createHabit(data: FormData) {
  const user = await requireUser();
  const input = habitInput.parse(fields(data));
  await db.insert(habit).values({ userId: user.id, name: input.name });
  refresh();
}

export async function deleteHabit(data: FormData) {
  const user = await requireUser();
  const { id } = idInput.parse(fields(data));
  await db.delete(habit).where(and(eq(habit.id, id), eq(habit.userId, user.id)));
  refresh();
}

/** Marca ou desmarca o hábito em um dia (de hoje até 30 dias atrás). */
export async function toggleHabitDay(data: FormData) {
  const user = await requireUser();
  const { id, day } = habitToggleInput.parse(fields(data));
  const today = todayIn(user.timezone ?? DEFAULT_TIMEZONE);
  if (day > today || day < addDays(today, -30)) return;
  const owned = await db.query.habit.findFirst({ where: and(eq(habit.id, id), eq(habit.userId, user.id)), columns: { id: true } });
  if (!owned) return;
  const removed = await db.delete(habitLog)
    .where(and(eq(habitLog.habitId, id), eq(habitLog.userId, user.id), eq(habitLog.day, day))).returning({ id: habitLog.id });
  if (removed.length === 0) await db.insert(habitLog).values({ userId: user.id, habitId: id, day }).onConflictDoNothing();
  refresh();
}

export async function createGoal(data: FormData) {
  const user = await requireUser();
  const input = goalInput.parse(fields(data));
  await db.insert(goal).values({ userId: user.id, title: input.title, targetDate: input.targetDate ?? null });
  refresh();
}

export async function setGoalProgress(data: FormData) {
  const user = await requireUser();
  const { id, progress } = goalProgressInput.parse(fields(data));
  await db.update(goal).set({ progress }).where(and(eq(goal.id, id), eq(goal.userId, user.id)));
  refresh();
}

export async function deleteGoal(data: FormData) {
  const user = await requireUser();
  const { id } = idInput.parse(fields(data));
  await db.delete(goal).where(and(eq(goal.id, id), eq(goal.userId, user.id)));
  refresh();
}

export async function saveSleep(data: FormData) {
  const user = await requireUser();
  const input = sleepInput.parse(fields(data));
  const minutes = sleepMinutes(input.bed, input.wake);
  if (minutes === 0) throw new Error("Dormir e acordar no mesmo horário não é válido");
  if (input.day > todayIn(user.timezone ?? DEFAULT_TIMEZONE)) return;
  await db.insert(sleepLog).values({ userId: user.id, day: input.day, minutes, quality: input.quality ?? null })
    .onConflictDoUpdate({ target: [sleepLog.userId, sleepLog.day], set: { minutes, quality: input.quality ?? null } });
  refresh();
}

export async function deleteSleep(data: FormData) {
  const user = await requireUser();
  const { id } = idInput.parse(fields(data));
  await db.delete(sleepLog).where(and(eq(sleepLog.id, id), eq(sleepLog.userId, user.id)));
  refresh();
}

export async function saveFocus(data: FormData) {
  const user = await requireUser();
  const input = focusInput.parse(fields(data));
  await db.insert(focusSession).values({
    userId: user.id, day: todayIn(user.timezone ?? DEFAULT_TIMEZONE), minutes: input.minutes, label: input.label ?? null,
  });
  refresh();
}

export async function deleteFocus(data: FormData) {
  const user = await requireUser();
  const { id } = idInput.parse(fields(data));
  await db.delete(focusSession).where(and(eq(focusSession.id, id), eq(focusSession.userId, user.id)));
  refresh();
}
