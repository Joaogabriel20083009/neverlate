"use client";
import { CalendarDays, CheckCircle2, Flame, Inbox, Settings, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";

const items = [
  { href: "/hoje", label: "Hoje", Icon: Sun },
  { href: "/calendario", label: "Calendário", Icon: CalendarDays },
  { href: "/tarefas", label: "Tarefas", Icon: CheckCircle2 },
  { href: "/inbox", label: "Inbox", Icon: Inbox },
  { href: "/rotina", label: "Rotina", Icon: Flame, also: ["/assistente", "/habitos", "/objetivos", "/sono", "/foco", "/relatorios"] },
  { href: "/ajustes", label: "Ajustes", Icon: Settings },
];

/** Barra inferior no celular, lateral a partir de tablet. */
export function AppNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-bg/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:inset-y-0 md:right-auto md:w-60 md:border-r md:border-t-0 md:bg-surface md:p-4"
    >
      <div className="mb-6 hidden px-2 pt-2 md:block"><Logo href="/hoje" /></div>
      <ul className="grid grid-cols-6 md:flex md:flex-col md:gap-1">
        {items.map(({ href, label, Icon, also }) => {
          const active = pathname === href || (also ?? []).some((p) => pathname.startsWith(p));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium md:min-h-11 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm ${active ? "text-text md:bg-surface-2" : "text-muted hover:text-text"}`}
              >
                <Icon className="size-5" strokeWidth={active ? 2.2 : 1.7} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
