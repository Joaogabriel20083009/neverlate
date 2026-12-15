"use client";
import { Mic, SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { askAssistant, confirmProposal } from "@/app/(app)/actions-assistant";
import type { Proposal } from "@/lib/assistant";

type Msg = { id: number; from: "user" | "bot"; text: string; proposal?: Proposal; state?: "pending" | "done" | "cancelled" };

type Recognition = {
  lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null; onerror: (() => void) | null; start(): void; stop(): void;
};
type RecognitionCtor = new () => Recognition;

const examples = ["lembrar de ligar para a mãe amanhã", "marcar dentista dia 20 às 15h", "planejar meu dia", "quando estou livre amanhã"];

export function AssistantChat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [pending, startTransition] = useTransition();
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const nextId = useRef(1);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    setCanListen(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [messages]);

  const push = (m: Omit<Msg, "id">) => setMessages((all) => [...all, { ...m, id: nextId.current++ }]);
  const patch = (id: number, state: Msg["state"], extra?: string) =>
    setMessages((all) => all.flatMap((m) => (m.id === id ? [{ ...m, state }, ...(extra ? [{ id: nextId.current++, from: "bot" as const, text: extra }] : [])] : [m])));

  function send(text: string) {
    const value = text.trim();
    if (!value || pending) return;
    setInput("");
    push({ from: "user", text: value });
    startTransition(async () => {
      const reply = await askAssistant(value);
      if (reply.type === "proposal") push({ from: "bot", text: reply.summary, proposal: reply.proposal, state: "pending" });
      else push({ from: "bot", text: reply.text });
    });
  }

  function confirm(m: Msg) {
    startTransition(async () => {
      const result = await confirmProposal(m.proposal);
      patch(m.id, result.ok ? "done" : "cancelled", result.text);
    });
  }

  function listen() {
    if (listening) return recognition.current?.stop();
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "pt-BR";
    r.interimResults = false;
    r.onresult = (e) => setInput(Array.from(e.results, (res) => res[0].transcript).join(" ")); // vai para o campo; só envia se você mandar
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recognition.current = r;
    setListening(true);
    r.start();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="min-h-48 space-y-3" role="log" aria-live="polite" aria-label="Conversa com a NeverLate AI">
        {messages.length === 0 && (
          <div className="card space-y-3 p-5">
            <p className="text-muted">Escreva ou fale um pedido. Eu mostro o que vou fazer e só faço depois que você confirmar.</p>
            <ul className="flex flex-wrap gap-2">
              {examples.map((e) => (
                <li key={e}><button type="button" onClick={() => setInput(e)} className="rounded-full bg-surface-2 px-3 py-2 text-sm">{e}</button></li>
              ))}
            </ul>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.from === "user" ? "flex justify-end" : "flex"}>
            <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 ${m.from === "user" ? "bg-accent text-accent-contrast" : "card"}`}>
              <p>{m.text}</p>
              {m.proposal && m.state === "pending" && (
                <div className="mt-3 flex gap-2">
                  <button type="button" disabled={pending} onClick={() => confirm(m)} className="btn btn-primary !min-h-11 flex-1">Confirmar</button>
                  <button type="button" disabled={pending} onClick={() => patch(m.id, "cancelled", "Tudo bem, não fiz nada.")} className="btn btn-secondary !min-h-11 flex-1">Cancelar</button>
                </div>
              )}
              {m.proposal && m.state === "done" && <p className="mt-2 text-xs text-muted">Confirmado</p>}
              {m.proposal && m.state === "cancelled" && <p className="mt-2 text-xs text-muted">Não executado</p>}
            </div>
          </div>
        ))}
        {pending && <p className="text-sm text-muted">Pensando…</p>}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="sticky bottom-24 flex gap-2 md:bottom-4">
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} aria-label="Mensagem" placeholder="Peça algo à NeverLate AI" className="field flex-1" />
        {canListen && (
          <button type="button" onClick={listen} aria-pressed={listening} aria-label={listening ? "Parar de ouvir" : "Falar"} className={`btn !px-0 w-12 ${listening ? "btn-primary" : "btn-secondary"}`}>
            <Mic className="size-5" aria-hidden="true" />
          </button>
        )}
        <button aria-label="Enviar" disabled={pending} className="btn btn-primary !px-0 w-12"><SendHorizontal className="size-5" aria-hidden="true" /></button>
      </form>
      {canListen && <p className="text-xs text-muted">O reconhecimento de voz é feito pelo navegador; no Chrome o áudio é processado pelos servidores do Google. O texto aparece no campo para você revisar antes de enviar.</p>}
    </div>
  );
}
