import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { calendarEvent } from "@/db/schema";
import { buildIcs } from "@/lib/ics";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Não autenticado" }, { status: 401 });
  const rows = await db.select().from(calendarEvent).where(eq(calendarEvent.userId, session.user.id)).orderBy(asc(calendarEvent.startsAt));
  const ics = buildIcs(rows.map((e) => ({
    uid: e.uid ?? `${e.id}@neverlate`, title: e.title, location: e.location, startsAt: e.startsAt, endsAt: e.endsAt,
  })));
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="neverlate.ics"',
      "Cache-Control": "no-store",
    },
  });
}
