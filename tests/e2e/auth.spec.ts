import { expect, test, type Page } from "@playwright/test";

const password = "senha-de-teste-123";
const newEmail = () => `teste-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

async function signUp(page: Page, name: string, email: string) {
  await page.goto("/cadastro");
  await page.getByLabel("Nome", { exact: true }).fill(name);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/hoje$/);
}

test("visitante não acessa área privada nem exporta dados", async ({ page, request }) => {
  for (const path of ["/hoje", "/calendario", "/tarefas", "/inbox", "/ajustes"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrar$/);
  }
  expect((await request.get("/api/conta/exportar")).status()).toBe(401);
});

test("cadastro, ajustes, saída, novo login e exclusão da conta", async ({ page }) => {
  const email = newEmail();
  await signUp(page, "Maria Teste", email);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Maria");

  await page.getByRole("link", { name: "Ajustes" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Ana Teste");
  await page.getByLabel("Fuso horário").selectOption("Asia/Tokyo");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status")).toHaveText("Alterações salvas.");
  await page.reload();
  await expect(page.getByLabel("Fuso horário")).toHaveValue("Asia/Tokyo");

  await page.getByRole("button", { name: "Escuro" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);

  const exported = await (await page.request.get("/api/conta/exportar")).json();
  expect(exported.profile).toMatchObject({ email, name: "Ana Teste", timezone: "Asia/Tokyo" });
  expect(JSON.stringify(exported)).not.toContain("password");

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);

  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill("senha-errada-123");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/hoje$/);

  await page.goto("/ajustes");
  await page.getByRole("button", { name: "Excluir minha conta" }).click();
  await page.getByLabel("Confirme sua senha").fill(password);
  await page.getByRole("button", { name: "Excluir definitivamente" }).click();
  await expect(page).toHaveURL(/localhost:3000\/$/);
  await page.goto("/hoje");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("fuso inválido é recusado pelo servidor", async ({ page }) => {
  await signUp(page, "Fuso Teste", newEmail());
  const response = await page.request.post("/api/auth/update-user", {
    data: { timezone: "Lua/Base" },
    headers: { Origin: "http://localhost:3000" },
  });
  expect(response.status()).toBe(400);
});
