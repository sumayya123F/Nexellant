#!/usr/bin/env node
// Writes api/_help-knowledge.js: everything the Help Assistant (api/help.js) knows about Nexellant.
//
// Run it after changing the website or a game:   node tools/build-help.mjs
// (It needs Playwright with Chromium: `npm i -g playwright && npx playwright install chromium` if it isn't there.)
//
// It doesn't rely on anyone remembering what changed: it opens the real website from this folder in a browser,
// reads every page (header, menu, homepage catalogue, each game's page, Favorites, Settings, Update, Help and the
// social pages) and every playable game (its menus, help and how-to-play screens), and adds docs/help-guide.md,
// the hand-written part (where things are, routes for links, troubleshooting). Nothing is sent anywhere.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')) } catch (_) { ({ chromium } = await import('playwright')) }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end() }
  res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

// the text a player can read on a page: visible and hidden screens alike, button labels included, one line per block
function grab(sel) {
  const root = typeof sel === 'string' ? document.querySelector(sel) : document.body; if (!root) return '';
  const out = [], skip = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|SVG|CANVAS|VIDEO|AUDIO|IFRAME)$/i;
  const block = /^(DIV|P|LI|H\d|SECTION|ARTICLE|DETAILS|SUMMARY|BUTTON|LABEL|TR|UL|OL|HEADER|FOOTER|NAV|ASIDE|MAIN|FORM|DIALOG|BR|DT|DD|OPTION|SELECT|FIGCAPTION|TD)$/i;
  const walk = n => {
    if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (t) out.push(t); return }
    if (n.nodeType !== 1 || skip.test(n.tagName) || n.closest('[data-help-skip]')) return;
    const lab = n.getAttribute('aria-label') || ((/^(BUTTON|INPUT|A)$/i.test(n.tagName)) ? (n.getAttribute('title') || n.getAttribute('placeholder')) : null);
    const b = block.test(n.tagName); if (b) out.push('\n');
    if (lab && !n.textContent.trim()) out.push(`[${lab}]`);
    for (const c of n.childNodes) walk(c);
    if (b) out.push('\n');
  };
  walk(root);
  const lines = out.join(' ').replace(/[ \t]*\n[ \t\n]*/g, '\n').replace(/ +/g, ' ').split('\n').map(s => s.trim()).filter(Boolean);
  const seen = new Set(), keep = [];
  for (let i = 0; i < lines.length; i++) { const l = lines[i];
    if (/^Ad · Nexellant/.test(l)) { i++; continue }   // Nexellant's own ads change on every visit: not part of the page
    if (l.length > 2 && seen.has(l)) continue; seen.add(l); keep.push(l) }
  return keep.join('\n');
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 860 } });
await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());   // nothing leaves this computer
await ctx.routeWebSocket(/.*/, ws => ws.close());
const page = await ctx.newPage();
const wait = ms => page.waitForTimeout(ms);
const parts = [];
const add = (title, text) => { text = String(text || '').trim(); if (text) parts.push(`## ${title}\n${text}`) };

/* ---------- the website ---------- */
await page.goto(BASE + 'index.html#/'); await wait(2500);
const site = await page.evaluate(() => ({
  nav: [...document.querySelectorAll('#nav [data-go]')].map(b => ({ t: b.textContent.trim(), go: b.dataset.go })),
  playable: [...document.querySelectorAll('#grid [data-play]')].map(b => b.dataset.play),
  games: [...new Set([...document.querySelectorAll('#grid [data-open], #grid [data-game], #grid .gcard, #grid article')].map(e => e.dataset.open || e.dataset.game || '').filter(Boolean))],
}));
if (!site.games.length) site.games = await page.evaluate(() => [...document.querySelectorAll('#grid h3, #grid .t, #grid b')].map(e => e.textContent.trim()).filter(Boolean));
add('Routes (the only links the assistant may write)', [
  '- [Home](#/)', ...site.nav.filter(n => n.go).map(n => `- [${n.t}](#/${n.go})`),
  ...site.games.map(g => `- [${g}](#/game/${encodeURIComponent(g)}) : the game's page on the website (Play button, about, status)`)].join('\n'));
add('Header and menu (every website page)', await page.evaluate(grab, '#top') + '\n' + await page.evaluate(grab, '#side'));
add('Homepage (#/)', await page.evaluate(grab, '#p-home'));

for (const g of site.games) {
  await page.goto(BASE + 'index.html#/game/' + encodeURIComponent(g)); await wait(400);
  add(`Website page for ${g} (#/game/${encodeURIComponent(g)})`, await page.evaluate(grab, '#gameView'));
}
for (const [r, sel] of [['favorites', '#p-favorites'], ['settings', '#settingsView'], ['update', '#updateView'], ['profile', '#profileView'],
  ['friends', '#friendsView'], ['invite', '#inviteView'], ['rooms', '#roomsView'], ['meet', '#meetView']]) {
  await page.goto(BASE + 'index.html#/' + r); await wait(r === 'settings' || r === 'update' || r === 'favorites' ? 500 : 2500);
  const t = await page.evaluate(grab, sel);
  if (t && !/^Loading…?$/.test(t)) add(`${r[0].toUpperCase() + r.slice(1)} page (#/${r}) as a guest sees it`, t);
}
await page.goto(BASE + 'index.html#/help'); await wait(500);
await page.evaluate(() => document.querySelectorAll('#helpView details').forEach(d => d.open = true));
add('Help page topics (#/help)', await page.evaluate(() => { const c = [...document.querySelectorAll('#helpView .card')].find(x => x.querySelector('details')); return c ? c.innerText : '' }));

/* ---------- the games ---------- */
const GAMES = [
  ['Last Card', 'games/lastcard/index.html'], ['GRIDLOCK', 'games/gridlock/index.html'], ['VYRO', 'games/vyro/index.html'],
  ['Mind Vault', 'games/mind-vault/index.html'], ['PetalPop', 'games/petalpop/index.html'], ['Boat Simulation', 'games/boat-simulation/index.html'],
];
for (const n of site.playable) if (!GAMES.some(g => g[0] === n)) console.warn('A playable game the builder doesn\'t open yet (add it to GAMES):', n);
const PREP = {   // screens that are only drawn when opened
  'Last Card': async () => { await page.click('#hHow', { timeout: 3000 }).catch(() => {}); await wait(400) },
  PetalPop: async () => { await page.click('#helpBtn', { timeout: 3000 }).catch(() => {}); await wait(500) },
};
for (const [name, url] of GAMES) {
  if (!fs.existsSync(path.join(ROOT, url))) continue;
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + url); await wait(3000);
  if (PREP[name]) await PREP[name]();
  let t = await page.evaluate(grab, null);
  if (t.length > 12000) t = t.slice(0, 12000) + '\n…';
  add(`${name}: inside the game (${url}): every menu, button and help screen`, t);
  page.removeAllListeners('pageerror');
}
await browser.close(); server.close();

const guide = fs.readFileSync(path.join(ROOT, 'docs', 'help-guide.md'), 'utf8');
const knowledge = `# Nexellant knowledge (written by tools/build-help.mjs from the website)\n\n` + guide.trim() + '\n\n# What the pages and games show (read from the real website)\n\n' + parts.join('\n\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'api', '_help-knowledge.js'),
  '// Written by tools/build-help.mjs: the Help Assistant\'s knowledge of Nexellant. Don\'t edit by hand; edit docs/help-guide.md\n' +
  '// or the website, then run `node tools/build-help.mjs`.\nmodule.exports = ' + JSON.stringify(knowledge) + ';\n');
console.log(`api/_help-knowledge.js: ${knowledge.length.toLocaleString()} characters, ${parts.length} sections`);
