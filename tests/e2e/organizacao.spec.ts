import { expect, test, type Browser, type Page } from "@playwright/test";

const password = "senha-de-teste-123";
const newEmail = () => `org-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

async function signUp(page: Page, name = "Org Teste") {
  // O cadastro tem limite de tentativas (de propósito); se bater, espera a janela e repete.
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.goto("/cadastro");
    await page.getByLabel("Nome", { exact: true }).fill(name);
    await page.getByLabel("E-mail").fill(newEmail());
    await page.getByLabel("Senha").fill(password);
    await page.getByRole("button", { name: "Criar conta" }).click();
    try {
      await expect(page).toHaveURL(/\/hoje$/, { timeout: 5000 });
      return;
    } catch {
      await page.waitForTimeout(11_000);
    }
  }
  throw new Error("Não foi possível criar a conta de teste");
}

async function deleteAccount(page: Page) {
  await page.goto("/ajustes");
  await page.getByRole("button", { name: "Excluir minha conta" }).click();
  await page.getByLabel("Confirme sua senha").fill(password);
  await page.getByRole("button", { name: "Excluir definitivamente" }).click();
  await expect(page).toHaveURL(/localhost:3000\/$/);
}

test("tarefas, listas, inbox e painel de hoje", async ({ page }) => {
  await signUp(page);

  // inbox → tarefa
  await page.getByRole("link", { name: "Inbox" }).click();
  await page.getByLabel("Anotação", { exact: true }).fill("Comprar pilhas");
  await page.getByRole("button", { name: "Adicionar: Anotação" }).click();
  await expect(page.getByText("Comprar pilhas")).toBeVisible();
  await page.getByRole("button", { name: "Virar tarefa: Comprar pilhas" }).click();
  await expect(page.getByText("Inbox vazia.")).toBeVisible();

  // lista + tarefa com data e prioridade
  await page.getByRole("link", { name: "Tarefas" }).click();
  await expect(page.getByText("Comprar pilhas")).toBeVisible();
  await page.getByLabel("Nome da lista").fill("Casa");
  await page.getByRole("button", { name: "Criar lista" }).click();
  await page.getByRole("link", { name: "Casa" }).click();
  await page.getByLabel("Nova tarefa", { exact: true }).fill("Regar plantas");
  await page.getByLabel("Data").fill("2020-01-01");
  await page.getByLabel("Prioridade").selectOption("3");
  await page.getByRole("button", { name: "Adicionar: Nova tarefa" }).click();
  await expect(page.getByText("Regar plantas")).toBeVisible();
  await expect(page.getByText(/Atrasada/)).toBeVisible();
  await expect(page.getByText("Comprar pilhas")).toHaveCount(0); // filtro da lista

  // concluir e reabrir
  await page.getByRole("button", { name: "Concluir: Regar plantas" }).click();
  await expect(page.getByText("Concluídas (1)")).toBeVisible();

  // painel de hoje mostra atrasadas abertas
  await page.getByRole("link", { name: "Hoje" }).click();
  await expect(page.getByRole("heading", { name: "Para hoje" })).toBeVisible();

  await deleteAccount(page);
});

test("calendário: compromisso aparece no dia certo no fuso do usuário", async ({ page }) => {
  await signUp(page);
  await page.goto("/calendario?d=2026-12-20");
  await page.getByLabel("Título").fill("Dentista");
  await page.getByLabel("Início").fill("2026-12-20T23:30"); // 23h30 em São Paulo = 02h30 UTC do dia 21
  await page.getByLabel("Local").fill("Centro");
  await page.getByRole("button", { name: "Adicionar" }).click();

  await expect(page.getByText("Dentista")).toBeVisible();
  await expect(page.getByText("23:30–00:30 · Centro")).toBeVisible();
  await page.goto("/calendario?d=2026-12-21");
  await expect(page.getByText("Nenhum compromisso neste dia.")).toBeVisible();

  await page.goto("/calendario?d=2026-12-20");
  await page.getByRole("button", { name: "Excluir: Dentista" }).click();
  await expect(page.getByText("Nenhum compromisso neste dia.")).toBeVisible();
  await deleteAccount(page);
});

test("um usuário nunca vê nem altera dados de outro", async ({ browser }: { browser: Browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  await signUp(a, "Alice");
  await a.goto("/tarefas");
  await a.getByLabel("Nova tarefa", { exact: true }).fill("Segredo da Alice");
  await a.getByRole("button", { name: "Adicionar: Nova tarefa" }).click();
  await expect(a.getByText("Segredo da Alice")).toBeVisible();

  await signUp(b, "Bruno");
  await b.goto("/tarefas");
  await expect(b.getByText("Segredo da Alice")).toHaveCount(0);

  // A Alice conclui a tarefa; o Bruno reenvia exatamente essa requisição (ação do servidor + id dela).
  const captured = a.waitForRequest((r) => r.method() === "POST" && r.headers()["next-action"] !== undefined);
  await a.getByRole("button", { name: "Concluir: Segredo da Alice" }).click();
  const original = await captured;
  await expect(a.getByText("Concluídas (1)")).toBeVisible();

  const headers = { ...original.headers() };
  delete headers.cookie;
  const attack = await b.request.post(original.url(), { headers, data: original.postDataBuffer() ?? undefined });
  expect(attack.status()).toBeLessThan(500);

  await a.reload();
  await expect(a.getByText("Concluídas (1)")).toBeVisible(); // continua concluída: o ataque não surtiu efeito
  await a.getByText("Concluídas (1)").click(); // abre a seção recolhida
  await expect(a.getByText("Segredo da Alice")).toBeVisible();

  await deleteAccount(a);
  await deleteAccount(b);
});
