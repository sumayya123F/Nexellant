// GRIDLOCK: the exit is a glowing golden gate. Its two doors stay shut until you roll up to it, then swing open
// away from you; a locked gate stays shut (and rattles). The end-of-level box rises from the bottom of the screen
// and settles in the middle. Run: python3 -m http.server 8765 (repo root), then node tools/gridlock/gate-test.js
const { chromium, devices } = require('playwright');
const U = 'http://127.0.0.1:8765/games/gridlock/index.html';
let ok = 0, bad = 0; const t = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? ok++ : bad++ }, W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const errs = [];
  const open = async (dev, extra = {}) => {
    const c = await b.newContext({ ...dev, serviceWorkers: 'block' }); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await c.addInitScript(o => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', 1);
      localStorage.setItem('gridlock-progress', JSON.stringify({ done: ['easy-1','easy-2','easy-3','easy-4','easy-5','medium-1','medium-2','medium-3','medium-4','medium-5','hard-1','hard-2','hard-3','hard-4'], best: {} }));
      localStorage.setItem('gridlock-settings', JSON.stringify(Object.assign({ sound: false, music: false, ai: false, chat: true }, o))) }, extra);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(U); await p.waitForSelector('[data-lv]'); await W(600); return p };
  const S = p => p.evaluate(() => gridlock.state), G = p => p.evaluate(() => gridlock.__gate());
  // stand d away from the gate on its open side, facing it
  const near = (p, d) => p.evaluate(d => { const s = gridlock.state, f = gridlock.__gate().front;
    gridlock.__set({ x: s.exit.x + f.x * d, z: s.exit.z + f.z * d, y: s.exit.y, vy: 0, air: false, speed: 0, yaw: Math.atan2(f.x, f.z) }) }, d);
  const box = p => p.evaluate(() => { const r = document.querySelector('#done .box').getBoundingClientRect(); return { mid: r.top + r.height / 2, top: r.top, vh: innerHeight } });

  for (const [name, dev] of [['desktop', { viewport: { width: 1280, height: 800 } }], ['phone', devices['iPhone 13']]]) {
    const p = await open(dev);
    await p.evaluate(() => document.querySelector('[data-lv="0"]').click()); await W(1500);
    let g = await G(p);
    t(g && g.parts >= 12 && g.leaves.length === 2, `${name}: the exit is a gate with pillars, an arch and two doors (${g && g.parts} parts)`);
    t(g.open === 0 && g.leaves.every(a => Math.abs(a) < .01), `${name}: the doors are shut while you are far away`);
    await near(p, 3.6); await W(500); const half = (await G(p)).leaves[0]; await W(1500);
    g = await G(p); const s = await S(p);
    t(s.screen === 'play', `${name}: rolling up to the gate does not end the level yet`);
    t(Math.abs(half) > .1 && Math.abs(half) < 1.1, `${name}: the doors swing open slowly enough to watch (${half.toFixed(2)} after half a second)`);
    t(g.open === 1 && Math.abs(g.leaves[0]) > 1.2 && Math.abs(g.leaves[0] + g.leaves[1]) < .01, `${name}: the doors swing open, one each way (${g.leaves.map(a => a.toFixed(2))})`);
    const side = q => (q.x - s.exit.x) * g.front.x + (q.z - s.exit.z) * g.front.z;
    t(g.tips.every(q => side(q) < -.5), `${name}: the doors open away from you, not into you`);
    // roll in: the level is done and the end box rises from the bottom to the middle
    await near(p, 1); await W(120);
    t((await S(p)).screen === 'done', `${name}: rolling into the open gate finishes the level`);
    const b0 = await box(p); await W(1700); const b1 = await box(p);
    t(b0.mid > b1.mid + 60, `${name}: the end box starts low (${Math.round(b0.mid)}) and rises (${Math.round(b1.mid)})`);
    t(Math.abs(b1.mid - b1.vh / 2) < 30, `${name}: the end box settles in the middle of the screen (${Math.round(b1.mid)} of ${b1.vh})`);
    t(await p.evaluate(() => /complete/i.test(document.getElementById('doneTitle').textContent)), `${name}: it still says the level is complete`);
    await p.screenshot({ path: `/tmp/claude-0/s/714843659557/scratchpad/grid/gate-done-${name}.png` });
    // play again: the gate is shut again
    await p.click('#againBtn'); await W(1500); g = await G(p);
    t(g.open === 0 && Math.abs(g.leaves[0]) < .01, `${name}: playing again puts up a shut gate`);
    await near(p, 4.2); await W(500); await p.screenshot({ path: `/tmp/claude-0/s/714843659557/scratchpad/grid/gate-opening-${name}.png` });
    await p.context().close();
  }

  // a locked gate stays shut and rattles, and opens once you have the key
  const p = await open({ viewport: { width: 1280, height: 800 } });
  await p.evaluate(() => document.querySelector('[data-lv="14"]').click()); await W(1500);
  let g = await G(p); t(g.locked, 'Hard 5 has a locked gate');
  await near(p, 3.6); await W(1500); g = await G(p);
  t(g.open === 0 && Math.abs(g.leaves[0]) < .1, 'a locked gate stays shut when you roll up');
  await near(p, 1.5); await W(150); g = await G(p);
  t((await S(p)).screen === 'play' && Math.abs(g.leaves[0]) > .001, 'pushing a locked gate rattles its doors and does not finish');
  await W(900); g = await G(p); t(Math.abs(g.leaves[0]) < .001, 'the rattle stops');
  await p.evaluate(() => { const k = gridlock.__key(); gridlock.__set({ x: k.x, z: k.z, y: k.y, vy: 0, air: false, speed: 0 }) }); await W(600);
  t(!(await G(p)).locked, 'the key unlocks the gate');
  await near(p, 3.6); await W(2000); g = await G(p);
  t(g.open === 1 && Math.abs(g.leaves[0]) > 1.2, 'the unlocked gate swings open when you roll up');

  t(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  console.log(`\n${ok} passed, ${bad} failed`); await b.close(); process.exit(bad ? 1 : 0);
})();
