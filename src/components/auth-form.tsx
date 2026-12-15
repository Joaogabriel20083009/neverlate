"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";

type Props = { mode: "signin" | "signup"; google: boolean; recovery?: boolean };

export function AuthForm({ mode, google, recovery }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const signup = mode === "signup";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    const result = signup
      ? await authClient.signUp.email({
          name: String(data.get("name")).trim(),
          email,
          password,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        })
      : await authClient.signIn.email({ email, password });

    if (result.error) {
      setError(authErrorMessage(result.error));
      setPending(false);
      return;
    }
    router.replace("/hoje");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {/* method="post" evita a senha na URL caso o envio ocorra antes do JavaScript carregar. */}
      <form method="post" onSubmit={onSubmit} className="space-y-4">
        {signup && (
          <label className="block space-y-1.5 text-sm font-medium">
            Nome
            <input name="name" autoComplete="name" required maxLength={80} className="field" />
          </label>
        )}
        <label className="block space-y-1.5 text-sm font-medium">
          E-mail
          <input name="email" type="email" autoComplete="email" required className="field" />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Senha
          <input
            name="password"
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            required
            minLength={signup ? 10 : undefined}
            maxLength={128}
            className="field"
          />
          {signup && <span className="block font-normal text-muted">Pelo menos 10 caracteres.</span>}
        </label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button className="btn btn-primary w-full" disabled={pending}>
          {pending ? "Aguarde…" : signup ? "Criar conta" : "Entrar"}
        </button>
      </form>

      {google && (
        <button
          type="button"
          className="btn btn-secondary w-full"
          onClick={async () => {
            const result = await authClient.signIn.social({ provider: "google", callbackURL: "/hoje" });
            if (result.error) setError(authErrorMessage(result.error));
          }}
        >
          Continuar com Google
        </button>
      )}

      {recovery && !signup && (
        <p className="text-center text-sm">
          <Link href="/recuperar-senha" className="text-accent">Esqueci minha senha</Link>
        </p>
      )}
      <p className="text-center text-sm text-muted">
        {signup ? "Já tem conta? " : "Ainda não tem conta? "}
        <Link href={signup ? "/entrar" : "/cadastro"} className="font-medium text-accent">
          {signup ? "Entrar" : "Criar conta"}
        </Link>
      </p>
    </div>
  );
}
