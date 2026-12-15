import { describe, expect, it } from "vitest";
import { average, formatDuration, lastDays, sleepMinutes, streak } from "../../src/lib/routine";

describe("sequência de hábito", () => {
  const today = "2026-12-15";
  it("conta dias seguidos até hoje", () => {
    expect(streak(new Set(["2026-12-15", "2026-12-14", "2026-12-13"]), today)).toBe(3);
  });
  it("mantém a sequência de ontem se hoje ainda não foi feito", () => {
    expect(streak(new Set(["2026-12-14", "2026-12-13"]), today)).toBe(2);
  });
  it("zera quando passou um dia em branco", () => {
    expect(streak(new Set(["2026-12-13"]), today)).toBe(0);
    expect(streak(new Set(), today)).toBe(0);
  });
  it("atravessa virada de mês e de ano", () => {
    expect(streak(new Set(["2027-01-01", "2026-12-31", "2026-12-30"]), "2027-01-01")).toBe(3);
  });
});

describe("sono", () => {
  it("atravessa a meia-noite", () => expect(sleepMinutes("23:00", "07:00")).toBe(480));
  it("no mesmo dia", () => expect(sleepMinutes("01:30", "08:00")).toBe(390));
  it("mesmo horário dá zero", () => expect(sleepMinutes("07:00", "07:00")).toBe(0));
});

describe("auxiliares", () => {
  it("lastDays termina hoje", () => expect(lastDays("2026-12-15", 3)).toEqual(["2026-12-13", "2026-12-14", "2026-12-15"]));
  it("formata duração", () => {
    expect(formatDuration(480)).toBe("8h00");
    expect(formatDuration(65)).toBe("1h05");
  });
  it("média arredondada e vazia", () => {
    expect(average([420, 480])).toBe(450);
    expect(average([])).toBe(0);
  });
});
