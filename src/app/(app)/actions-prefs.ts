"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { user as userTable } from "@/db/schema";
import { TODAY_WIDGETS } from "@/lib/plans";
import { requireUser } from "@/lib/session";

/** Guarda quais blocos do painel Hoje ficam escondidos. Só aceita chaves conhecidas. */
export async function saveTodayWidgets(data: FormData) {
  const user = await requireUser();
  const shown = new Set(data.getAll("show").map(String));
  const hidden = TODAY_WIDGETS.filter((w) => !shown.has(w.key)).map((w) => w.key).join(",");
  await db.update(userTable).set({ todayHidden: hidden }).where(eq(userTable.id, user.id));
  revalidatePath("/", "layout");
}
