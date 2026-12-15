import { asc, eq } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { createGoal, deleteGoal, setGoalProgress } from "../actions-routine";
import { PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { db } from "@/db";
import { goal } from "@/db/schema";
import { formatDay } from "@/lib/dates";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Objetivos" };

export default async function GoalsPage() {
  const user = await requireUser();
  const goals = await db.select().from(goal).where(eq(goal.userId, user.id)).orderBy(asc(goal.createdAt));
  return (
    <>
      <PageHeader title="Objetivos" />
      <div className="space-y-5">
        <QuickAdd action={createGoal} name="title" maxLength={120} label="Novo objetivo" placeholder="Ex.: Passar no vestibular">
          <label className="flex items-center gap-3 text-sm text-muted">
            Prazo (opcional)
            <input type="date" name="targetDate" className="field !min-h-11 flex-1" />
          </label>
        </QuickAdd>
        {goals.length === 0 ? (
          <p className="card p-6 text-center text-muted">Objetivos são metas maiores que uma tarefa. Acompanhe o progresso de 0 a 100%.</p>
        ) : (
          <ul className="space-y-3">
            {goals.map((g) => (
              <li key={g.id} className="card space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words font-medium">{g.title}</p>
                    {g.targetDate && <p className="text-xs text-muted">Até {formatDay(g.targetDate, "short")}</p>}
                  </div>
                  <p className="font-semibold tabular-nums">{g.progress}%</p>
                </div>
                <form action={setGoalProgress} className="flex items-center gap-3">
                  <input type="hidden" name="id" value={g.id} />
                  <input type="range" name="progress" min={0} max={100} step={5} defaultValue={g.progress}
                    aria-label={`Progresso: ${g.title}`} className="h-11 flex-1 accent-[var(--accent)]" />
                  <button aria-label={`Salvar progresso: ${g.title}`} className="btn btn-secondary !min-h-11 !px-4">Salvar</button>
                </form>
                <form action={deleteGoal} className="text-right">
                  <input type="hidden" name="id" value={g.id} />
                  <button aria-label={`Excluir objetivo: ${g.title}`} className="inline-flex min-h-11 items-center gap-1 text-sm text-muted">
                    <Trash2 className="size-4" aria-hidden="true" /> Excluir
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
