import { and, asc, eq, gte, lt } from "drizzle-orm";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { createEvent, deleteEvent } from "../actions";
import { importIcs } from "../actions-sharing";
import { PageHeader } from "@/components/page-header";
import { db } from "@/db";
import { calendarEvent } from "@/db/schema";
import { addDays, dateKey, dayRange, formatDay, formatTime, isDateString, monthGrid, monthTitle, shiftMonth, todayIn } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export const metadata: Metadata = { title: "Calendário" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ d?: string; importados?: string; ignorados?: string; importErro?: string }> }) {
  const user = await requireUser();
  const tz = user.timezone ?? DEFAULT_TIMEZONE;
  const today = todayIn(tz);
  const { d, importados, ignorados, importErro } = await searchParams;
  const selected = isDateString(d) ? d : today;

  const grid = monthGrid(selected);
  const events = await db.select().from(calendarEvent).where(and(
    eq(calendarEvent.userId, user.id),
    gte(calendarEvent.startsAt, dayRange(grid[0].date, tz).start),
    lt(calendarEvent.startsAt, dayRange(addDays(grid[grid.length - 1].date, 0), tz).end),
  )).orderBy(asc(calendarEvent.startsAt));

  const byDay = new Map<string, typeof events>();
  for (const e of events) byDay.set(dateKey(e.startsAt, tz), [...(byDay.get(dateKey(e.startsAt, tz)) ?? []), e]);
  const dayEvents = byDay.get(selected) ?? [];
  const nav = "grid size-11 place-items-center rounded-full bg-surface-2";

  return (
    <>
      <PageHeader title="Calendário" />
      <div className="space-y-5">
        <section className="card p-3">
          <div className="mb-2 flex items-center justify-between">
            <Link href={`/calendario?d=${shiftMonth(selected, -1)}`} aria-label="Mês anterior" className={nav}><ChevronLeft className="size-5" /></Link>
            <h2 className="font-semibold first-letter:uppercase">{monthTitle(selected)}</h2>
            <Link href={`/calendario?d=${shiftMonth(selected, 1)}`} aria-label="Próximo mês" className={nav}><ChevronRight className="size-5" /></Link>
          </div>
          <div className="grid grid-cols-7 text-center text-xs text-muted" aria-hidden="true">
            {["D", "S", "T", "Q", "Q", "S", "S"].map((l, i) => <span key={i} className="py-1">{l}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {grid.map(({ date, inMonth }) => {
              const isSel = date === selected;
              const count = byDay.get(date)?.length ?? 0;
              return (
                <Link
                  key={date}
                  href={`/calendario?d=${date}`}
                  aria-label={`${formatDay(date)}${count ? `, ${count} compromisso${count > 1 ? "s" : ""}` : ""}`}
                  aria-current={date === today ? "date" : undefined}
                  className={`mx-auto flex size-11 flex-col items-center justify-center rounded-full text-sm ${isSel ? "bg-ink text-ink-contrast" : date === today ? "font-bold text-accent" : inMonth ? "" : "text-muted/50"}`}
                >
                  {Number(date.slice(8))}
                  <span className={`mt-0.5 size-1 rounded-full ${count ? (isSel ? "bg-ink-contrast" : "bg-accent") : "bg-transparent"}`} />
                </Link>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-semibold first-letter:uppercase">{formatDay(selected)}</h2>
          {dayEvents.length === 0 ? (
            <p className="card p-5 text-center text-muted">Nenhum compromisso neste dia.</p>
          ) : (
            <ul className="card divide-y divide-line">
              {dayEvents.map((e) => (
                <li key={e.id} className="flex items-center gap-1 pl-4 pr-2">
                  <div className="min-w-0 flex-1 py-3">
                    <p className="truncate font-medium">{e.title}</p>
                    <p className="text-sm text-muted">
                      {formatTime(e.startsAt, tz)}–{formatTime(e.endsAt, tz)}{e.location && ` · ${e.location}`}
                    </p>
                  </div>
                  <form action={deleteEvent}>
                    <input type="hidden" name="id" value={e.id} />
                    <button aria-label={`Excluir: ${e.title}`} className="grid size-11 place-items-center text-muted"><Trash2 className="size-4" aria-hidden="true" /></button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form action={createEvent} className="card space-y-3 p-5">
          <h2 className="font-semibold">Novo compromisso</h2>
          <input name="title" required maxLength={200} aria-label="Título" placeholder="Título" className="field" />
          <label className="block space-y-1.5 text-sm font-medium">Início
            <input name="start" type="datetime-local" required defaultValue={`${selected}T09:00`} className="field" />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">Fim (opcional, padrão 1 hora)
            <input name="end" type="datetime-local" className="field" />
          </label>
          <input name="location" maxLength={200} aria-label="Local" placeholder="Local (opcional)" className="field" />
          <button className="btn btn-primary w-full">Adicionar</button>
        </form>

        <section className="card space-y-3 p-5" aria-labelledby="ics">
          <h2 id="ics" className="font-semibold">Importar e exportar</h2>
          {importErro && <p role="alert" className="text-sm text-danger">Arquivo inválido ou maior que 1 MB.</p>}
          {importados !== undefined && (
            <p role="status" className="text-sm">
              {Number(importados)} {Number(importados) === 1 ? "compromisso importado" : "compromissos importados"}
              {Number(ignorados) > 0 && `, ${Number(ignorados)} ignorados (repetidos, recorrentes ou sem data válida)`}.
            </p>
          )}
          <form action={importIcs} className="space-y-2">
            <input type="file" name="file" accept=".ics,text/calendar" required aria-label="Arquivo .ics" className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-surface-2 file:px-4 file:py-2 file:text-sm file:font-medium file:text-text" />
            <button className="btn btn-secondary w-full">Importar .ics</button>
          </form>
          <a href="/api/calendario/exportar" className="btn btn-secondary w-full">Exportar tudo (.ics)</a>
          <p className="text-xs text-muted">Funciona com Apple Calendar, Google Agenda e Outlook. Eventos recorrentes ainda não são importados.</p>
        </section>
      </div>
    </>
  );
}
