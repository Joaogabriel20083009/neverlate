import { desc, eq } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { deleteSleep, saveSleep } from "../actions-routine";
import { PageHeader } from "@/components/page-header";
import { db } from "@/db";
import { sleepLog } from "@/db/schema";
import { formatDay, todayIn } from "@/lib/dates";
import { average, formatDuration } from "@/lib/routine";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export const metadata: Metadata = { title: "Sono" };

export default async function SleepPage() {
  const user = await requireUser();
  const today = todayIn(user.timezone ?? DEFAULT_TIMEZONE);
  const logs = await db.select().from(sleepLog).where(eq(sleepLog.userId, user.id)).orderBy(desc(sleepLog.day)).limit(14);
  return (
    <>
      <PageHeader title="Sono" />
      <div className="space-y-5">
        <form action={saveSleep} className="card space-y-4 p-5">
          <label className="block space-y-1.5 text-sm font-medium">
            Data ao acordar
            <input type="date" name="day" defaultValue={today} max={today} required className="field" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5 text-sm font-medium">
              Dormiu às
              <input type="time" name="bed" defaultValue="23:00" required className="field" />
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Acordou às
              <input type="time" name="wake" defaultValue="07:00" required className="field" />
            </label>
          </div>
          <label className="block space-y-1.5 text-sm font-medium">
            Qualidade (opcional)
            <select name="quality" className="field" defaultValue="">
              <option value="">Não avaliar</option>
              <option value="1">1 · Péssima</option><option value="2">2 · Ruim</option><option value="3">3 · Regular</option>
              <option value="4">4 · Boa</option><option value="5">5 · Ótima</option>
            </select>
          </label>
          <button className="btn btn-primary w-full">Salvar sono</button>
          <p className="text-xs text-muted">Registrar o mesmo dia de novo substitui a noite anterior.</p>
        </form>

        {logs.length > 0 && (
          <section className="space-y-2">
            <h2 className="font-semibold">Média das últimas {logs.length} {logs.length === 1 ? "noite" : "noites"}: {formatDuration(average(logs.map((l) => l.minutes)))}</h2>
            <ul className="card divide-y divide-line">
              {logs.map((l) => (
                <li key={l.id} className="flex items-center gap-2 px-4">
                  <p className="flex-1 py-3">
                    <span className="inline-block first-letter:uppercase">{formatDay(l.day, "short")}</span> · {formatDuration(l.minutes)}
                    {l.quality && <span className="text-muted"> · qualidade {l.quality}/5</span>}
                  </p>
                  <form action={deleteSleep}>
                    <input type="hidden" name="id" value={l.id} />
                    <button aria-label={`Excluir sono de ${formatDay(l.day, "short")}`} className="grid size-11 place-items-center text-muted">
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
