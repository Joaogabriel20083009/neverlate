import { CalendarDays, CheckCircle2, Inbox, MoonStar, Sparkles, Timer } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";

const features = [
  { Icon: CalendarDays, title: "Calendário", text: "Compromissos pessoais, de estudo e de trabalho juntos." },
  { Icon: CheckCircle2, title: "Tarefas e listas", text: "Do que vence hoje ao projeto do semestre." },
  { Icon: Inbox, title: "Inbox", text: "Anote agora, organize depois." },
  { Icon: MoonStar, title: "Hábitos e sono", text: "Rotina acompanhada sem planilhas." },
  { Icon: Timer, title: "Foco", text: "Blocos de concentração com histórico." },
  { Icon: Sparkles, title: "NeverLate AI", text: "Peça em linguagem natural e confirme antes de mudar algo." },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-16 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between py-3">
        <Logo />
        <Link href="/entrar" className="btn btn-secondary">Entrar</Link>
      </header>

      <main>
        <section className="py-16 text-center sm:py-24">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
            Never miss
            <br />
            <span className="text-accent">what matters.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted">
            Um lugar calmo para organizar a vida pessoal, os estudos e o trabalho.
          </p>
          <Link href="/cadastro" className="btn btn-primary mt-8">Criar conta grátis</Link>
          <p className="mt-3 text-sm text-muted">Versão experimental, em construção.</p>
        </section>

        <section aria-labelledby="roadmap">
          <h2 id="roadmap" className="mb-5 text-center text-2xl font-semibold tracking-tight">O que estamos construindo</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ Icon, title, text }) => (
              <li key={title} className="card p-5">
                <Icon className="size-6 text-accent" aria-hidden="true" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
                <p className="mt-3 text-xs font-medium text-muted">Em breve</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="mt-16 text-center text-sm text-muted">
        <Link href="/privacidade" className="underline">Privacidade</Link>
      </footer>
    </div>
  );
}
