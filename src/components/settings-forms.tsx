"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";

type ProfileProps = { name: string; timezone: string; timezones: string[] };

export function ProfileForm({ name, timezone, timezones }: ProfileProps) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const { error } = await authClient.updateUser({
      name: String(data.get("name")).trim(),
      timezone: String(data.get("timezone")),
    });
    setStatus(error ? authErrorMessage(error) : "Alterações salvas.");
    if (!error) router.refresh();
  }
  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Nome
        <input name="name" defaultValue={name} required maxLength={80} className="field" />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Fuso horário
        <select name="timezone" defaultValue={timezone} className="field">
          {timezones.map((tz) => <option key={tz}>{tz}</option>)}
        </select>
      </label>
      <button className="btn btn-primary">Salvar</button>
      {status && <p role="status" className="text-sm text-muted">{status}</p>}
    </form>
  );
}

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn btn-secondary w-full"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/entrar");
        router.refresh();
      }}
    >
      Sair
    </button>
  );
}

export function DeleteAccount({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    const result = await authClient.deleteUser(hasPassword ? { password } : {});
    if (result.error) return setError(authErrorMessage(result.error));
    router.replace("/");
    router.refresh();
  }
  if (!open) {
    return (
      <button type="button" className="btn w-full text-danger" onClick={() => setOpen(true)}>
        Excluir minha conta
      </button>
    );
  }
  return (
    <form method="post" onSubmit={onSubmit} className="space-y-3">
      <p className="text-sm">A exclusão é definitiva e apaga todos os seus dados.</p>
      {hasPassword && (
        <label className="block space-y-1.5 text-sm font-medium">
          Confirme sua senha
          <input name="password" type="password" autoComplete="current-password" required className="field" />
        </label>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn btn-secondary flex-1" onClick={() => setOpen(false)}>Cancelar</button>
        <button className="btn flex-1 border border-danger text-danger">Excluir definitivamente</button>
      </div>
    </form>
  );
}
