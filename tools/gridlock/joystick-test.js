// GRIDLOCK on a phone: the joystick appears wherever you put your thumb in the lower part of the screen (like VYRO).
// Up rolls (further up = faster), down backs up, sideways turns. Split screen gives each player one in their own half.
// Pause → Touch style → Buttons brings back ▲ ▼ ⟲ ⟳. Run: python3 -m http.server 8765 (repo root), then
// node tools/gridlock/joystick-test.js
const { chromium, devices } = require('playwright');
const U = 'http://127.0.0.1:8765/games/gridlock/index.html';
let ok = 0, bad = 0; const t = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? ok++ : bad++ }, W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const errs = [];
  const open = async (dev, settings) => {
    const c = await b.newContext({ ...dev, serviceWorkers: 'block' }); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await c.addInitScript(s => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', 1); localStorage.setItem('gridlock-settings', JSON.stringify(s)) }, settings);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(U); await p.waitForSelector('[data-lv]'); await W(600); return p };
  const S = p => p.evaluate(() => gridlock.state);
  const vis = (p, id) => p.evaluate(i => { const e = document.getElementById(i); return !!e && getComputedStyle(e).display !== 'none' }, id);
  const drag = async (p, x, y, dx, dy, ms) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y + dy, { steps: 5 }); await W(ms); };
  const still = async p => { await p.evaluate(() => { if (!window.__home) { const s = gridlock.state; window.__home = { x: s.x, z: s.z, yaw: s.yaw } } gridlock.__setP(0, Object.assign({ speed: 0, turnV: 0 }, window.__home)) }); };

  // ---------- one player on a phone ----------
  const p = await open(devices['iPhone 13'], { sound: false, music: false, pad: null, ai: false, chat: true });
  await p.evaluate(() => document.querySelector('[data-lv="0"]').click()); await W(1500);
  t(await vis(p, 'stickZone') && !(await vis(p, 'padL')) && !(await vis(p, 'padR')), 'a phone gets the joystick, not the ▲ ▼ ⟲ ⟳ buttons');
  t(!(await vis(p, 'stickZone2')), 'only one joystick for one player');
  t(/thumb/i.test(await p.textContent('#hint')), 'the first hint explains the joystick');
  const vw = await p.evaluate(() => innerWidth), vh = await p.evaluate(() => innerHeight);
  // put the thumb down on the right, low: the joystick appears right there
  const x1 = vw * .72, y1 = vh * .8;
  await still(p); const y0 = (await S(p)).yaw;
  await drag(p, x1, y1, 0, -55, 1500);
  const at = await p.evaluate(() => { const r = document.querySelector('#stickZone .stick').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, on: document.querySelector('#stickZone .stick').classList.contains('on') } });
  t(Math.abs(at.x - x1) < 4 && Math.abs(at.y - y1) < 4 && at.on, `the joystick appears where the thumb went down (${Math.round(at.x)},${Math.round(at.y)})`);
  const s1 = await S(p);
  t(s1.speed > 3, `dragging up rolls the ball forward (speed ${s1.speed.toFixed(1)})`);
  t(Math.abs(s1.yaw - y0) < .05, 'straight up does not turn');
  await p.mouse.up(); await W(100);
  t(!(await p.evaluate(() => document.querySelector('#stickZone .stick').classList.contains('on'))), 'letting go hides the joystick knob');
  // a small push rolls slower than a big one
  await still(p); await drag(p, vw * .3, vh * .75, 0, -26, 2500); const small = (await S(p)).speed; await p.mouse.up();
  await still(p); await drag(p, vw * .3, vh * .75, 0, -60, 2500); const big = (await S(p)).speed; await p.mouse.up();
  t(small > .5 && small < big - 1, `a small push is slower than a big push (${small.toFixed(1)} < ${big.toFixed(1)})`);
  // somewhere else on the left: sideways turns
  await still(p); const ya = (await S(p)).yaw; await drag(p, vw * .2, vh * .9, 55, 0, 800); const yb = (await S(p)).yaw; await p.mouse.up();
  t(yb < ya - .5, 'dragging right turns the ball right');
  await still(p); const yc = (await S(p)).yaw; await drag(p, vw * .5, vh * .7, -55, 0, 800); const yd = (await S(p)).yaw; await p.mouse.up();
  t(yd > yc + .5, 'dragging left turns the ball left');
  await still(p); await p.evaluate(() => gridlock.__setP(0, { yaw: window.__home.yaw + Math.PI })); await drag(p, vw * .5, vh * .7, 0, 55, 1200); const back = (await S(p)).speed; await p.mouse.up();
  t(back < -1, `dragging down backs up (speed ${back.toFixed(1)})`);
  // the top of the screen still looks around
  await still(p); const l0 = (await S(p)).lookYaw; await drag(p, vw * .5, vh * .25, 80, 0, 100); const l1 = (await S(p)).lookYaw; await p.mouse.up();
  t(Math.abs(l1 - l0) > .2, 'swiping the top of the screen still looks around');
  // jump goes to the right side
  t(await p.evaluate(() => { const e = document.getElementById('padJ'), cs = getComputedStyle(e); return cs.right === '16px' && cs.left === 'auto' }), 'the ⤒ jump button sits on the right');
  // buttons instead
  await p.evaluate(() => document.getElementById('pauseBtn') ? document.getElementById('pauseBtn').click() : null); await W(300);
  if (!(await p.evaluate(() => document.getElementById('pause').classList.contains('show')))) await p.keyboard.press('Escape');
  await W(300);
  t(await vis(p, 'touchKind') && await p.inputValue('#setTouch') === 'stick', 'the pause menu has Touch style, set to Joystick');
  await p.selectOption('#setTouch', 'buttons'); await W(200);
  t(await vis(p, 'padL') && await vis(p, 'padR') && !(await vis(p, 'stickZone')), 'Touch style → Buttons brings back ▲ ▼ ⟲ ⟳');
  t(await p.evaluate(() => JSON.parse(localStorage.getItem('gridlock-settings')).touch) === 'buttons', 'the choice is saved');
  await p.selectOption('#setTouch', 'stick'); await W(200);
  t(await vis(p, 'stickZone') && !(await vis(p, 'padL')), 'and back to the joystick');

  // ---------- split screen on a phone held sideways ----------
  const s = await open(devices['iPhone 13 landscape'], { sound: false, music: false, pad: null, ai: false, chat: true });
  await s.click('#mpBtn'); await s.click('[data-mode="together"]'); await W(300); await s.click('#splitBtn'); await W(6000);
  const sp = await s.evaluate(() => gridlock.__split());
  t(sp.on && await vis(s, 'stickZone') && await vis(s, 'stickZone2'), 'split screen: two joysticks, one for each player');
  const sw = await s.evaluate(() => innerWidth), sh = await s.evaluate(() => innerHeight);
  await s.evaluate(() => { gridlock.__setP(0, { speed: 0, turnV: 0 }); gridlock.__setP(1, { speed: 0, turnV: 0 }) });
  const p1 = sp.lr ? [sw * .25, sh * .8] : [sw * .5, sh * .4], p2 = sp.lr ? [sw * .75, sh * .8] : [sw * .5, sh * .9];
  await drag(s, p1[0], p1[1], 0, -50, 1200); let q = (await s.evaluate(() => gridlock.__split())).p; await s.mouse.up();
  t(q[0].speed > 2 && Math.abs(q[1].speed) < .3, 'Player 1\'s joystick moves only Player 1');
  await s.evaluate(() => { gridlock.__setP(0, { speed: 0, turnV: 0 }); gridlock.__setP(1, { speed: 0, turnV: 0 }) });
  await drag(s, p2[0], p2[1], 0, -50, 1200); q = (await s.evaluate(() => gridlock.__split())).p; await s.mouse.up();
  t(q[1].speed > 2 && Math.abs(q[0].speed) < .3, 'Player 2\'s joystick moves only Player 2');

  // ---------- a computer: no joystick ----------
  const d = await open({ viewport: { width: 1280, height: 800 } }, { sound: false, music: false, pad: null, ai: false, chat: true });
  await d.evaluate(() => document.querySelector('[data-lv="0"]').click()); await W(1200);
  t(!(await vis(d, 'stickZone')), 'a computer with a mouse gets no joystick (keyboard instead)');

  t(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(bad ? bad + ' FAILED, ' + ok + ' passed' : 'ALL ' + ok + ' PASS'); process.exit(bad ? 1 : 0);
})();
