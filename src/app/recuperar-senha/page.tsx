import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { RequestResetForm } from "@/components/recovery-forms";
import { features } from "@/lib/env";

export const metadata: Metadata = { title: "Recuperar senha" };
export const dynamic = "force-dynamic";

export default function RecoverPage() {
  if (!features.email) notFound();
  return <AuthShell title="Recuperar senha"><RequestResetForm /></AuthShell>;
}
