import type { Metadata } from "next";
import { headers } from "next/headers";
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
          <h2 className="font-semibold">Sua conta</h2>
          <a href="/api/conta/exportar" className="btn btn-secondary w-full">Baixar meus dados</a>
          <SignOutButton />
          <DeleteAccount hasPassword={accounts.some((a) => a.providerId === "credential")} />
        </section>
      </div>
    </>
  );
}
