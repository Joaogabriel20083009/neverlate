import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Calendário" };

export default function CalendarPage() {
  return (
    <>
      <PageHeader title="Calendário" />
      <ComingSoon Icon={CalendarDays} text="Visões de dia, semana e mês com os seus compromissos." />
    </>
  );
}
