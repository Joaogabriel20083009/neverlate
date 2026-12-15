"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";

export function RequestResetForm() {
  const [message, setMessage] = useState("");
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/redefinir-senha" });
    setMessage(error ? authErrorMessage(error) : "Se houver uma conta com este e-mail, você receberá um link em instantes.");
  }
  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        E-mail
        <input name="email" type="email" autoComplete="email" required className="field" />
      </label>
      {message && <p role="status" className="text-sm text-muted">{message}</p>}
      <button className="btn btn-primary w-full">Enviar link</button>
    </form>
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(new FormData(event.currentTarget).get("password"));
    const { error } = await authClient.resetPassword({ newPassword, token });
    if (error) return setMessage(authErrorMessage(error));
    setDone(true);
  }
  if (done) return <p>Senha alterada. <Link href="/entrar" className="text-accent">Entrar</Link></p>;
  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Nova senha
        <input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={128} className="field" />
      </label>
      {message && <p role="alert" className="text-sm text-danger">{message}</p>}
      <button className="btn btn-primary w-full">Salvar senha</button>
    </form>
  );
}
