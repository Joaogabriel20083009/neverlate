import type { Metadata } from "next";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Privacidade" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-10">
      <Logo />
      <h1 className="text-3xl font-semibold tracking-tight">Seus dados</h1>
      <p>A NeverLate está em versão experimental. Este é um resumo simples, ainda não uma política jurídica completa.</p>
      <ul className="list-disc space-y-2 pl-5 text-muted">
        <li>Guardamos nome, e-mail, fuso horário e dados de sessão (como IP e navegador).</li>
        <li>Se você usar senha, guardamos apenas o hash dela, nunca o texto.</li>
        <li>Usamos cookies só para manter você conectado. Não há rastreamento de publicidade.</li>
        <li>Em Ajustes você pode baixar seus dados de perfil ou excluir a conta.</li>
      </ul>
    </main>
  );
}
