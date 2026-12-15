"use server";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { calendarEvent, shareLink } from "@/db/schema";
import { parseIcs } from "@/lib/ics";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

const MAX_BYTES = 1_000_000;

/** Importa eventos de um arquivo .ics. Reimportar o mesmo arquivo não duplica (pelo UID). */
export async function importIcs(data: FormData) {
  const user = await requireUser();
  const file = data.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) redirect("/calendario?importErro=1");

  const { events, skipped } = parseIcs(await file.text(), user.timezone ?? DEFAULT_TIMEZONE);
  let inserted = 0;
  for (let i = 0; i < events.length; i += 100) {
    const rows = await db.insert(calendarEvent)
      .values(events.slice(i, i + 100).map((e) => ({ userId: user.id, ...e })))
      .onConflictDoNothing({ target: [calendarEvent.userId, calendarEvent.uid] })
      .returning({ id: calendarEvent.id });
    inserted += rows.length;
  }
  revalidatePath("/", "layout");
  const ignored = skipped + (events.length - inserted);
  redirect(`/calendario?importados=${inserted}&ignorados=${ignored}`);
}

/** Cria (ou troca) o link público. O link antigo deixa de funcionar. */
export async function createShareLink() {
  const user = await requireUser();
  const token = randomBytes(24).toString("base64url");
  await db.insert(shareLink).values({ userId: user.id, token })
    .onConflictDoUpdate({ target: shareLink.userId, set: { token, createdAt: new Date() } });
  revalidatePath("/ajustes");
}

export async function revokeShareLink() {
  const user = await requireUser();
  await db.delete(shareLink).where(eq(shareLink.userId, user.id));
  revalidatePath("/ajustes");
}
