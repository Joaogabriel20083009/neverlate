import { describe, expect, it } from "vitest";
import { busyByDay, mergeIntervals } from "../../src/lib/availability";
import { buildIcs, fold, parseIcs } from "../../src/lib/ics";

const tz = "America/Sao_Paulo";
const wrap = (body: string) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${body}\r\nEND:VCALENDAR\r\n`;

describe("ICS: gerar e ler", () => {
  it("ida e volta preserva título com vírgula, ponto e vírgula, acento e local", () => {
    const e = { uid: "a@x", title: "Reunião; com, vírgulas \\ e barra", location: "Sala 2, bloco B", startsAt: new Date("2026-12-15T12:00:00Z"), endsAt: new Date("2026-12-15T13:30:00Z") };
    const { events, skipped } = parseIcs(buildIcs([e]), tz);
    expect(skipped).toBe(0);
    expect(events[0]).toEqual(e);
  });

  it("dobra linhas longas em 75 bytes sem quebrar caracteres", () => {
    const long = fold(`SUMMARY:${"ação ".repeat(30)}`);
    for (const line of long.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    expect(parseIcs(wrap(`BEGIN:VEVENT\r\nUID:1\r\n${long}\r\nDTSTART:20261215T120000Z\r\nEND:VEVENT`), tz).events[0].title).toBe("ação ".repeat(30).trim());
  });

  it("entende UTC, TZID, hora flutuante e dia inteiro", () => {
    const ics = wrap([
      "BEGIN:VEVENT\r\nUID:u\r\nDTSTART:20261215T120000Z\r\nDTEND:20261215T130000Z\r\nSUMMARY:Utc\r\nEND:VEVENT",
      "BEGIN:VEVENT\r\nUID:t\r\nDTSTART;TZID=Asia/Tokyo:20261215T090000\r\nSUMMARY:Tokyo\r\nEND:VEVENT",
      "BEGIN:VEVENT\r\nUID:f\r\nDTSTART:20261215T090000\r\nSUMMARY:Flutuante\r\nEND:VEVENT",
      "BEGIN:VEVENT\r\nUID:d\r\nDTSTART;VALUE=DATE:20261215\r\nDTEND;VALUE=DATE:20261216\r\nSUMMARY:Dia inteiro\r\nEND:VEVENT",
    ].join("\r\n"));
    const [utc, tokyo, floating, allDay] = parseIcs(ics, tz).events;
    expect(utc.startsAt.toISOString()).toBe("2026-12-15T12:00:00.000Z");
    expect(tokyo.startsAt.toISOString()).toBe("2026-12-15T00:00:00.000Z");
    expect(tokyo.endsAt.getTime() - tokyo.startsAt.getTime()).toBe(3600_000); // sem DTEND: 1 hora
    expect(floating.startsAt.toISOString()).toBe("2026-12-15T12:00:00.000Z"); // 09:00 em São Paulo (UTC-3)
    expect(allDay.startsAt.toISOString()).toBe("2026-12-15T03:00:00.000Z");
    expect(allDay.endsAt.toISOString()).toBe("2026-12-16T03:00:00.000Z");
  });

  it("ignora recorrentes, cancelados e datas inválidas, e conta", () => {
    const ics = wrap([
      "BEGIN:VEVENT\r\nUID:r\r\nDTSTART:20261215T120000Z\r\nRRULE:FREQ=WEEKLY\r\nSUMMARY:Semanal\r\nEND:VEVENT",
      "BEGIN:VEVENT\r\nUID:c\r\nDTSTART:20261215T120000Z\r\nSTATUS:CANCELLED\r\nEND:VEVENT",
      "BEGIN:VEVENT\r\nUID:i\r\nDTSTART:20261340T120000Z\r\nEND:VEVENT",
      "BEGIN:VEVENT\r\nUID:ok\r\nDTSTART:20261215T120000Z\r\nEND:VEVENT",
    ].join("\r\n"));
    const { events, skipped } = parseIcs(ics, tz);
    expect(skipped).toBe(3);
    expect(events).toHaveLength(1);
    expect(events[0].title).toBe("(Sem título)");
  });

  it("sem UID gera um identificador estável (reimportar não duplica)", () => {
    const ics = wrap("BEGIN:VEVENT\r\nDTSTART:20261215T120000Z\r\nSUMMARY:X\r\nEND:VEVENT");
    expect(parseIcs(ics, tz).events[0].uid).toBe(parseIcs(ics, tz).events[0].uid);
  });

  it("lixo não quebra", () => {
    expect(parseIcs("não é um calendário", tz)).toEqual({ events: [], skipped: 0 });
  });
});

describe("disponibilidade", () => {
  const at = (s: string) => new Date(s);
  it("une sobreposições e encostados", () => {
    const merged = mergeIntervals([
      { start: at("2026-12-15T10:00:00Z"), end: at("2026-12-15T11:00:00Z") },
      { start: at("2026-12-15T10:30:00Z"), end: at("2026-12-15T12:00:00Z") },
      { start: at("2026-12-15T12:00:00Z"), end: at("2026-12-15T12:30:00Z") },
      { start: at("2026-12-15T15:00:00Z"), end: at("2026-12-15T16:00:00Z") },
    ]);
    expect(merged).toHaveLength(2);
    expect(merged[0].end.toISOString()).toBe("2026-12-15T12:30:00.000Z");
  });

  it("recorta evento que atravessa a meia-noite do fuso do dono", () => {
    // 23:00 do dia 15 às 01:00 do dia 16, em São Paulo (UTC-3)
    const result = busyByDay([{ start: at("2026-12-16T02:00:00Z"), end: at("2026-12-16T04:00:00Z") }], ["2026-12-15", "2026-12-16"], tz);
    expect(result[0].busy[0].end.toISOString()).toBe("2026-12-16T03:00:00.000Z");
    expect(result[1].busy[0].start.toISOString()).toBe("2026-12-16T03:00:00.000Z");
  });
});
