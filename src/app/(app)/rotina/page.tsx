import { and, eq } from "drizzle-orm";
import { Flame, Moon, Sparkles, Target, Timer, TrendingUp, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { db } from "@/db";
import { habit, habitLog } from "@/db/schema";
import { todayIn } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export const metadata: Metadata = { title: "Rotina" };

export default async function RoutinePage() {
  const user = await requireUser();
  const today = todayIn(user.timezone ?? DEFAULT_TIMEZONE);
  const [habits, doneToday] = await Promise.all([
    db.select({ id: habit.id }).from(habit).where(eq(habit.userId, user.id)),
    db.select({ id: habitLog.id }).from(habitLog).where(and(eq(habitLog.userId, user.id), eq(habitLog.day, today))),
  ]);
  const items: { href: string; title: string; text: string; Icon: LucideIcon }[] = [
    { href: "/assistente", title: "NeverLate AI", Icon: Sparkles, text: "Peça em linguagem natural, por texto ou voz" },
    { href: "/habitos", title: "Hábitos", Icon: Flame, text: habits.length ? `${doneToday.length} de ${habits.length} ${doneToday.length === 1 ? "feito" : "feitos"} hoje` : "Crie seu primeiro hábito" },
    { href: "/objetivos", title: "Objetivos", Icon: Target, text: "Metas maiores, com progresso" },
    { href: "/sono", title: "Sono", Icon: Moon, text: "Registre e acompanhe suas noites" },
    { href: "/foco", title: "Foco", Icon: Timer, text: "Cronômetro e histórico de sessões" },
    { href: "/relatorios", title: "Relatórios", Icon: TrendingUp, text: "Resumo dos últimos 7 dias" },
  ];
  return (
    <>
      <PageHeader title="Rotina" />
      <ul className="space-y-3">
        {items.map(({ href, title, text, Icon }) => (
          <li key={href}>
            <Link href={href} className="card flex items-center gap-4 p-4">
              <Icon className="size-6 shrink-0 text-accent" aria-hidden="true" />
              <span><span className="block font-semibold">{title}</span><span className="block text-sm text-muted">{text}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
