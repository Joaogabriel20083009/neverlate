import { defineConfig, devices } from "@playwright/test";

// Requer `pnpm build` antes e um banco migrado (DATABASE_URL em .env.local).
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  use: { baseURL: "http://localhost:3000", locale: "pt-BR", timezoneId: "America/Sao_Paulo" },
  projects: [{ name: "celular", use: { ...devices["Pixel 7"] } }],
  webServer: { command: "pnpm start", url: "http://localhost:3000", reuseExistingServer: true },
});
