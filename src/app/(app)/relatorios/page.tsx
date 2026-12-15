import { and, eq, gte, isNotNull, lt } from "drizzle-orm";
import type { Metadata } from "next";
import { MiniBars } from "@/components/mini-bars";
import { PageHeader } from "@/components/page-header";
import { db } from "@/db";
import { focusSession, habit, habitLog, sleepLog, task } from "@/db/schema";
import { dateKey, dayRange, formatDay, todayIn } from "@/lib/dates";
import { average, formatDuration, lastDays } from "@/lib/routine";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export const metadata: Metadata = { title: "Relatórios" };

export default async function ReportsPage() {
  const user = await requireUser();
  const tz = user.timezone ?? DEFAULT_TIMEZONE;
  const today = todayIn(tz);
  const days = lastDays(today, 7);
  const from = days[0];
  const range = { start: dayRange(from, tz).start, end: dayRange(today, tz).end };

  const [done, habits, logs, sleeps, focus] = await Promise.all([
    db.select({ at: task.completedAt }).from(task)
      .where(and(eq(task.userId, user.id), isNotNull(task.completedAt), gte(task.completedAt, range.start), lt(task.completedAt, range.end))),
    db.select({ id: habit.id }).from(habit).where(eq(habit.userId, user.id)),
    db.select({ day: habitLog.day }).from(habitLog).where(and(eq(habitLog.userId, user.id), gte(habitLog.day, from))),
    db.select({ day: sleepLog.day, minutes: sleepLog.minutes }).from(sleepLog).where(and(eq(sleepLog.userId, user.id), gte(sleepLog.day, from))),
    db.select({ day: focusSession.day, minutes: focusSession.minutes }).from(focusSession).where(and(eq(focusSession.userId, user.id), gte(focusSession.day, from))),
  ]);

  const tasksBy = (d: string) => done.filter((t) => t.at && dateKey(t.at, tz) === d).length;
  const habitsBy = (d: string) => logs.filter((l) => l.day === d).length;
  const focusBy = (d: string) => focus.filter((f) => f.day === d).reduce((a, f) => a + f.minutes, 0);
  const label = (d: string) => formatDay(d, "short").split(",")[0];

  const habitTotal = logs.length;
  const habitPossible = habits.length * 7;
  const focusTotal = focus.reduce((a, f) => a + f.minutes, 0);

  return (
    <>
      <PageHeader title="Relatórios" eyebrow="Últimos 7 dias" />
      <dl className="mb-6 grid grid-cols-2 gap-3">
        {[
          ["Tarefas concluídas", String(done.length)],
          ["Hábitos cumpridos", habitPossible ? `${Math.round((habitTotal / habitPossible) * 100)}%` : "—"],
          ["Sono médio", sleeps.length ? formatDuration(average(sleeps.map((s) => s.minutes))) : "—"],
          ["Tempo de foco", `${focusTotal} min`],
        ].map(([name, value]) => (
          <div key={name} className="card p-4">
            <dt className="text-sm text-muted">{name}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="space-y-6">
        <section className="space-y-2"><h2 className="font-semibold">Tarefas por dia</h2>
          <div className="card p-4"><MiniBars max={Math.max(1, ...days.map(tasksBy))} rows={days.map((d) => ({ label: label(d), value: tasksBy(d), text: String(tasksBy(d)) }))} /></div></section>
        {habits.length > 0 && (
          <section className="space-y-2"><h2 className="font-semibold">Hábitos por dia</h2>
            <div className="card p-4"><MiniBars max={habits.length} rows={days.map((d) => ({ label: label(d), value: habitsBy(d), text: `${habitsBy(d)}/${habits.length}` }))} /></div></section>
        )}
        <section className="space-y-2"><h2 className="font-semibold">Foco por dia</h2>
          <div className="card p-4"><MiniBars max={Math.max(1, ...days.map(focusBy))} rows={days.map((d) => ({ label: label(d), value: focusBy(d), text: `${focusBy(d)} min` }))} /></div></section>
      </div>
    </>
  );
}
