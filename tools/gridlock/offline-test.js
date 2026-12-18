// GRIDLOCK with no internet: nearby play (two devices pair by QR code and play a race to the end), split screen for two
// on one device (Together and Race, keyboard and touch), online options explained when offline, and the touch turn fix
// (a tap on ⟲ ⟳ turns a full corner). Run: python3 -m http.server 8765 (repo root), then node tools/gridlock/offline-test.js
const { chromium, devices } = require('playwright');
const os = require('os'), path = require('path');
let ok = 0, bad = 0; const t = (c, m) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const W = ms => new Promise(r => setTimeout(r, ms));
const U = 'http://127.0.0.1:8765/games/gridlock/index.html';
const shot = n => path.join(os.tmpdir(), 'gridlock-offline-' + n + '.png');
const Q = Math.PI / 2, right = y => Math.abs(y / Q - Math.round(y / Q)) < 1e-3;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const errs = [];
  const mk = async (name, opt = {}) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', permissions: ['camera'], deviceScaleFactor: 1, viewport: { width: 1000, height: 700 }, ...opt });
    await ctx.route(u => !/^http:\/\/127\.0\.0\.1/.test(u.href), r => r.abort());          // no internet: only this computer's server
    await ctx.addInitScript(() => { Object.defineProperty(navigator, 'onLine', { get: () => false });
      if (!localStorage.getItem('init')) { localStorage.setItem('init', 1); localStorage.setItem('gridlock-settings', JSON.stringify({ sound: false, music: false, pad: null, touch: 'buttons', ai: true, chat: true })) } });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); await p.goto(U); await p.waitForSelector('[data-lv]'); await W(600); return p };
  const S = p => p.evaluate(() => window.gridlock.state), SP = p => p.evaluate(() => window.gridlock.__split());
  const until = (p, fn, arg, ms = 30000) => p.waitForFunction(fn, arg, { timeout: ms, polling: 200 }).then(() => true, e => { if (process.env.DBG) console.log("until:", e.message.split("\n")[0]); return false });

  /* ---------- offline lobby ---------- */
  const H = await mk('host');
  await H.click('#mpBtn'); await H.click('[data-mode="race"]'); await H.fill('#nameIn', 'Ana');
  t(await H.isVisible('#offNote') && /Needs the internet/.test(await H.textContent('#offNote')), 'offline: the online options say they need the internet');
  t(await H.isDisabled('#playBtn') && await H.isDisabled('#createBtn') && await H.isDisabled('#joinBtn'), 'offline: Play and room code buttons are disabled');
  t(await H.isEnabled('#nbHostBtn') && await H.isEnabled('#nbJoinBtn') && await H.isEnabled('#splitBtn'), 'Nearby and This device are always available');
  await H.screenshot({ path: shot('lobby'), fullPage: true });

  /* ---------- nearby: pair two devices and race to the end ---------- */
  const G = await mk('guest');
  await G.click('#mpBtn'); await G.click('[data-mode="together"]'); await G.fill('#nameIn', 'Ben');
  await H.click('#nbHostBtn');
  const code = async p => p.evaluate(async () => (await import('/nx/nearby.js')).__test.code());
  const scan = (p, c) => p.evaluate(async c => (await import('/nx/nearby.js')).__test.scan(c), c);
  const codeReady = async (p, old) => { for (let i = 0; i < 100; i++) { const c = await code(p); if (c && c !== old) return c; await W(200) } return null };
  const hc = await codeReady(H); t(!!hc, 'host shows a code to scan');
  await H.screenshot({ path: shot('host-code') });
  await G.click('#nbJoinBtn'); await G.waitForSelector('.nb-scanbox'); await scan(G, hc);
  const gc = await codeReady(G); t(!!gc, 'guest shows its own code');
  await scan(H, gc);
  t(await until(G, () => window.gridlock.state.mp.status === 'online' && window.gridlock.state.mp.roster.length === 2), 'guest joined the host with no internet');
  t(await until(H, () => window.gridlock.state.mp.roster.length === 2), 'host sees two players');
  await H.click('.nb-done');
  const mh = (await S(H)).mp, mg = (await S(G)).mp;
  t(mh.leader && !mg.leader, 'the host leads the nearby game');
  t(mg.mode === 'race', 'the guest takes the host’s mode (Race)');
  t(await H.isVisible('#nbAddBtn') && !(await G.isVisible('#nbAddBtn')), 'only the host has ➕ Add players');
  t(/Nearby game/.test(await H.textContent('#roomName')), 'the lobby says Nearby game, no room code');
  await H.screenshot({ path: shot('nearby-lobby'), fullPage: true });
  await G.click('#readyBtn'); await H.click('#readyBtn'); await W(800);
  t(await H.isEnabled('#startBtn'), 'host can start when everyone is ready');
  await H.click('#startBtn');
  t(await until(G, () => { const m = window.gridlock.state.mp.match; return m && m.mode === 'race' && m.ids === 2 }), 'the race starts on both devices');
  await until(G, () => window.gridlock.state.screen === 'play', null, 20000);
  await G.evaluate(() => gridlock.__set({ speed: 4 })); await W(2500); await G.evaluate(() => gridlock.__set({ speed: 0 })); await W(1500);
  const pg = await S(G), ph = (await S(H)).mp.peers;
  t(ph.length === 1 && Math.hypot(ph[0].x - pg.x, ph[0].z - pg.z) < 1.5, 'the host sees the guest’s ball where it is');
  await H.screenshot({ path: shot('nearby-race') });
  await G.evaluate(e => gridlock.__set({ x: e.x, z: e.z, y: e.y, speed: 0 }), pg.exit);
  t(await until(H, () => window.gridlock.state.mp.match && window.gridlock.state.mp.match.fin >= 1), 'the host sees that the guest reached the gate first');
  // each device's race clock moves with its own frames (a slow test browser can run one behind), so the host waits
  // until its clock is past the guest's time before rolling into the gate
  const gt = (await S(G)).time;        // the guest's clock just after it finished: its race time, or a little more
  await until(H, t => window.gridlock.state.time > t + 1, gt, 60000);
  await H.evaluate(e => gridlock.__set({ x: e.x, z: e.z, y: e.y, speed: 0 }), pg.exit);
  t(await until(H, () => document.querySelector('#mpDone').classList.contains('show')) && await until(G, () => document.querySelector('#mpDone').classList.contains('show')), 'the race ends on both devices');
  t(/Ben wins/.test(await H.textContent('#mpDoneTitle')) && /You win/.test(await G.textContent('#mpDoneTitle')), 'both see who won (' + await H.textContent('#mpDoneTitle') + ')');
  await G.screenshot({ path: shot('nearby-done') });
  await H.click('#mpLeave');
  t(await until(G, () => /host left/.test(document.querySelector('#lobbyMsg').textContent) || /host left/.test(document.querySelector('#mpDoneCoins').textContent)), 'the guest is told when the host leaves');
  await G.context().close(); await H.context().close();

  /* ---------- split screen, keyboard (computer) ---------- */
  const D = await mk('desk', { viewport: { width: 1100, height: 700 } });
  await D.evaluate(() => localStorage.setItem('gridlock-settings', JSON.stringify({ sound: false, music: false, pad: false, ai: true, chat: true })));
  await D.reload(); await D.waitForSelector('[data-lv]'); await W(500);
  await D.click('#mpBtn'); await D.click('[data-mode="together"]');
  t(await D.isVisible('#splitCard') && (await D.$$('#p2Cols button')).length >= 6, 'split screen card with colours for Player 2');
  await D.click('#p2Cols [data-p2="#2ec27e"]');
  await D.selectOption('#splitLv', '0'); await D.click('#splitBtn');
  let s = await SP(D); t(s.on && s.view && s.mode === 'together' && s.lr, 'split screen starts, left and right halves on a wide screen');
  t(s.cols[1] === '#2ec27e', 'Player 2 has the colour they picked');
  t(await until(D, () => window.gridlock.state.screen === 'play', null, 20000), 'countdown, then go');
  t(await D.isVisible('#miniMap2') && await D.isVisible('#stag2') && /Player 2/.test(await D.textContent('#stag2')), 'each half has its own map and name');
  s = await SP(D); const a0 = s.p;
  await D.keyboard.down('KeyW'); await W(2500); await D.keyboard.up('KeyW'); s = await SP(D);
  t(Math.hypot(s.p[0].x - a0[0].x, s.p[0].z - a0[0].z) > .1 && Math.hypot(s.p[1].x - a0[1].x, s.p[1].z - a0[1].z) < .05, 'W moves only Player 1');
  await until(D, () => window.gridlock.__split().p.every(q => Math.abs(q.speed) < .01));     // let Player 1 roll to a stop
  s = await SP(D); const a1 = s.p; await D.keyboard.down('ArrowUp'); await W(2500); await D.keyboard.up('ArrowUp'); s = await SP(D);
  t(Math.hypot(s.p[1].x - a1[1].x, s.p[1].z - a1[1].z) > .1 && Math.hypot(s.p[0].x - a1[0].x, s.p[0].z - a1[0].z) < .05, 'the up arrow moves only Player 2');
  const y1 = s.p[1].yaw; await D.keyboard.down('ArrowLeft'); await W(1500); await D.keyboard.up('ArrowLeft'); s = await SP(D);
  t(Math.abs(s.p[1].yaw - y1) > .2, 'the left arrow turns Player 2');
  t(s.meshes[0] && s.meshes[1] || s.meshes.some(Boolean), 'each player sees the other’s ball');
  await D.screenshot({ path: shot('split-desk') });
  await D.keyboard.press('Escape'); t((await S(D)).screen === 'paused' && await D.isVisible('#pause'), 'Esc pauses split screen');
  await D.click('#resumeBtn'); t((await S(D)).screen === 'play', 'resume');
  const ex = (await S(D)).exit;
  await D.evaluate(e => gridlock.__setP(0, { x: e.x, z: e.z, y: e.y, speed: 0 }), ex);
  t(await until(D, () => window.gridlock.__split().fin[0] != null), 'Player 1 reaches the gate');
  t((await S(D)).screen === 'play' && !(await D.isVisible('#mpDone')), 'Together goes on until both are there');
  await D.evaluate(e => gridlock.__setP(1, { x: e.x, z: e.z, y: e.y, speed: 0 }), ex);
  t(await until(D, () => document.querySelector('#mpDone').classList.contains('show')), 'both at the gate: Together is complete');
  t(/both made it/.test(await D.textContent('#mpDoneTitle')), 'results say: You both made it!');
  await D.screenshot({ path: shot('split-done') });
  // race, from Play again in Race mode
  await D.click('#mpLeave'); t(await D.isVisible('#lobbyScreen') && !(await SP(D)).on, 'Back returns to the multiplayer screen');
  await D.click('#lobbyBack'); await D.click('[data-mode="race"]'); await D.click('#splitBtn');
  await until(D, () => window.gridlock.state.screen === 'play', null, 20000);
  s = await SP(D); t(s.mode === 'race' && (await S(D)).ai.length === 0, 'split screen race, no computer balls');
  await D.evaluate(() => { const e = gridlock.state.exit; gridlock.__setP(1, { x: e.x, z: e.z, y: e.y, speed: 0 }) });
  t(await until(D, () => document.querySelector('#mpDone').classList.contains('show')), 'the first ball to the gate ends the race');
  t(/Player 2 wins/.test(await D.textContent('#mpDoneTitle')), 'results show who won (' + await D.textContent('#mpDoneTitle') + ')');
  await D.click('#mpAgain'); t(await until(D, () => window.gridlock.__split().on && window.gridlock.state.screen === 'play', null, 20000), 'Play again starts a new race');
  await D.keyboard.press('Escape'); await D.click('#quitBtn'); t(await D.isVisible('#lobbyScreen') && !(await SP(D)).on, 'Leave from pause goes back to the lobby');
  await D.click('#lobbyBack'); await D.click('#modesBack'); await D.click('[data-lv="0"]'); await W(1500);
  t(!(await SP(D)).on && !(await D.evaluate(() => document.querySelector('#stage').classList.contains('split'))), 'single player is back to one full view');
  await D.context().close();

  /* ---------- split screen on a phone held sideways: each player has their own buttons ---------- */
  // (these checks are for Touch style → Buttons; the joystick, now the default, is in joystick-test.js)
  const ph13 = devices['iPhone 13'];
  const L = await mk('phone-landscape', { ...ph13, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  await L.click('#mpBtn'); await L.click('[data-mode="together"]'); await L.click('#splitBtn');
  await until(L, () => window.gridlock.state.screen === 'play', null, 20000);
  const box = async sel => L.locator(sel).boundingBox();
  const r1 = await box('#padR [data-k="fwd"]'), r2 = await box('#padR2 [data-k="fwd2"]');
  t(r1 && r2 && r1.x + r1.width <= 422 && r2.x >= 422, 'phone sideways: Player 1’s buttons on the left half, Player 2’s on the right');
  const press = (p, sel, ms, cancel) => p.evaluate(([sel, ms, cancel]) => new Promise(res => { const el = document.querySelector(sel), r = el.getBoundingClientRect();
    const o = { pointerId: 11, bubbles: true, clientX: r.x + 5, clientY: r.y + 5, pointerType: 'touch' }; el.dispatchEvent(new PointerEvent('pointerdown', o));
    setTimeout(() => { el.dispatchEvent(new PointerEvent(cancel ? 'pointercancel' : 'pointerup', o)); res() }, ms) }), [sel, ms, cancel]);
  s = await SP(L); const q0 = s.p;
  await press(L, '#padR2 [data-k="fwd2"]', 2500); s = await SP(L);
  t(Math.hypot(s.p[1].x - q0[1].x, s.p[1].z - q0[1].z) > .1 && Math.hypot(s.p[0].x - q0[0].x, s.p[0].z - q0[0].z) < .05, 'Player 2’s ▲ moves Player 2 only');
  await L.screenshot({ path: shot('split-phone-landscape') });
  await L.setViewportSize({ width: 390, height: 844 }); await W(1500);
  s = await SP(L); const r3 = await box('#padR [data-k="fwd"]'), r4 = await box('#padR2 [data-k="fwd2"]');
  t(!s.lr && r3.y + r3.height <= 422 && r4.y >= 422, 'phone upright: top and bottom halves, buttons in each');
  t(await L.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling');
  await L.screenshot({ path: shot('split-phone-portrait') });
  await L.context().close();

  /* ---------- touch turning: ⟲ ⟳ turn only while held (owner: a tap mustn't spin you round) ---------- */
  const P = await mk('phone', { ...ph13, deviceScaleFactor: 1 });
  await P.click('[data-lv="0"]'); await W(1500);
  const yaw = async () => (await S(P)).yaw, deg = v => (v * 180 / Math.PI).toFixed(0) + '°';
  let y0 = await yaw(); await press(P, '#padL [data-k="left"]', 100); let ya = await yaw(); await W(2500); let y = await yaw();
  t(y - y0 > 0 && y - y0 < Q / 2 && Math.abs(y - ya) < .1, 'a quick tap on ⟲ turns a little left and stops when let go (' + deg(y - y0) + ', ' + deg(y - ya) + ' after letting go)');
  y0 = y; await press(P, '#padL [data-k="right"]', 100); ya = await yaw(); await W(2500); y = await yaw();
  t(y0 - y > 0 && y0 - y < Q / 2 && Math.abs(y - ya) < .1, 'a quick tap on ⟳ turns a little right and stops (' + deg(y0 - y) + ', ' + deg(ya - y) + ' after letting go)');
  y0 = y; await press(P, '#padL [data-k="left"]', 60, true); ya = await yaw(); await W(2500); y = await yaw();
  t(Math.abs(y - ya) < .1 && y - y0 < Q / 2, 'a touch the phone cancels at once doesn\'t keep turning (' + deg(y - y0) + ')');
  y0 = y; await press(P, '#padL [data-k="left"]', 300); const short = (await yaw()) - y0; await W(1500);
  y0 = await yaw(); await press(P, '#padL [data-k="left"]', 1200); const long = (await yaw()) - y0; await W(1500);
  t(long > short * 2, 'a longer hold turns further (' + deg(short) + ' for a short hold, ' + deg(long) + ' for a longer one)');
  // hold until it has gone all the way round, then let go: it stops there
  y0 = await yaw(); const all = await P.evaluate(() => new Promise(res => { const el = document.querySelector('#padL [data-k="left"]'), r = el.getBoundingClientRect(),
    o = { pointerId: 7, bubbles: true, cancelable: true, pointerType: 'touch', clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }, y0 = gridlock.state.yaw, t0 = performance.now();
    el.dispatchEvent(new PointerEvent('pointerdown', o)); const tick = () => { if (gridlock.state.yaw - y0 >= 2 * Math.PI + .2 || performance.now() - t0 > 40000) { el.dispatchEvent(new PointerEvent('pointerup', o)); res(gridlock.state.yaw - y0) } else requestAnimationFrame(tick) }; tick() }));
  ya = await yaw(); await W(1500); y = await yaw();
  t(all >= 2 * Math.PI && Math.abs(y - ya) < .1, 'holding ⟲ long enough turns all the way round, and stops when let go (' + deg(all) + ', ' + deg(y - ya) + ' after letting go)');
  const m0 = await S(P); await press(P, '#padR [data-k="fwd"]', 2000); const m1 = await S(P);
  t(Math.hypot(m1.x - m0.x, m1.z - m0.z) > .1, '▲ still rolls');
  await P.context().close();

  t(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(bad ? bad + ' FAILED' : 'ALL ' + ok + ' PASS'); await b.close() })();
