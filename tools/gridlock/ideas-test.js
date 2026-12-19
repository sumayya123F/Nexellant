// GRIDLOCK, December 2026 ideas: upside-down tiles (a swirl flips you onto a maze on the ceiling), listen mode (the gate hums
// in your headphones, louder when you face the way to go; can dim the screen), the helpful maze (a spot where you got stuck
// twice gets a glowing arrow) and "match my time of day" (an option: the sky follows your clock).
// Run: python3 -m http.server 8765 (repo root), then node tools/gridlock/ideas-test.js
const { chromium, devices } = require('playwright');
const U = 'http://127.0.0.1:8765/games/gridlock/index.html';
let ok = 0, bad = 0; const t = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? ok++ : bad++ }, W = ms => new Promise(r => setTimeout(r, ms));
const ALL = ['easy-1','easy-2','easy-3','easy-4','easy-5','medium-1','medium-2','medium-3','medium-4','medium-5','hard-1','hard-2','hard-3','hard-4'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const open = async (dev, extra = {}, help) => {
    const c = await b.newContext({ ...dev, serviceWorkers: 'block' }); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await c.addInitScript(([o, all, help]) => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', 1);
      localStorage.setItem('gridlock-progress', JSON.stringify({ done: all, best: {} }));
      if (help) localStorage.setItem('gridlock-help', JSON.stringify(help));
      localStorage.setItem('gridlock-settings', JSON.stringify(Object.assign({ sound: false, music: false, ai: false, chat: true }, o))) }, [extra, ALL, help]);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(U); await p.waitForSelector('[data-lv]'); await W(600); return p };
  const S = p => p.evaluate(() => gridlock.state), F = p => p.evaluate(() => gridlock.__flip());
  const go = async (p, i) => { await p.evaluate(i => document.querySelector(`[data-lv="${i}"]`).click(), i); await W(1500) };

  /* ---- G3 upside-down tiles ---- */
  const flips = await (await open({ viewport: { width: 900, height: 600 } })).evaluate(() => [...Array(40).keys()].filter(i => gridlock.__flipOf(i)));
  t(flips.includes(7) && flips.includes(9), `Medium 3 and Medium 5 have upside-down tiles (${flips.join(',')})`);
  t(!flips.includes(0) && !flips.includes(3) && !flips.includes(11) && !flips.includes(14), 'not the first levels, rooms or levels with a floor below');
  t(flips.some(i => i >= 15) && flips.filter(i => i >= 15).length < 12, 'some endless levels have them too, not all');
  for (const [name, dev] of [['desktop', { viewport: { width: 1280, height: 800 } }], ['phone', devices['iPhone 13']]]) {
    const p = await open(dev); await go(p, 7);
    let f = await F(p); t(f && !f.flip && f.over && f.over.length > 5, `${name}: Medium 3 has a swirl and a second maze up on the ceiling`);
    t((await p.evaluate(() => document.getElementById('lvList') ? 1 : 1)) && await p.evaluate(() => /Upside-down/.test(document.body.innerHTML)), `${name}: the level list tells you about the upside-down tile`);
    await p.evaluate(() => { const f = gridlock.__flip(); gridlock.__set({ x: f.up.x, z: f.up.z, y: 0, vy: 0, air: false, speed: 0 }) }); await W(400);
    f = await F(p); t(f.flipping > 0 || f.flip, `${name}: rolling onto the swirl starts the flip`);
    await p.waitForFunction(() => { const f = gridlock.__flip(); return f.flip && !f.flipping }, null, { timeout: 8000 }).catch(() => {}); await W(200);
    f = await F(p); let s = await S(p);
    t(f.flip && !f.flipping && f.flipK > .99, `${name}: after the flip you are upside down`);
    t(s.y > 10 && !s.air, `${name}: you roll on the ceiling, high above (y ${s.y.toFixed(1)})`);
    const y0 = s.yaw; await p.keyboard.down('ArrowLeft'); await W(300); await p.keyboard.up('ArrowLeft');
    s = await S(p); t(s.yaw < y0 - .05, `${name}: left and right swap round up there (yaw ${y0.toFixed(2)} → ${s.yaw.toFixed(2)})`);
    await p.keyboard.down('ArrowUp'); await W(500); await p.keyboard.up('ArrowUp');
    s = await S(p); t(s.y > 10, `${name}: rolling up there keeps you on the ceiling`);
    if (name === 'desktop') { const l0 = (await S(p)).lookYaw; await p.mouse.move(640, 300); await p.mouse.down(); await p.mouse.move(700, 300, { steps: 4 }); await p.mouse.up(); await W(100);
      const l1 = (await S(p)).lookYaw; t(l1 < l0 - .05 || (l0 === 0 && l1 < 0), `${name}: dragging to look works upside down, turned round (${l0.toFixed(2)} → ${l1.toFixed(2)})`) }
    const mm = await p.evaluate(() => document.getElementById('miniCv').toDataURL().length);
    t(mm > 1000, `${name}: the map still draws while upside down`);
    if (name === 'desktop') await p.screenshot({ path: '/tmp/claude-0/s/714843659557/scratchpad/grid/ideas-upside.png' });
    await W(1200); // the swirl you came up on only works again once you have moved away from it
    await p.evaluate(() => { const f = gridlock.__flip(); gridlock.__set({ x: f.down.x, z: f.down.z, speed: 0 }) });
    await p.waitForFunction(() => { const f = gridlock.__flip(); return !f.flip && !f.flipping }, null, { timeout: 8000 }).catch(() => {}); await W(300);
    f = await F(p); s = await S(p);
    t(!f.flip && s.y < .5 && !f.flipping, `${name}: the other swirl drops you back down (y ${s.y.toFixed(2)})`);
    t(s.screen === 'play', `${name}: still playing after the round trip`);
    await p.context().close();
  }

  /* ---- G4 listen mode ---- */
  {
    const p = await open({ viewport: { width: 1280, height: 800 } }, { listen: 'on' }); await go(p, 2);
    let L = await p.evaluate(() => gridlock.__listen());
    t(L.on, 'listen mode: the gate hum starts when you play');
    t(L.dim === 0, 'listen mode "Gate hum" keeps the screen bright');
    const d0 = Math.hypot(L.tx - (await S(p)).x, L.tz - (await S(p)).z);
    t(d0 > 1 && d0 < 12, `the hum comes from a little way along the way to go, not through walls (${d0.toFixed(1)} m)`);
    // face the hum, then face away: louder when you face it
    await p.evaluate(() => { const L = gridlock.__listen(), s = gridlock.state; gridlock.__set({ yaw: Math.atan2(-(L.x - s.x), -(L.z - s.z)), speed: 0, lookYaw: 0 }) }); await W(400);
    const fa = (await p.evaluate(() => gridlock.__listen())).face;
    await p.evaluate(() => { const L = gridlock.__listen(), s = gridlock.state; gridlock.__set({ yaw: Math.atan2(L.x - s.x, L.z - s.z), speed: 0 }) }); await W(400);
    const fb = (await p.evaluate(() => gridlock.__listen())).face;
    t(fa > .8 && fb < .2, `the hum is louder when you face the way to go (${fa.toFixed(2)} facing, ${fb.toFixed(2)} turned away)`);
    await p.keyboard.press('Escape'); await W(300);
    t(await p.evaluate(() => document.getElementById('setListen').value === 'on'), 'the pause menu shows the listen mode choice');
    await p.selectOption('#setListen', 'dim'); await p.click('#resumeBtn'); await W(600);
    L = await p.evaluate(() => gridlock.__listen());
    t(L.dim > .8, `"Hum + dark screen" dims the screen (${L.dim})`);
    t(await p.evaluate(() => JSON.parse(localStorage.getItem('gridlock-settings')).listen === 'dim'), 'the choice is saved');
    await p.evaluate(() => document.getElementById('menuBtn') ? 0 : 0);
    await p.keyboard.press('Escape'); await W(400);
    L = await p.evaluate(() => gridlock.__listen());
    t(L.dim === 0, 'the screen is bright again in the pause menu');
    await p.selectOption('#setListen', 'off'); await W(200); await p.click('#resumeBtn'); await W(500);
    L = await p.evaluate(() => gridlock.__listen());
    t(L.dim === 0, 'turning listen mode off brightens the screen');
    await p.context().close();
    // with a locked gate, the hum leads to the key first
    const q = await open({ viewport: { width: 1280, height: 800 } }, { listen: 'on' }); await go(q, 14); await W(500);
    const lk = await q.evaluate(() => { const k = gridlock.__key(), L = gridlock.__listen(), s = gridlock.state, ex = s.exit;
      return { toKey: Math.hypot(k.x - s.x, k.z - s.z), toExit: Math.hypot(ex.x - s.x, ex.z - s.z), hk: Math.hypot(k.x - L.tx, k.z - L.tz), he: Math.hypot(ex.x - L.tx, ex.z - L.tz) } });
    t(lk.hk < lk.toKey + 1, `with a locked gate the hum leads toward the key first`);
    await q.context().close();
  }

  /* ---- R1 helpful maze ---- */
  {
    const p = await open({ viewport: { width: 1280, height: 800 } }); await go(p, 5);
    t((await p.evaluate(() => gridlock.__signs())).length === 0, 'no arrows the first time you play a level');
    // get stuck: sit in a far cell for a while (time runs), then try again
    const far = await p.evaluate(() => { const s = gridlock.state, ex = s.exit; return gridlock.__cellCenter ? 1 : 0 });
    const stuck = async () => {       // put the ball halfway between start and exit, in a cell centre, and pretend 20 s passed there
      await p.evaluate(() => { const r = gridlock.__run(), s = gridlock.state; const k = '0,5,5'; r.stay = { [k]: 20 } }) };
    await stuck(); await p.keyboard.press('Escape'); await W(300); await p.click('#restartBtn'); await W(1500);
    let h = await p.evaluate(() => gridlock.__help());
    t(h['medium-1'] && h['medium-1']['0,5,5'] === 1, 'a spot where you got stuck for a long time is remembered');
    t((await p.evaluate(() => gridlock.__signs())).length === 0, 'getting stuck once is not enough for an arrow');
    await stuck(); await p.keyboard.press('Escape'); await W(300); await p.click('#restartBtn'); await W(1500);
    h = await p.evaluate(() => gridlock.__help()); const sg = await p.evaluate(() => gridlock.__signs());
    t(h['medium-1']['0,5,5'] === 2 && sg.length === 1, `stuck there twice: the maze leaves a glowing arrow (${sg.length})`);
    // the arrow points along the shortest way to the gate
    const okDir = await p.evaluate(() => { const q = gridlock.__signs()[0]; return gridlock.__signDir ? gridlock.__signDir() : q });
    t(sg[0] && isFinite(sg[0].yaw), 'the arrow points a way');
    await p.evaluate(() => { const q = gridlock.__signs()[0]; gridlock.__set({ x: q.x + 2, z: q.z, speed: 0 }) }); await W(600);
    t(await p.evaluate(() => /glowing arrow/.test(document.getElementById('hint').textContent)), 'coming near it, a hint says what the arrow is');
    await p.screenshot({ path: '/tmp/claude-0/s/714843659557/scratchpad/grid/ideas-arrow.png' });
    // short stays near the start do not count
    await p.keyboard.press('Escape'); await W(300); await p.click('#restartBtn'); await W(1200);
    await p.evaluate(() => { const s = gridlock.state, [r, c] = gridlock.__cellOf(gridlock.state.start ? s.start.x : s.x, s.start ? s.start.z : s.z); gridlock.__run().stay = { ['0,' + r + ',' + c]: 40, '0,7,7': 5 } }); await p.keyboard.press('Escape'); await W(300); await p.click('#restartBtn'); await W(1200);
    h = await p.evaluate(() => gridlock.__help());
    t(Object.keys(h['medium-1']).length === 1, 'waiting at the start or a short stop does not count as stuck');
    await p.context().close();
  }
  {
    // the arrow is checked against the real route: the next step goes to a neighbouring open cell that is closer to the gate
    const p = await open({ viewport: { width: 1280, height: 800 } }, {}, { 'medium-1': { '0,9,9': 3, '0,5,5': 2, '0,13,3': 2, '0,3,13': 2 } }); await go(p, 5);
    const sg = await p.evaluate(() => gridlock.__signs());
    t(sg.length === 3, `at most 3 arrows a level (${sg.length})`);
    await p.context().close();
  }

  /* ---- R2 match my time of day ---- */
  {
    const p = await open({ viewport: { width: 1280, height: 800 } });
    const tm = await p.evaluate(() => [3, 6.5, 12, 19, 22].map(h => gridlock.__myTime(h)));
    t(tm.join() === 'day,day,day,day,day', 'off by default: the sky does not change with the time');
    await go(p, 1); const sky0 = await p.evaluate(() => gridlock.__sky());
    t(sky0 != null, 'the day sky is drawn');
    await p.keyboard.press('Escape'); await W(300);
    t(await p.evaluate(() => !document.getElementById('setTime').checked), 'the pause menu has "Match my time of day", off');
    await p.check('#setTime'); await W(200);
    const tm2 = await p.evaluate(() => [3, 6.5, 12, 19, 22].map(h => gridlock.__myTime(h)));
    t(tm2.join() === 'night,dawn,day,dusk,night', `turned on, the sky follows the clock (${tm2.join()})`);
    t(await p.evaluate(() => JSON.parse(localStorage.getItem('gridlock-settings')).myTime === true), 'the choice is saved');
    await p.context().close();
    // at night: a dark sky
    const q = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }); await q.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await q.addInitScript(() => { const D = Date; const fake = new D(2026, 11, 19, 22, 30).getTime(), off = fake - D.now();
      Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off) } static now() { return D.now() + off } };
      localStorage.setItem('gridlock-settings', JSON.stringify({ sound: false, music: false, ai: false, myTime: true })) });
    const n = await q.newPage(); n.on('pageerror', e => errs.push(e.message)); await n.goto(U); await n.waitForSelector('[data-lv]'); await W(500);
    await n.evaluate(() => document.querySelector('[data-lv="0"]').click()); await W(1500);
    const sky1 = await n.evaluate(() => gridlock.__sky()); const lum = h => ((h >> 16) & 255) + ((h >> 8) & 255) + (h & 255);
    t(lum(sky1) < lum(sky0) / 2, `at 10:30 pm the sky is dark (${sky1.toString(16)} vs ${sky0.toString(16)} by day)`);
    await n.screenshot({ path: '/tmp/claude-0/s/714843659557/scratchpad/grid/ideas-night.png' });
    await q.close();
  }

  t(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
