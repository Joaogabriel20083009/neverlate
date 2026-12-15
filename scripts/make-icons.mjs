// Gera os ícones PNG da PWA a partir do desenho do logo.
import { chromium } from "@playwright/test";

const svg = (pad, rx) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="100%" height="100%">
<rect width="32" height="32" rx="${rx}" fill="#4f46d8"/>
<g transform="translate(16 16) scale(${pad}) translate(-16 -16)" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
<circle cx="16" cy="16" r="8.5"/><path d="M16 11.5V16l3.4 2.2"/></g></svg>`;

const icons = [
  ["icon-192", 192, 1.15, 7],
  ["icon-512", 512, 1.15, 7],
  ["icon-maskable-512", 512, 1, 0],
  ["apple-touch-icon", 180, 1.15, 0],
];

const browser = await chromium.launch();
for (const [name, size, scale, rx] of icons) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0;height:100%}svg{display:block}</style>${svg(scale, rx)}`);
  await page.screenshot({ path: `public/icons/${name}.png`, omitBackground: true });
  await page.close();
}
await browser.close();
