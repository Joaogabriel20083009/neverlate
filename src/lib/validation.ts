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
