import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { NewPasswordForm } from "@/components/recovery-forms";

export const metadata: Metadata = { title: "Nova senha" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Criar nova senha">
      {token ? <NewPasswordForm token={token} /> : <p className="text-muted">Link inválido ou expirado.</p>}
    </AuthShell>
  );
}
