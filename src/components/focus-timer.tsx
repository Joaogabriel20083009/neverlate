"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveFocus } from "@/app/(app)/actions-routine";

const options = [15, 25, 50];
const format = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

/** Contagem regressiva. Ao encerrar, salva os minutos decorridos (mínimo 1). O estado vive só nesta aba. */
export function FocusTimer() {
  const [minutes, setMinutes] = useState(25);
  const [run, setRun] = useState<{ start: number; end: number } | null>(null);
  const [now, setNow] = useState(0);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const label = useRef<HTMLInputElement>(null);

  function finish(current: { start: number; end: number }) {
    const elapsed = Math.min(minutes, Math.floor((Math.min(Date.now(), current.end) - current.start) / 60000));
    setRun(null);
    if (elapsed < 1) return setMessage("Sessão menor que 1 minuto não é salva.");
    const data = new FormData();
    data.set("minutes", String(elapsed));
    data.set("label", label.current?.value ?? "");
    startTransition(async () => {
      await saveFocus(data);
      setMessage(`Sessão de ${elapsed} min salva.`);
    });
  }

  useEffect(() => {
    if (!run) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [run]);

  const remaining = run ? Math.max(0, run.end - now) : minutes * 60000;
  const finished = run !== null && now >= run.end;
  useEffect(() => {
    if (run && finished) finish(run);
    // finish usa só valores estáveis da sessão em andamento
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  return (
    <section className="card space-y-4 p-5" aria-label="Cronômetro de foco">
      <p className="text-center text-6xl font-semibold tabular-nums tracking-tight" role="timer" aria-live="off">{format(remaining)}</p>
      {!run && (
        <div role="group" aria-label="Duração" className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">
          {options.map((m) => (
            <button key={m} type="button" aria-pressed={minutes === m} onClick={() => setMinutes(m)}
              className={`min-h-11 rounded-xl text-sm font-medium ${minutes === m ? "bg-surface shadow-sm" : "text-muted"}`}>
              {m} min
            </button>
          ))}
        </div>
      )}
      <input ref={label} aria-label="Foco da sessão" maxLength={80} placeholder="No que você vai focar? (opcional)" className="field" />
      {run ? (
        <button type="button" className="btn btn-secondary w-full" onClick={() => finish(run)}>Encerrar e salvar</button>
      ) : (
        <button type="button" className="btn btn-primary w-full" disabled={pending}
          onClick={() => { const t = Date.now(); setNow(t); setMessage(""); setRun({ start: t, end: t + minutes * 60000 }); }}>
          Iniciar
        </button>
      )}
      {message && <p role="status" className="text-center text-sm text-muted">{message}</p>}
    </section>
  );
}
