import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <>
      <PageHeader title="Inbox" />
      <ComingSoon Icon={Inbox} text="Capture ideias rápido e organize quando quiser." />
    </>
  );
}
