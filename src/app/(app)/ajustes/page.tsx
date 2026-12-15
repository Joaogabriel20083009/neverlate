import type { Metadata } from "next";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { createShareLink, revokeShareLink } from "../actions-sharing";
import { db } from "@/db";
import { shareLink } from "@/db/schema";
import { env } from "@/lib/env";
import { PageHeader } from "@/components/page-header";
import { DeleteAccount, ProfileForm, SignOutButton } from "@/components/settings-forms";
import { ThemePicker } from "@/components/theme-picker";
import { auth } from "@/lib/auth";
import { requireUser } from "@/lib/session";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const user = await requireUser();
  const accounts = await auth.api.listUserAccounts({ headers: await headers() });
  const timezone = user.timezone ?? DEFAULT_TIMEZONE;
  const [link] = await db.select({ token: shareLink.token }).from(shareLink).where(eq(shareLink.userId, user.id));
  const timezones = [...new Set([timezone, ...Intl.supportedValuesOf("timeZone")])];

  return (
    <>
      <PageHeader title="Ajustes" />
      <div className="space-y-4">
        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Perfil</h2>
          <p className="text-sm text-muted">{user.email}</p>
          <ProfileForm name={user.name} timezone={timezone} timezones={timezones} />
        </section>
        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Aparência</h2>
          <ThemePicker />
        </section>
        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Compartilhar disponibilidade</h2>
          <p className="text-sm text-muted">Quem tiver o link vê só os horários ocupados dos próximos 14 dias, nunca títulos ou locais.</p>
          {link && (
            <input readOnly aria-label="Link de disponibilidade" value={`${env.BETTER_AUTH_URL}/disponibilidade/${link.token}`}
              className="field text-sm" />
          )}
          <div className="flex gap-2">
            <form action={createShareLink} className="flex-1"><button className="btn btn-secondary w-full">{link ? "Gerar novo link" : "Criar link"}</button></form>
            {link && <form action={revokeShareLink} className="flex-1"><button className="btn btn-secondary w-full text-danger">Desativar</button></form>}
          </div>
        </section>
        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Sua conta</h2>
          <a href="/api/conta/exportar" className="btn btn-secondary w-full">Baixar meus dados</a>
          <SignOutButton />
          <DeleteAccount hasPassword={accounts.some((a) => a.providerId === "credential")} />
        </section>
      </div>
    </>
  );
}
