import { and, asc, eq, gte } from "drizzle-orm";
import type { Metadata } from "next";
import { createHabit } from "../actions-routine";
import { HabitRow } from "@/components/habit-row";
import { PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { db } from "@/db";
import { habit, habitLog } from "@/db/schema";
import { addDays, todayIn } from "@/lib/dates";
import { lastDays, streak } from "@/lib/routine";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export const metadata: Metadata = { title: "Hábitos" };

export default async function HabitsPage() {
  const user = await requireUser();
  const today = todayIn(user.timezone ?? DEFAULT_TIMEZONE);
  const [habits, logs] = await Promise.all([
    db.select().from(habit).where(eq(habit.userId, user.id)).orderBy(asc(habit.createdAt)),
    db.select().from(habitLog).where(and(eq(habitLog.userId, user.id), gte(habitLog.day, addDays(today, -400)))),
  ]);
  const doneBy = new Map<string, Set<string>>();
  for (const l of logs) doneBy.set(l.habitId, (doneBy.get(l.habitId) ?? new Set()).add(l.day));
  const days = lastDays(today, 7);

  return (
    <>
      <PageHeader title="Hábitos" />
      <div className="space-y-5">
        <QuickAdd action={createHabit} name="name" maxLength={80} label="Novo hábito" placeholder="Ex.: Beber água, Ler 20 min" />
        {habits.length === 0 ? (
          <p className="card p-6 text-center text-muted">Crie um hábito e marque os dias em que o cumpriu.</p>
        ) : (
          <ul className="card divide-y divide-line">
            {habits.map((h) => {
              const done = doneBy.get(h.id) ?? new Set<string>();
              return <HabitRow key={h.id} habit={h} days={days} done={done} streak={streak(done, today)} />;
            })}
          </ul>
        )}
      </div>
    </>
  );
}
