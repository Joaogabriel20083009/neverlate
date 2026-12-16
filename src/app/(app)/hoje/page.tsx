import { and, asc, count, desc, eq, gte, isNull, lt, lte, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { addInboxItem, createTask } from "../actions";
import { PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskRow } from "@/components/task-row";
import { db } from "@/db";
import { calendarEvent, habit, habitLog, inboxItem, task, user as userTable } from "@/db/schema";
import { HabitRow } from "@/components/habit-row";
import { lastDays, streak } from "@/lib/routine";
import { addDays, dayRange, formatTime, todayIn } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE, greeting, longDate } from "@/lib/timezone";

export const metadata: Metadata = { title: "Hoje" };

export default async function TodayPage() {
  const user = await requireUser();
  const tz = user.timezone ?? DEFAULT_TIMEZONE;
  const now = new Date();
  const today = todayIn(tz, now);
  const { start, end } = dayRange(today, tz);

  const [events, tasks, [{ inbox }], habits, logs] = await Promise.all([
    db.select().from(calendarEvent)
      .where(and(eq(calendarEvent.userId, user.id), gte(calendarEvent.startsAt, start), lt(calendarEvent.startsAt, end)))
      .orderBy(asc(calendarEvent.startsAt)),
    db.select().from(task)
      .where(and(eq(task.userId, user.id), isNull(task.completedAt), lte(task.dueDate, today)))
      .orderBy(sql`${task.dueDate} asc`, desc(task.priority)),
    db.select({ inbox: count() }).from(inboxItem).where(eq(inboxItem.userId, user.id)),
    db.select().from(habit).where(eq(habit.userId, user.id)).orderBy(asc(habit.createdAt)),
    db.select().from(habitLog).where(and(eq(habitLog.userId, user.id), gte(habitLog.day, addDays(today, -400)))),
  ]);
  const doneBy = new Map<string, Set<string>>();
  for (const l of logs) doneBy.set(l.habitId, (doneBy.get(l.habitId) ?? new Set()).add(l.day));
  const week = lastDays(today, 7);
  const [prefs] = await db.select({ hidden: userTable.todayHidden }).from(userTable).where(eq(userTable.id, user.id));
  const hidden = new Set((prefs?.hidden ?? "").split(",").filter(Boolean));
  const show = (key: string) => !hidden.has(key);

  return (
    <>
      <PageHeader eyebrow={longDate(now, tz)} title={`${greeting(now, tz)}, ${user.name.split(" ")[0]}`} />
      <div className="space-y-9">
        {show("compromissos") && (
        <section aria-labelledby="ev" className="space-y-2">
          <h2 id="ev" className="px-1 text-sm font-medium tracking-normal text-muted">Compromissos</h2>
          {events.length === 0 ? (
            <p className="card p-5 text-muted">Nada marcado para hoje.</p>
          ) : (
            <ul className="card divide-y divide-line">
              {events.map((e) => (
                <li key={e.id} className="flex gap-4 px-4 py-3">
                  <span className="w-12 shrink-0 text-sm tabular-nums text-muted">{formatTime(e.startsAt, tz)}</span>
                  <span className="min-w-0 truncate">{e.title}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        )}

        {show("tarefas") && (
        <section aria-labelledby="tk" className="space-y-2">
          <h2 id="tk" className="px-1 text-sm font-medium tracking-normal text-muted">Para hoje</h2>
          {tasks.length === 0 ? (
            <p className="card p-5 text-muted">Nenhuma tarefa vence hoje.</p>
          ) : (
            <ul className="card divide-y divide-line">
              {tasks.map((t) => <TaskRow key={t.id} task={t} today={today} />)}
            </ul>
          )}
          <QuickAdd action={createTask} name="title" label="Tarefa para hoje" placeholder="Nova tarefa para hoje">
            <input type="hidden" name="dueDate" value={today} />
          </QuickAdd>
        </section>
        )}

        {habits.length > 0 && show("habitos") && (
          <section aria-labelledby="hb" className="space-y-2">
            <h2 id="hb" className="px-1 text-sm font-medium tracking-normal text-muted">Hábitos</h2>
            <ul className="card divide-y divide-line">
              {habits.map((h) => {
                const done = doneBy.get(h.id) ?? new Set<string>();
                return <HabitRow key={h.id} habit={h} days={week} done={done} streak={streak(done, today)} compact />;
              })}
            </ul>
          </section>
        )}

        {show("inbox") && (
        <section aria-labelledby="ib" className="space-y-2">
          <h2 id="ib" className="px-1 text-sm font-medium tracking-normal text-muted">Inbox</h2>
          <QuickAdd action={addInboxItem} name="text" maxLength={500} label="Anotação rápida" placeholder="Anotação rápida" />
          {inbox > 0 && (
            <Link href="/inbox" className="block text-sm text-accent">
              {inbox} {inbox === 1 ? "item para organizar" : "itens para organizar"}
            </Link>
          )}
        </section>
        )}
      </div>
    </>
  );
}
