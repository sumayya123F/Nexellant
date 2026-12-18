// GRIDLOCK: a room's host (and split screen) can pick an Endless level, any number from 1 to 999.
// Run: python3 -m http.server 8765 (repo root), then node tools/gridlock/endless-mp-test.js
const { chromium } = require('playwright');
const U = 'http://127.0.0.1:8765/games/gridlock/index.html';
let ok = 0, bad = 0; const t = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? ok++ : bad++ }, W = ms => new Promise(r => setTimeout(r, ms));
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const errs = [];
  const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1000, height: 700 } }); await c.route(/supabase|cdnjs/, r => r.abort());
  await c.addInitScript(() => { if (localStorage.getItem('init')) return; localStorage.setItem('init', 1); localStorage.setItem('gridlock-settings', JSON.stringify({ sound: false, music: false, pad: false, ai: false, chat: true })) });
  const P = []; for (const nm of ['Ana', 'Ben']) { const q = await c.newPage(); q.on('pageerror', e => errs.push(nm + ': ' + e.message)); await q.goto(U + '?net=local'); await q.waitForSelector('[data-lv]');
    await q.click('#mpBtn'); await q.click('[data-mode="race"]'); await q.fill('#nameIn', nm); P.push(q) }
  const [A, B] = P, M = q => q.evaluate(() => window.gridlock.state.mp);
  // the single-player list still shows only the first endless levels (nothing jumps ahead)
  t((await A.$$eval('#endless [data-lv]', e => e.map(x => x.querySelector('big').textContent.replace(/^🔒 /, '')))).join(',') === 'Level 1', 'the Endless list in single player is unchanged (Level 1 only, as nothing is finished)');
  t(await A.evaluate(() => [...document.querySelectorAll('#splitLv option')].some(o => o.value === 'E')), 'split screen offers Endless');

  await A.click('#createBtn'); await W(1500); await B.fill('#codeIn', (await M(A)).room); await B.click('#joinBtn'); await W(2500);
  t(await A.evaluate(() => [...document.querySelectorAll('#lvPick optgroup')].map(g => g.label).join()) === 'Easy,Medium,Hard,Endless', 'the host’s maze list has Easy, Medium, Hard and Endless');
  await A.selectOption('#lvPick', 'E'); await W(300);
  t(await A.isVisible('#lvEnd') && await A.inputValue('#lvEnd') === '1', 'choosing Endless shows a number box, starting at the next endless level (1)');
  await A.fill('#lvEnd', '40'); await A.press('#lvEnd', 'Enter'); await W(1200);
  const nameA = await A.textContent('#lvEndName');
  t(/\S/.test(nameA), `the host sees the maze’s name: “${nameA}”`);
  await A.click('#lvEndRow [data-step="1"]'); await W(300); await A.click('#lvEndRow [data-step="-1"]'); await W(1200);
  t(await A.inputValue('#lvEnd') === '40', 'the − and + buttons step the number');
  t(await B.inputValue('#lvEnd') === '40' && await B.isDisabled('#lvEnd') && await B.isDisabled('#lvPick'), 'the guest sees Endless 40 but can’t change it (the host chooses)');
  t(await B.textContent('#lvEndName') === nameA, 'the guest sees the same maze name');
  await A.fill('#lvEnd', '5000'); await A.press('#lvEnd', 'Enter'); await W(300);
  t(await A.inputValue('#lvEnd') === '999', 'numbers above 999 become 999');
  await A.fill('#lvEnd', '40'); await A.press('#lvEnd', 'Enter'); await W(1200);
  await A.click('#readyBtn'); await B.click('#readyBtn'); await W(1500); await A.click('#startBtn'); await W(5000);
  const [ma, mb] = [await M(A), await M(B)];
  t(ma.match && mb.match && ma.match.lv === 15 + 39 && mb.match.lv === 15 + 39, `both play endless level 40 (level ${ma.match && ma.match.lv})`);
  const ids = await Promise.all(P.map(q => q.evaluate(() => gridlock.__lay(gridlock.state.level).id)));
  t(ids[0] === 'endless-40' && ids[1] === 'endless-40', 'both balls are in the same maze: ' + ids.join(' / '));
  const maps = await Promise.all(P.map(q => q.evaluate(() => gridlock.__hazards() ? JSON.stringify(gridlock.__hazards().map) : '')));
  t(maps[0] && maps[0] === maps[1], 'the maze is built exactly the same on both devices');
  t(/Race/.test(await A.textContent('#lvName')), 'the top bar says Race and the maze name');

  // ---------- split screen ----------
  const s = await c.newPage(); s.on('pageerror', e => errs.push('split: ' + e.message)); await s.goto(U); await s.waitForSelector('[data-lv]');
  await s.click('#mpBtn'); await s.click('[data-mode="together"]'); await W(300);
  await s.selectOption('#splitLv', 'E'); await W(200); await s.fill('#splitEnd', '7'); await s.press('#splitEnd', 'Enter'); await W(800);
  t(/\S/.test(await s.textContent('#splitEndName')), 'split screen shows the name of endless 7');
  await s.click('#splitBtn'); await W(2500);
  t(await s.evaluate(() => gridlock.__lay(gridlock.state.level).id) === 'endless-7', 'split screen plays endless level 7');
  t(!errs.length, 'no page errors ' + errs.join(' | ')); await b.close(); console.log(bad ? bad + ' FAILED, ' + ok + ' passed' : 'ALL ' + ok + ' PASS'); process.exit(bad ? 1 : 0) })();
