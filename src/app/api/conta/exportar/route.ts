import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  area, calendarEvent, shareLink, user as userTable, focusSession, goal, habit, habitLog, inboxItem, sleepLog, task, taskList,
} from "@/db/schema";
import { getSession } from "@/lib/session";

/** Exportação de todos os dados do próprio usuário (nunca inclui senha, sessões ou tokens). */
export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Não autenticado" }, { status: 401 });
  const { id, name, email, timezone, createdAt } = session.user;
  const [prefs] = await db.select({ plan: userTable.plan, todayHidden: userTable.todayHidden }).from(userTable).where(eq(userTable.id, id));

  const [areas, lists, tasks, events, inbox, habits, habitLogs, goals, sleep, focus, links] = await Promise.all([
    db.select().from(area).where(eq(area.userId, id)),
    db.select().from(taskList).where(eq(taskList.userId, id)),
    db.select().from(task).where(eq(task.userId, id)),
    db.select().from(calendarEvent).where(eq(calendarEvent.userId, id)),
    db.select().from(inboxItem).where(eq(inboxItem.userId, id)),
    db.select().from(habit).where(eq(habit.userId, id)),
    db.select().from(habitLog).where(eq(habitLog.userId, id)),
    db.select().from(goal).where(eq(goal.userId, id)),
    db.select().from(sleepLog).where(eq(sleepLog.userId, id)),
    db.select().from(focusSession).where(eq(focusSession.userId, id)),
    db.select({ createdAt: shareLink.createdAt }).from(shareLink).where(eq(shareLink.userId, id)),
  ]);

  return Response.json(
    {
      exportedAt: new Date().toISOString(),
      profile: { name, email, timezone, createdAt, ...prefs },
      areas, lists, tasks, events, inbox, habits, habitLogs, goals, sleep, focus, shareLinks: links,
    },
    { headers: { "Content-Disposition": 'attachment; filename="neverlate-dados.json"', "Cache-Control": "no-store" } },
  );
}
