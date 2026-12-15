import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { createArea, createList, createTask, deleteList } from "../actions";
import { PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskRow } from "@/components/task-row";
import { db } from "@/db";
import { area, task, taskList } from "@/db/schema";
import { todayIn } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export const metadata: Metadata = { title: "Tarefas" };

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ lista?: string }> }) {
  const user = await requireUser();
  const { lista } = await searchParams;
  const today = todayIn(user.timezone ?? DEFAULT_TIMEZONE);

  const [lists, areas] = await Promise.all([
    db.select().from(taskList).where(eq(taskList.userId, user.id)).orderBy(asc(taskList.name)),
    db.select().from(area).where(eq(area.userId, user.id)).orderBy(asc(area.name)),
  ]);
  const current = lists.find((l) => l.id === lista);
  const scope = and(eq(task.userId, user.id), current ? eq(task.listId, current.id) : undefined);

  const open = await db.select().from(task).where(and(scope, isNull(task.completedAt)))
    .orderBy(sql`${task.dueDate} asc nulls last`, desc(task.priority), asc(task.createdAt));
  const done = await db.select().from(task).where(and(scope, sql`${task.completedAt} is not null`))
    .orderBy(desc(task.completedAt)).limit(20);

  const chip = (active: boolean) =>
    `rounded-full px-4 min-h-11 inline-flex items-center text-sm font-medium ${active ? "bg-accent text-accent-contrast" : "bg-surface-2"}`;

  return (
    <>
      <PageHeader title={current?.name ?? "Tarefas"} />
      <div className="space-y-5">
        <nav aria-label="Listas" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          <Link href="/tarefas" className={chip(!current)}>Todas</Link>
          {lists.map((l) => (
            <Link key={l.id} href={`/tarefas?lista=${l.id}`} className={chip(l.id === current?.id)}>
              {l.name}
            </Link>
          ))}
        </nav>

        <QuickAdd action={createTask} name="title" label="Nova tarefa" placeholder="Nova tarefa">
          <div className="grid grid-cols-3 gap-2">
            <input type="hidden" name="listId" value={current?.id ?? ""} />
            <input name="dueDate" type="date" aria-label="Data" className="field col-span-2" />
            <select name="priority" aria-label="Prioridade" className="field">
              <option value="0">Normal</option>
              <option value="1">Baixa</option>
              <option value="2">Média</option>
              <option value="3">Alta</option>
            </select>
          </div>
        </QuickAdd>

        {open.length === 0 ? (
          <p className="card p-6 text-center text-muted">Nada pendente. Aproveite.</p>
        ) : (
          <ul className="card divide-y divide-line">
            {open.map((t) => <TaskRow key={t.id} task={t} today={today} />)}
          </ul>
        )}

        {done.length > 0 && (
          <details className="card">
            <summary className="min-h-12 cursor-pointer px-5 py-3 font-medium">Concluídas ({done.length})</summary>
            <ul className="divide-y divide-line border-t border-line">
              {done.map((t) => <TaskRow key={t.id} task={t} today={today} />)}
            </ul>
          </details>
        )}

        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Listas e áreas</h2>
          {areas.length > 0 && (
            <p className="text-sm text-muted">Áreas: {areas.map((a) => a.name).join(", ")}</p>
          )}
          <form action={createList} className="grid grid-cols-[1fr_auto] gap-2">
            <input name="name" required maxLength={60} aria-label="Nome da lista" placeholder="Nova lista" className="field" />
            <button className="btn btn-secondary">Criar lista</button>
            {areas.length > 0 && (
              <select name="areaId" aria-label="Área da lista" className="field col-span-2">
                <option value="">Sem área</option>
                {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            )}
          </form>
          <form action={createArea} className="grid grid-cols-[1fr_auto] gap-2">
            <input name="name" required maxLength={60} aria-label="Nome da área" placeholder="Nova área (ex.: Estudos)" className="field" />
            <button className="btn btn-secondary">Criar área</button>
          </form>
          {current && (
            <form action={deleteList}>
              <input type="hidden" name="id" value={current.id} />
              <button className="text-sm text-danger underline">Excluir a lista “{current.name}” (as tarefas ficam)</button>
            </form>
          )}
        </section>
      </div>
    </>
  );
}
