import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Tarefas" };

export default function TasksPage() {
  return (
    <>
      <PageHeader title="Tarefas" />
      <ComingSoon Icon={CheckCircle2} text="Tarefas, listas e áreas, com prazos e prioridades." />
    </>
  );
}
