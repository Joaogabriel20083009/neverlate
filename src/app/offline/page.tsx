import type { Metadata } from "next";
import { LogoMark } from "@/components/logo";

export const metadata: Metadata = { title: "Sem conexão" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <LogoMark className="size-16" />
      <h1 className="text-2xl font-semibold tracking-tight">Você está sem conexão</h1>
      <p className="text-muted">Reconecte-se à internet e recarregue a página.</p>
    </main>
  );
}
