// PetalPop Four Seasons in the real page: NODE_PATH=$(npm root -g) node tools/petalpop-seasons-test.js (static server on :8765)
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL', name, extra) } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 420, height: 820 }, serviceWorkers: 'block' });
  await ctx.route(u => !u.hostname.includes('127.0.0.1'), r => r.abort());
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { if (sessionStorage.getItem('pp-init')) return; sessionStorage.setItem('pp-init', 1); const st = {}; for (let i = 1; i <= 30; i++) st[i] = 3; localStorage.setItem('petalpop-progress', JSON.stringify({ stars: st, seen: { swap: 1, four: 1, lt: 1, five: 1, hexagon: 1, water: 1, lily: 1, soil: 1, diamond: 1, lotus: 1, vine: 1, circle: 1, cross: 1 } })) });
  await p.goto('http://127.0.0.1:8765/games/petalpop/index.html');
  await p.waitForFunction(() => window.PetalPop);
  const idle = () => p.waitForFunction(() => !PetalPop.view.busy, null, { timeout: 20000 });
  const move = () => p.evaluate(async () => { const g = PetalPop.game, m = g.validMoves(true)[0]; await PetalPop.tapCell(m.a); await PetalPop.tapCell(m.b) });

  // the start card of an endless level tells you about the seasons
  await p.evaluate(() => PetalPop.openStart(33));
  await p.waitForFunction(() => !document.getElementById('startGo').disabled, null, { timeout: 30000 });
  ok(/Four Seasons: starts in Spring/.test(await p.textContent('#startGoals')), 'the start card says the level has Four Seasons');
  await p.evaluate(() => document.getElementById('startCard').classList.remove('show'));

  // an endless level: the season box and the banner
  await p.evaluate(() => PetalPop.startLevel(31));
  const s = await p.evaluate(() => ({ season: PetalPop.game.season, hidden: document.getElementById('seasonBox').hidden, name: document.getElementById('hSeasonName').textContent, left: document.getElementById('hSeasonLeft').textContent, fx: document.getElementById('seasonFx').className, fxText: document.getElementById('seasonFx').textContent, viewSeason: PetalPop.view.season }));
  ok(s.season === 'autumn' && !s.hidden && s.name === 'Autumn' && s.left === '10', 'level 31 starts in autumn and the top bar shows it', JSON.stringify(s));
  ok(/go/.test(s.fx) && /Autumn/.test(s.fxText) && /leaf/.test(s.fxText), 'a banner explains the season', s.fxText);
  ok(s.viewSeason === 'autumn', 'the board takes on the season');
  const leaves = await p.evaluate(() => { const g = PetalPop.game, v = PetalPop.view; return g.p.map((x, i) => i).filter(i => g.p[i] && g.p[i].leaf).map(i => !!(v.at[i] && v.at[i].leaf)) });
  ok(leaves.length >= 3 && leaves.every(Boolean), 'the leaves are drawn on the covered flowers', JSON.stringify(leaves));
  // tapping a covered flower explains why it can't move
  await p.evaluate(() => { const g = PetalPop.game; return PetalPop.tapCell(g.p.findIndex(x => x && x.leaf)) });
  ok(/leaf covers this flower/i.test(await p.textContent('#status')), 'tapping a leaf-covered flower says how to free it');
  ok(await p.evaluate(() => PetalPop.view.sel === -1), 'a covered flower is not selected');
  // a move counts down; the 10th move turns the season
  await move(); await idle();
  ok(await p.textContent('#hSeasonLeft') === '9', 'the top bar counts down the moves to the next season');
  await p.evaluate(() => { PetalPop.game.used = 9 });
  await move(); await idle();
  const w = await p.evaluate(() => { const g = PetalPop.game, v = PetalPop.view; return { season: g.season, name: document.getElementById('hSeasonName').textContent, cls: document.getElementById('seasonBox').className, fx: document.getElementById('seasonFx').textContent, ice: g.p.map((x, i) => i).filter(i => g.p[i] && g.p[i].ice).map(i => !!(v.at[i] && v.at[i].ice)), view: v.season, status: document.getElementById('status').textContent } });
  ok(w.season === 'winter' && w.name === 'Winter' && /winter/.test(w.cls), 'after 10 moves autumn turns to winter', JSON.stringify(w));
  ok(/Winter!/.test(w.fx) && /thaw/.test(w.fx) && /Winter!/.test(w.status), 'the banner and the message announce winter');
  ok(w.ice.length >= 4 && w.ice.every(Boolean) && w.view === 'winter', 'the frozen row is drawn as ice', JSON.stringify(w.ice));
  await p.waitForTimeout(3000);
  await p.screenshot({ path: process.env.SHOT || '/tmp/petalpop-winter.png' });
  await p.evaluate(() => { const g = PetalPop.game; return PetalPop.tapCell(g.p.findIndex(x => x && x.ice)) });
  ok(/frozen/i.test(await p.textContent('#status')), 'tapping an icy flower says how to thaw it');

  // How to Play has the seasons
  ok(await p.evaluate(() => { document.querySelector('#pHelp').click(); return [...document.querySelectorAll('#helpList h3')].some(h => h.textContent === 'Four Seasons') }), 'How to Play explains Four Seasons');

  // garden levels: off unless the setting is on
  await p.evaluate(() => PetalPop.startLevel(5));
  ok(await p.evaluate(() => PetalPop.game.season === null && document.getElementById('seasonBox').hidden), 'garden levels have no seasons by default');
  await p.evaluate(() => document.getElementById('tSeasons').click());
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('petalpop-settings')).seasons === true && document.getElementById('tSeasons').textContent === 'On'), 'the Four Seasons switch is saved');
  await p.evaluate(() => PetalPop.startLevel(5));
  ok(await p.evaluate(() => PetalPop.game.season === 'spring' && !document.getElementById('seasonBox').hidden && PetalPop.game.p.filter(x => x && x.bud).length === 3), 'with the switch on, level 5 starts in spring with 3 buds');
  ok(errs.length === 0, 'no page errors', errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
