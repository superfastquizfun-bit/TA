#!/usr/bin/env node
/**
 * Verifies a deployed copy of the site against dist/.
 *
 *   node tools/verify-live.mjs https://dksfq.superfastquiz.in
 *   node tools/verify-live.mjs http://127.0.0.1:8080
 *
 * Catches the exact failure mode of a manual upload: a folder that went up
 * without its contents (fonts, icons, WebP images) so the page loads but the
 * typography, tab icon or hero image silently breaks.
 */
import fs from 'node:fs';
import path from 'node:path';

const base = (process.argv[2] || '').replace(/\/$/, '');
if (!base) {
  console.error('usage: node tools/verify-live.mjs <base-url>');
  process.exit(2);
}

const DIST = 'dist';
if (!fs.existsSync(DIST)) {
  console.error('dist/ not found — run `npm run deploy` first');
  process.exit(2);
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    e.isDirectory() ? walk(p, out) : out.push(path.relative(DIST, p).split(path.sep).join('/'));
  }
  return out;
}

const files = walk(DIST).filter(f => !f.endsWith('.html')).sort();
const pages = walk(DIST).filter(f => f.endsWith('index.html')).map(f => '/' + f.replace(/index\.html$/, ''));

const byType = (arr, test) => arr.filter(test);

async function head(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const r = await fetch(url, { method, redirect: 'follow' });
      if (method === 'GET' && r.body) await r.body.cancel();
      return { status: r.status, type: r.headers.get('content-type') || '' };
    } catch (e) {
      if (method === 'GET') return { status: 0, type: '', error: e.message };
    }
  }
  return { status: 0, type: '' };
}

const groups = [
  ['pages', pages],
  ['css', files.filter(f => f.endsWith('.css'))],
  ['js', files.filter(f => f.endsWith('.js'))],
  ['fonts', files.filter(f => f.endsWith('.woff2'))],
  ['images', files.filter(f => /\.(webp|jpe?g|png|svg)$/.test(f))],
  ['root', files.filter(f => !f.includes('/'))],
];

let failures = 0;
const results = {};

for (const [label, items] of groups) {
  const bad = [];
  for (const item of items) {
    const url = base + (item.startsWith('/') ? item : '/' + item);
    const { status, type } = await head(url);
    // GitHub Pages returns 200 + text/html for missing files; treat that as a failure
    const htmlForAsset = label !== 'pages' && type.includes('text/html');
    if (status !== 200 || htmlForAsset) bad.push(`${status}${htmlForAsset ? ' (html fallback)' : ''} ${item}`);
  }
  results[label] = { total: items.length, bad };
  failures += bad.length;
}

console.log(`\nverify-live → ${base}\n`);
for (const [label, { total, bad }] of Object.entries(results)) {
  const mark = bad.length ? '✗' : '✓';
  console.log(`  ${mark} ${label.padEnd(8)} ${String(total - bad.length).padStart(3)}/${String(total).padEnd(3)} ok${bad.length ? `   ${bad.length} FAILED` : ''}`);
  for (const b of bad.slice(0, 12)) console.log(`       ${b}`);
  if (bad.length > 12) console.log(`       … ${bad.length - 12} more`);
}

console.log(failures === 0
  ? `\n  ALL ${Object.values(results).reduce((n, r) => n + r.total, 0)} FILES SERVED CORRECTLY\n`
  : `\n  ${failures} FILE(S) NOT SERVED — that is what a folder uploaded without its contents looks like\n`);

process.exit(failures ? 1 : 0);
