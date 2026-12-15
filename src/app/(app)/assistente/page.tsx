import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { AssistantChat } from "@/components/assistant-chat";

export const metadata: Metadata = { title: "NeverLate AI" };

export default function AssistantPage() {
  return (
    <>
      <PageHeader title="NeverLate AI" eyebrow="Assistente" />
      <AssistantChat />
    </>
  );
}
