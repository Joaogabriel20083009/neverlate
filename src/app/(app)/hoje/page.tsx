import { Sun } from "lucide-react";
import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE, greeting, longDate } from "@/lib/timezone";

export const metadata: Metadata = { title: "Hoje" };

export default async function TodayPage() {
  const user = await requireUser();
  const timezone = user.timezone ?? DEFAULT_TIMEZONE;
  const now = new Date();
  return (
    <>
      <PageHeader eyebrow={longDate(now, timezone)} title={`${greeting(now, timezone)}, ${user.name.split(" ")[0]}`} />
      <ComingSoon Icon={Sun} text="Seu painel do dia vai reunir compromissos, tarefas e o que precisa de atenção." />
    </>
  );
}
