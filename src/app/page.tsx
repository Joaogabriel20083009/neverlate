import { CalendarDays, CheckCircle2, Inbox, MoonStar, Sparkles, Timer } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";

const features = [
  { Icon: CalendarDays, title: "Calendário", text: "Compromissos de estudo, trabalho e vida pessoal na mesma agenda. Importe e exporte .ics." },
  { Icon: CheckCircle2, title: "Tarefas e listas", text: "Do que vence hoje ao projeto do semestre, com áreas para separar cada fase da vida." },
  { Icon: Inbox, title: "Inbox", text: "Anote agora, organize depois." },
  { Icon: MoonStar, title: "Hábitos e sono", text: "Sequências, objetivos e horas de sono sem planilha." },
  { Icon: Timer, title: "Foco", text: "Blocos de concentração com histórico." },
  { Icon: Sparkles, title: "NeverLate AI", text: "Escreva ou fale “dentista quinta às 15h”. Você confere antes de salvar." },
];

const sample = [
  { time: "08:00", title: "Aula de Cálculo", done: true },
  { time: "10:30", title: "Entregar relatório de estágio", done: true },
  { time: "14:00", title: "Reunião com o orientador", now: true },
  { time: "16:30", title: "Bloco de foco: TCC", done: false },
  { time: "19:00", title: "Academia", done: false },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between py-3">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/entrar" className="btn btn-secondary min-h-11">Entrar</Link>
        </nav>
      </header>

      <main>
        <section className="grid items-center gap-12 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div>
            <h1 className="text-5xl font-semibold leading-[1.02] tracking-[-0.045em] sm:text-7xl">
              Seu dia inteiro, sem perder nada.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
              Compromissos, tarefas, hábitos e estudos em um só lugar, com uma assistente que entende o que você escreve ou fala.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/cadastro" className="btn btn-primary">Criar conta grátis</Link>
              <span className="text-sm text-muted">Versão experimental, em construção.</span>
            </div>
          </div>

          <div aria-label="Exemplo da tela Hoje" className="card mx-auto w-full max-w-md p-2 lg:ml-auto">
            <div className="rounded-[1.1rem] bg-surface-2/60 px-5 pb-3 pt-5">
              <p className="text-sm font-medium text-muted">Quarta, 16 de dezembro</p>
              <p className="text-2xl font-semibold tracking-[-0.03em]">Bom dia, Marina</p>
            </div>
            <ol className="px-3 py-2">
              {sample.map((s) => (
                <li key={s.time} className="relative flex items-center gap-4 rounded-xl px-2 py-3">
                  <span className="w-11 text-sm tabular-nums text-muted">{s.time}</span>
                  {s.now ? (
                    <span className="now-dot size-2.5 shrink-0 rounded-full bg-now" aria-hidden="true" />
                  ) : (
                    <span className={`size-2.5 shrink-0 rounded-full ${s.done ? "bg-ok" : "bg-line"}`} aria-hidden="true" />
                  )}
                  <span className={`flex-1 ${s.done ? "text-muted line-through decoration-line" : "font-medium"}`}>{s.title}</span>
                  {s.now && <span className="rounded-full bg-now/15 px-2.5 py-0.5 text-xs font-semibold text-now">agora</span>}
                </li>
              ))}
            </ol>
            <p className="px-5 pb-3 pt-1 text-xs text-muted">Exemplo ilustrativo.</p>
          </div>
        </section>

        <section aria-labelledby="recursos" className="py-10">
          <h2 id="recursos" className="max-w-xl text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            Tudo o que organiza a rotina, no mesmo lugar.
          </h2>
          <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="mt-16 flex items-center justify-between border-t border-line pt-6 text-sm text-muted">
        <span>Never miss what matters.</span>
        <Link href="/privacidade" className="underline">Privacidade</Link>
      </footer>
    </div>
  );
}
