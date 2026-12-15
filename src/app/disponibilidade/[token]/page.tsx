import { and, eq, gt, lt } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Logo } from "@/components/logo";
import { db } from "@/db";
import { calendarEvent, shareLink, user } from "@/db/schema";
import { busyByDay } from "@/lib/availability";
import { addDays, dayRange, formatDay, formatTime, todayIn } from "@/lib/dates";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Disponibilidade",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const DAYS = 14;

/** Página pública: mostra apenas "ocupado" e horários. Nunca título, local nem qualquer outro dado. */
export default async function AvailabilityPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (token.length < 20 || token.length > 64) notFound();
  const [owner] = await db.select({ id: user.id, name: user.name, timezone: user.timezone })
    .from(shareLink).innerJoin(user, eq(user.id, shareLink.userId)).where(eq(shareLink.token, token));
  if (!owner) notFound();

  const tz = owner.timezone ?? DEFAULT_TIMEZONE;
  const today = todayIn(tz);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(today, i));
  const rows = await db.select({ start: calendarEvent.startsAt, end: calendarEvent.endsAt }).from(calendarEvent)
    .where(and(eq(calendarEvent.userId, owner.id), lt(calendarEvent.startsAt, dayRange(days[DAYS - 1], tz).end), gt(calendarEvent.endsAt, dayRange(today, tz).start)));
  const schedule = busyByDay(rows, days, tz);

  return (
    <main className="mx-auto max-w-xl space-y-5 px-5 py-10">
      <Logo />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Disponibilidade de {owner.name.split(" ")[0]}</h1>
        <p className="text-sm text-muted">Próximos {DAYS} dias · horários no fuso {tz}</p>
      </div>
      <ul className="card divide-y divide-line">
        {schedule.map(({ day, busy }) => (
          <li key={day} className="space-y-1 px-4 py-3">
            <p className="font-medium first-letter:uppercase">{formatDay(day)}</p>
            {busy.length === 0 ? (
              <p className="text-sm text-muted">Livre o dia todo</p>
            ) : (
              <ul className="text-sm text-muted">
                {busy.map((b) => (
                  <li key={b.start.toISOString()}>Ocupado {formatTime(b.start, tz)}–{formatTime(b.end, tz)}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
