/**
 * Génère une planche HTML des illustrations, pour les juger à l'œil plutôt
 * qu'en lisant des coordonnées.
 *
 *   node tools/preview/render.mjs && ouvrir tools/preview/out/index.html
 */
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const outDir = resolve(here, 'out');
mkdirSync(outDir, { recursive: true });

const entry = resolve(outDir, 'entry.tsx');
writeFileSync(
  entry,
  `import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Scene } from '${resolve(root, 'apps/mobile/src/illustrations/Scene.tsx')}';
import { Crane } from '${resolve(root, 'apps/mobile/src/illustrations/Crane.tsx')}';
import { units } from '@maijia/content';

const scenes = units.map((u) => ({
  key: u.scene,
  label: u.titleZh + ' · ' + u.title,
}));
// Les scènes non rattachées à une unité existante sont dessinées aussi : elles
// servent aux unités à venir.
for (const extra of ['banquet', 'airport']) {
  if (!scenes.some((s) => s.key === extra)) {
    scenes.push({ key: extra, label: extra });
  }
}

export const html = scenes
  .map(
    (s) =>
      '<figure><div class="frame">' +
      renderToStaticMarkup(React.createElement(Scene, { scene: s.key, width: 320 })) +
      '</div><figcaption>' + s.label + '</figcaption></figure>',
  )
  .join('\\n') +
  '<figure><div class="frame crane">' +
  renderToStaticMarkup(React.createElement(Crane, { size: 140 })) +
  '</div><figcaption>Mài, la grue</figcaption></figure>';
`,
  'utf8',
);

const bundle = resolve(outDir, 'bundle.cjs');
await build({
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: bundle,
  jsx: 'automatic',
  loader: { '.tsx': 'tsx', '.ts': 'ts' },
  external: ['react', 'react-dom'],
  alias: {
    'react-native-svg': resolve(here, 'rn-svg-shim.tsx'),
    '@maijia/content': resolve(root, 'packages/content/src/index.ts'),
  },
  logLevel: 'warning',
});

const { html } = await import(`file://${bundle}`);

writeFileSync(
  resolve(outDir, 'index.html'),
  `<!doctype html><meta charset="utf-8"><title>Maijia — planche d'illustrations</title>
<style>
  body { margin:0; padding:32px; background:#FBF7F0; font-family:system-ui,sans-serif; color:#16202E; }
  h1 { font-size:20px; margin:0 0 24px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(340px,1fr)); gap:28px; }
  figure { margin:0; }
  .frame { width:320px; border-radius:20px; overflow:hidden; line-height:0; box-shadow:0 6px 18px rgba(22,32,46,.12); }
  .crane { background:#F3EBDD; display:flex; justify-content:center; padding:24px 0; }
  figcaption { margin-top:10px; font-size:13px; color:#5B6B7C; }
</style>
<h1>Maijia — planche d'illustrations</h1>
<div class="grid">${html}</div>`,
  'utf8',
);

console.log(`Planche écrite : ${resolve(outDir, 'index.html')}`);
