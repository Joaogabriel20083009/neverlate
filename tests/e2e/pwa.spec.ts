import { expect, test } from "@playwright/test";

test("manifesto e tela offline", async ({ page, context, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);

  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  await page.reload();
  await context.setOffline(true);
  await page.goto("/entrar");
  await expect(page.getByRole("heading", { name: "Você está sem conexão" })).toBeVisible();
});
