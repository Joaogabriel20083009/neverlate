import { desc, eq, sum } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { and } from "drizzle-orm";
import { deleteFocus, saveFocus } from "../actions-routine";
import { FocusTimer } from "@/components/focus-timer";
import { PageHeader } from "@/components/page-header";
import { db } from "@/db";
import { focusSession } from "@/db/schema";
import { todayIn } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export const metadata: Metadata = { title: "Foco" };

export default async function FocusPage() {
  const user = await requireUser();
  const today = todayIn(user.timezone ?? DEFAULT_TIMEZONE);
  const [recent, [{ total }]] = await Promise.all([
    db.select().from(focusSession).where(eq(focusSession.userId, user.id)).orderBy(desc(focusSession.createdAt)).limit(10),
    db.select({ total: sum(focusSession.minutes) }).from(focusSession).where(and(eq(focusSession.userId, user.id), eq(focusSession.day, today))),
  ]);
  return (
    <>
      <PageHeader title="Foco" />
      <div className="space-y-5">
        <FocusTimer />
        <p className="text-center font-medium">Hoje: {Number(total ?? 0)} min de foco</p>

        <form action={saveFocus} className="card space-y-3 p-5">
          <h2 className="font-semibold">Registrar manualmente</h2>
          <div className="grid grid-cols-[6rem_1fr] gap-3">
            <label className="block space-y-1.5 text-sm font-medium">
              Minutos
              <input type="number" name="minutes" min={1} max={480} required defaultValue={25} className="field" />
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Foco
              <input name="label" maxLength={80} placeholder="Opcional" className="field" />
            </label>
          </div>
          <button className="btn btn-secondary w-full">Registrar</button>
        </form>

        {recent.length > 0 && (
          <ul className="card divide-y divide-line">
            {recent.map((s) => (
              <li key={s.id} className="flex items-center gap-2 px-4">
                <p className="min-w-0 flex-1 truncate py-3">{s.minutes} min{s.label ? ` · ${s.label}` : ""}</p>
                <form action={deleteFocus}>
                  <input type="hidden" name="id" value={s.id} />
                  <button aria-label={`Excluir sessão de ${s.minutes} min`} className="grid size-11 place-items-center text-muted">
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
