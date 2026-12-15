import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { features } from "@/lib/env";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Entrar" };

export default async function SignInPage() {
  if (await getSession()) redirect("/hoje");
  return (
    <AuthShell title="Entrar na sua conta">
      <AuthForm mode="signin" google={features.google} recovery={features.email} />
    </AuthShell>
  );
}
