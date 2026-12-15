import { describe, expect, it } from "vitest";
import { freeSlots } from "../../src/lib/free-slots";
import { interpret } from "../../src/lib/assistant";

const today = "2026-12-15"; // terça-feira
const proposal = (text: string) => {
  const i = interpret(text, today);
  if (i.type !== "proposal") throw new Error(`esperava proposta, veio ${i.type}`);
  return i.proposal;
};

describe("assistente: tarefas", () => {
  it("amanhã", () => expect(proposal("lembrar de ligar para a mãe amanhã")).toEqual({ kind: "task", title: "Ligar para a mãe", dueDate: "2026-12-16" }));
  it("criar tarefa com dia do mês", () => expect(proposal("criar tarefa comprar presentes dia 24")).toEqual({ kind: "task", title: "Comprar presentes", dueDate: "2026-12-24" }));
  it("dia já passado vai para o mês seguinte", () => expect(proposal("pagar boleto dia 10")).toMatchObject({ kind: "task", title: "Pagar boleto", dueDate: "2027-01-10" }));
  it("dia da semana é sempre a próxima ocorrência", () => {
    expect(proposal("preciso entregar o trabalho na sexta")).toMatchObject({ kind: "task", dueDate: "2026-12-18" });
    expect(proposal("tarefa revisar contrato terça")).toMatchObject({ dueDate: "2026-12-22" }); // hoje é terça
  });
  it("data dd/mm, passada vira o ano seguinte", () => expect(proposal("tarefa renovar seguro 05/01")).toMatchObject({ dueDate: "2027-01-05" }));
});

describe("assistente: compromissos", () => {
  it("com data, hora e duração", () =>
    expect(proposal("marcar dentista dia 20 às 15h por 1 hora")).toEqual({ kind: "event", title: "Dentista", start: "2026-12-20T15:00", end: "2026-12-20T16:00" }));
  it("hora com minutos e período do dia", () => {
    expect(proposal("agendar reunião amanhã às 9:30")).toMatchObject({ kind: "event", start: "2026-12-16T09:30", end: "2026-12-16T10:30" });
    expect(proposal("marcar jantar hoje às 8 da noite")).toMatchObject({ start: "2026-12-15T20:00" });
  });
  it("duração em minutos e meio-dia", () => expect(proposal("marcar almoço com João amanhã ao meio-dia por 90 minutos")).toMatchObject({ start: "2026-12-16T12:00", end: "2026-12-16T13:30" }));
  it("sem horário usa 9h e avisa", () => {
    const i = interpret("marcar prova de matemática sexta", today);
    expect(i).toMatchObject({ type: "proposal", proposal: { kind: "event", start: "2026-12-18T09:00" } });
    expect(i.type === "proposal" && i.summary).toContain("usei 9h");
  });
  it("hora sem verbo vira compromisso", () => expect(proposal("consulta com a cardiologista amanhã 14h30")).toMatchObject({ kind: "event", start: "2026-12-16T14:30" }));
  it("verbo de tarefa com hora continua tarefa", () => expect(proposal("lembrar de ligar para o banco às 15h")).toMatchObject({ kind: "task", title: "Ligar para o banco" }));
});

describe("assistente: outras intenções", () => {
  it("anotação", () => expect(proposal("anotar: ideia de presente para a Ana")).toEqual({ kind: "inbox", text: "ideia de presente para a Ana" }));
  it("hábito", () => expect(proposal("criar hábito de beber água")).toEqual({ kind: "habit", name: "Beber água" }));
  it("foco", () => {
    expect(proposal("registrar 30 min de foco")).toEqual({ kind: "focus", minutes: 30 });
    expect(proposal("estudei 2 horas, registrar foco")).toEqual({ kind: "focus", minutes: 120 });
  });
  it("planejar e horários livres", () => {
    expect(interpret("planejar meu dia", today)).toEqual({ type: "plan", date: today });
    expect(interpret("quando estou livre amanhã?", today)).toEqual({ type: "free", date: "2026-12-16" });
  });
  it("frase solta vai para a inbox (com confirmação)", () => expect(proposal("pão e leite")).toEqual({ kind: "inbox", text: "pão e leite" }));
  it("vazio e ajuda", () => {
    expect(interpret("   ", today)).toEqual({ type: "help" });
    expect(interpret("ajuda", today)).toEqual({ type: "help" });
  });
  it("hora inválida não vira compromisso com 25h", () => expect(proposal("marcar café às 25h")).not.toMatchObject({ start: expect.stringContaining("T25") }));
});

describe("horários livres", () => {
  const t = (s: string) => new Date(`2026-12-15T${s}:00Z`);
  it("acha lacunas e ignora as menores que o mínimo", () => {
    const slots = freeSlots(
      [{ start: t("10:00"), end: t("11:00") }, { start: t("11:10"), end: t("12:00") }, { start: t("14:00"), end: t("15:00") }],
      t("08:00"), t("18:00"), 30,
    );
    expect(slots.map((s) => [s.start.toISOString().slice(11, 16), s.end.toISOString().slice(11, 16)])).toEqual([["08:00", "10:00"], ["12:00", "14:00"], ["15:00", "18:00"]]);
  });
  it("dia vazio é uma lacuna só", () => expect(freeSlots([], t("08:00"), t("22:00"))).toHaveLength(1));
});
