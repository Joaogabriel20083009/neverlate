import { expect, test, type Page } from "@playwright/test";

const password = "senha-de-teste-123";
const newEmail = () => `rot-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

async function signUp(page: Page, name: string) {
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

test("hábitos, objetivos, sono, foco e relatórios", async ({ page }) => {
  await signUp(page, "Rotina Teste");

  await page.getByRole("link", { name: "Rotina" }).click();
  await page.getByRole("link", { name: /Hábitos/ }).click();
  await page.getByLabel("Novo hábito", { exact: true }).fill("Ler 20 min");
  await page.getByRole("button", { name: "Adicionar: Novo hábito" }).click();
  await expect(page.getByText("Sequência: 0 dias")).toBeVisible();
  await page.getByRole("button", { name: /^Marcar Ler 20 min em/ }).last().click();
  await expect(page.getByText("Sequência: 1 dia")).toBeVisible();

  // aparece no Hoje e pode ser desmarcado de lá
  await page.getByRole("link", { name: "Hoje" }).click();
  await expect(page.getByText("Ler 20 min")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Desmarcar Ler 20 min em/ })).toHaveCount(1);

  await page.goto("/objetivos");
  await page.getByLabel("Novo objetivo", { exact: true }).fill("Passar no vestibular");
  await page.getByRole("button", { name: "Adicionar: Novo objetivo" }).click();
  await page.getByRole("slider", { name: "Progresso: Passar no vestibular" }).fill("40");
  await page.getByRole("button", { name: "Salvar progresso: Passar no vestibular" }).click();
  await expect(page.getByText("40%", { exact: true })).toBeVisible();

  await page.goto("/sono");
  await page.getByRole("button", { name: "Salvar sono" }).click(); // 23:00 → 07:00
  await expect(page.getByText(/Média das últimas 1 noite: 8h00/)).toBeVisible();

  await page.goto("/foco");
  await page.getByLabel("Minutos").fill("30");
  await page.getByLabel("Foco", { exact: true }).fill("Estudar");
  await page.getByRole("button", { name: "Registrar" }).click();
  await expect(page.getByText("Hoje: 30 min de foco")).toBeVisible();

  // cronômetro: iniciar e encerrar antes de 1 minuto não salva
  await page.getByRole("button", { name: "Iniciar" }).click();
  await expect(page.getByRole("timer")).toHaveText(/^2[45]:\d\d$/);
  await page.getByRole("button", { name: "Encerrar e salvar" }).click();
  await expect(page.getByRole("status")).toContainText("menor que 1 minuto");
  await expect(page.getByText("Hoje: 30 min de foco")).toBeVisible();

  await page.goto("/relatorios");
  await expect(page.getByText("Sono médio").locator("..")).toContainText("8h00");
  await expect(page.getByText("Tempo de foco").locator("..")).toContainText("30 min");
  await expect(page.getByText("Hábitos cumpridos").locator("..")).toContainText("14%");

  const exported = await (await page.request.get("/api/conta/exportar")).json();
  expect(exported.habits).toHaveLength(1);
  expect(exported.goals[0]).toMatchObject({ title: "Passar no vestibular", progress: 40 });
  expect(exported.sleep[0].minutes).toBe(480);
  expect(exported.focus[0]).toMatchObject({ minutes: 30, label: "Estudar" });

  await deleteAccount(page);
});

test("dados de rotina de um usuário não aparecem para outro", async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  await signUp(a, "Alice");
  await a.goto("/habitos");
  await a.getByLabel("Novo hábito", { exact: true }).fill("Hábito secreto da Alice");
  await a.getByRole("button", { name: "Adicionar: Novo hábito" }).click();
  await expect(a.getByText("Hábito secreto da Alice")).toBeVisible();

  // a Alice marca o dia; o Bruno reenvia exatamente essa requisição com a sessão dele
  const captured = a.waitForRequest((r) => r.method() === "POST" && r.headers()["next-action"] !== undefined);
  await a.getByRole("button", { name: /^Marcar Hábito secreto da Alice em/ }).last().click();
  const original = await captured;
  await expect(a.getByText("Sequência: 1 dia")).toBeVisible();

  await signUp(b, "Bruno");
  await b.goto("/habitos");
  await expect(b.getByText("Hábito secreto da Alice")).toHaveCount(0);
  const headers = { ...original.headers() };
  delete headers.cookie;
  const attack = await b.request.post(original.url(), { headers, data: original.postDataBuffer() ?? undefined });
  expect(attack.status()).toBeLessThan(500);

  await a.reload();
  await expect(a.getByText("Sequência: 1 dia")).toBeVisible(); // continua marcado: o ataque não surtiu efeito

  await deleteAccount(a);
  await deleteAccount(b);
});

test("ICS: exportar, importar sem duplicar e link público de disponibilidade", async ({ page, browser }) => {
  await signUp(page, "Agenda Teste");
  await page.goto("/calendario?d=2026-12-20");
  await page.getByLabel("Título").fill("Dentista, retorno");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();

  const ics = await (await page.request.get("/api/calendario/exportar")).text();
  expect(ics).toContain("BEGIN:VCALENDAR");
  expect(ics).toContain("SUMMARY:Dentista\\, retorno");

  const file = {
    name: "agenda.ics", mimeType: "text/calendar",
    buffer: Buffer.from("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:ext-1@outro\r\nDTSTART:20261221T150000Z\r\nDTEND:20261221T160000Z\r\nSUMMARY:Evento importado\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:ext-2@outro\r\nDTSTART:20261222T150000Z\r\nRRULE:FREQ=DAILY\r\nSUMMARY:Recorrente\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n"),
  };
  await page.getByLabel("Arquivo .ics").setInputFiles(file);
  await page.getByRole("button", { name: "Importar .ics" }).click();
  await expect(page.getByRole("status")).toContainText("1 compromisso importado, 1 ignorados");
  await page.getByLabel("Arquivo .ics").setInputFiles(file);
  await page.getByRole("button", { name: "Importar .ics" }).click();
  await expect(page.getByRole("status")).toContainText("0 compromissos importados");
  await page.goto("/calendario?d=2026-12-21");
  await expect(page.getByText("Evento importado")).toHaveCount(1); // 12:00 em São Paulo

  // link público: sem login, só horários ocupados
  await page.goto("/ajustes");
  await page.getByRole("button", { name: "Criar link" }).click();
  const link = await page.getByLabel("Link de disponibilidade").inputValue();
  const visitor = await (await browser.newContext()).newPage();
  const path = new URL(link).pathname;
  await visitor.goto(path);
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText("Disponibilidade de Agenda");
  await expect(visitor.getByText("Ocupado 12:00–13:00")).toBeVisible();
  await expect(visitor.getByText("Dentista")).toHaveCount(0);
  await expect(visitor.getByText("Evento importado")).toHaveCount(0);

  // gerar novo link invalida o antigo; desativar apaga o novo
  await page.getByRole("button", { name: "Gerar novo link" }).click();
  await visitor.reload();
  await expect(visitor.getByText("Página não encontrada")).toBeVisible();
  await page.getByRole("button", { name: "Desativar" }).click();
  await expect(page.getByRole("button", { name: "Criar link" })).toBeVisible();

  await deleteAccount(page);
});

test("assistente: confirma antes de gravar, planeja o dia e respeita o painel personalizado", async ({ page }) => {
  await signUp(page, "Assist Teste");
  await page.goto("/assistente");

  // propõe, mas não grava até confirmar
  await page.getByLabel("Mensagem").fill("lembrar de comprar pilhas amanhã");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText('Criar a tarefa "Comprar pilhas"')).toBeVisible();
  await page.goto("/tarefas");
  await expect(page.getByText("Comprar pilhas")).toHaveCount(0);

  await page.goto("/assistente");
  await page.getByLabel("Mensagem").fill("lembrar de comprar pilhas amanhã");
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.getByText("Pronto, feito.")).toBeVisible();
  await page.goto("/tarefas");
  await expect(page.getByText("Comprar pilhas")).toBeVisible();

  // cancelar não grava
  await page.goto("/assistente");
  await page.getByLabel("Mensagem").fill("anotar: ideia que vou descartar");
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await page.goto("/inbox");
  await expect(page.getByText("ideia que vou descartar")).toHaveCount(0);

  // compromisso e consulta de horários livres
  await page.goto("/assistente");
  await page.getByLabel("Mensagem").fill("marcar dentista amanhã às 15h por 1 hora");
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.getByText("Pronto, feito.")).toBeVisible();
  await page.getByLabel("Mensagem").fill("quando estou livre amanhã");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText(/Horários livres em .*: 08:00–15:00, 16:00–22:00/)).toBeVisible();

  // painel Hoje personalizável
  await page.goto("/hoje");
  await expect(page.getByRole("heading", { name: "Inbox" })).toBeVisible();
  await page.goto("/ajustes");
  await expect(page.getByText(/Assistente hoje: 5 de 30/)).toBeVisible();
  await page.getByLabel("Inbox", { exact: true }).uncheck();
  await page.getByRole("button", { name: "Aplicar ao painel" }).click();
  await page.goto("/hoje");
  await expect(page.getByRole("heading", { name: "Inbox" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Compromissos" })).toBeVisible();

  await deleteAccount(page);
});
