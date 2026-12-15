import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { features } from "@/lib/env";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Criar conta" };

export default async function SignUpPage() {
  if (await getSession()) redirect("/hoje");
  return (
    <AuthShell title="Criar sua conta">
      <AuthForm mode="signup" google={features.google} recovery={features.email} />
      <p className="text-center text-xs text-muted">
        Veja <a href="/privacidade" className="underline">como tratamos seus dados</a>.
      </p>
    </AuthShell>
  );
}
