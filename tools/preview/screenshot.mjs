/**
 * Capture la planche d'illustrations en PNG, pour la relire à l'œil ou la
 * joindre à une revue de design.
 *
 *   node tools/preview/render.mjs && node tools/preview/screenshot.mjs
 *
 * Nécessite Playwright (devDependency). PLAYWRIGHT_CHROMIUM permet de pointer
 * un binaire déjà installé plutôt que d'en télécharger un.
 */
import { chromium } from 'playwright';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const page = resolve(here, 'out/index.html');
const out = process.argv[2] ?? resolve(here, 'out/illustrations.png');

const browser = await chromium.launch(
  process.env.PLAYWRIGHT_CHROMIUM
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM }
    : {},
);
const tab = await browser.newPage({
  viewport: { width: 1180, height: 1000 },
  deviceScaleFactor: 2,
});
await tab.goto(`file://${page}`);
await tab.screenshot({ path: out, fullPage: true });
await browser.close();

console.log(`Capture écrite : ${out}`);
