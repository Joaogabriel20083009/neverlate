import { describe, expect, it } from "vitest";
import { authErrorMessage } from "../../src/lib/auth-errors";
import { envSchema } from "../../src/lib/env-schema";
import { greeting, isValidTimezone, longDate } from "../../src/lib/timezone";

describe("fuso horário", () => {
  const instant = new Date("2026-12-15T01:30:00Z");

  it("usa o fuso do usuário, não o do servidor", () => {
    expect(greeting(instant, "America/Sao_Paulo")).toBe("Boa noite");
    expect(greeting(instant, "Asia/Tokyo")).toBe("Bom dia");
    expect(longDate(instant, "America/Sao_Paulo")).toContain("14 de dezembro");
    expect(longDate(instant, "Asia/Tokyo")).toContain("15 de dezembro");
  });

  it("recusa fusos inválidos", () => {
    expect(isValidTimezone("America/Recife")).toBe(true);
    expect(isValidTimezone("Lua/Base")).toBe(false);
    expect(isValidTimezone("")).toBe(false);
  });
});

describe("variáveis de ambiente", () => {
  const base = {
    DATABASE_URL: "postgresql://x",
    BETTER_AUTH_SECRET: "a".repeat(32),
    BETTER_AUTH_URL: "http://localhost:3000",
  };

  it("trata opcionais vazias como ausentes", () => {
    expect(envSchema.parse({ ...base, GOOGLE_CLIENT_ID: "" }).GOOGLE_CLIENT_ID).toBeUndefined();
  });

  it("recusa segredo curto", () => {
    expect(envSchema.safeParse({ ...base, BETTER_AUTH_SECRET: "curto" }).success).toBe(false);
  });
});

describe("mensagens de erro", () => {
  it("não expõe códigos internos", () => {
    expect(authErrorMessage({ status: 429 })).toContain("Muitas tentativas");
    expect(authErrorMessage({ code: "QUALQUER" })).toContain("Tente novamente");
  });
});
