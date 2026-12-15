import { z } from "zod";
import { isDateString } from "./dates";

const text = (max: number) => z.string().trim().min(1, "Campo obrigatório").max(max);
const emptyToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v);
const optionalText = (max: number) => z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());
const optionalDate = z.preprocess(emptyToUndefined, z.string().refine(isDateString, "Data inválida").optional());
const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Data e hora inválidas");

export const taskInput = z.object({
  title: text(200),
  listId: optionalText(64),
  dueDate: optionalDate,
  priority: z.coerce.number().int().min(0).max(3).default(0),
});
export const listInput = z.object({ name: text(60), areaId: optionalText(64) });
export const areaInput = z.object({ name: text(60) });
export const inboxInput = z.object({ text: text(500) });
export const idInput = z.object({ id: z.string().min(1).max(64) });
export const eventInput = z.object({
  title: text(200),
  location: optionalText(200),
  start: localDateTime,
  end: z.preprocess(emptyToUndefined, localDateTime.optional()),
});

const day = z.string().refine(isDateString, "Data inválida");
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida");

export const habitInput = z.object({ name: text(80) });
export const habitToggleInput = z.object({ id: z.string().min(1).max(64), day });
export const goalInput = z.object({ title: text(120), targetDate: optionalDate });
export const goalProgressInput = z.object({ id: z.string().min(1).max(64), progress: z.coerce.number().int().min(0).max(100) });
export const sleepInput = z.object({
  day, bed: clock, wake: clock,
  quality: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(5).optional()),
});
export const focusInput = z.object({
  minutes: z.coerce.number().int().min(1).max(480),
  label: optionalText(80),
});

export const proposalInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("task"), title: text(200), dueDate: optionalDate }),
  z.object({ kind: z.literal("event"), title: text(200), start: localDateTime, end: localDateTime }),
  z.object({ kind: z.literal("inbox"), text: text(500) }),
  z.object({ kind: z.literal("habit"), name: text(80) }),
  z.object({ kind: z.literal("focus"), minutes: z.coerce.number().int().min(1).max(480) }),
]);
export const assistantMessage = text(500);
