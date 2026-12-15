import { describe, expect, it } from "vitest";
import { addDays, dayRange, isDateString, monthGrid, shiftMonth, todayIn, zonedToUtc } from "../../src/lib/dates";
import { eventInput, taskInput } from "../../src/lib/validation";

describe("fusos e dias", () => {
  it("converte horário local para UTC", () => {
    expect(zonedToUtc("2026-12-15T09:30", "America/Sao_Paulo").toISOString()).toBe("2026-12-15T12:30:00.000Z");
    expect(zonedToUtc("2026-12-15T09:30", "Asia/Tokyo").toISOString()).toBe("2026-12-15T00:30:00.000Z");
  });

  it("respeita horário de verão", () => {
    expect(zonedToUtc("2026-07-01T12:00", "America/New_York").toISOString()).toBe("2026-07-01T16:00:00.000Z");
    expect(zonedToUtc("2026-01-01T12:00", "America/New_York").toISOString()).toBe("2026-01-01T17:00:00.000Z");
  });

  it("calcula o dia civil no fuso do usuário", () => {
    const instant = new Date("2026-12-15T01:30:00Z");
    expect(todayIn("America/Sao_Paulo", instant)).toBe("2026-12-14");
    expect(todayIn("Asia/Tokyo", instant)).toBe("2026-12-15");
  });

  it("dayRange cobre 24 horas locais", () => {
    const { start, end } = dayRange("2026-12-14", "America/Sao_Paulo");
    expect(start.toISOString()).toBe("2026-12-14T03:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-15T03:00:00.000Z");
  });

  it("valida e soma datas", () => {
    expect(isDateString("2026-02-30")).toBe(false);
    expect(isDateString("2026-12-31")).toBe(true);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftMonth("2026-01-31", 1)).toBe("2026-02-01");
  });

  it("monta grade de semanas completas", () => {
    const grid = monthGrid("2026-12-15");
    expect(grid.length % 7).toBe(0);
    expect(new Date(`${grid[0].date}T00:00:00Z`).getUTCDay()).toBe(0);
    expect(grid.filter((d) => d.inMonth)).toHaveLength(31);
  });
});

describe("validação de entradas", () => {
  it("aceita tarefa mínima e recusa título vazio ou prioridade inválida", () => {
    expect(taskInput.parse({ title: " Pagar conta ", listId: "", dueDate: "" })).toMatchObject({ title: "Pagar conta", priority: 0 });
    expect(taskInput.safeParse({ title: "  " }).success).toBe(false);
    expect(taskInput.safeParse({ title: "x", priority: "9" }).success).toBe(false);
    expect(taskInput.safeParse({ title: "x", dueDate: "2026-13-01" }).success).toBe(false);
  });

  it("evento exige início no formato local", () => {
    expect(eventInput.safeParse({ title: "x", start: "2026-12-15T09:00" }).success).toBe(true);
    expect(eventInput.safeParse({ title: "x", start: "amanhã" }).success).toBe(false);
  });
});
