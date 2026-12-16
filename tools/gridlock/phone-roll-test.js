// GRIDLOCK: the top row fits phone screens (theme button visible and tappable), and other players' balls roll the
// right way (forwards and backwards). Run: python3 -m http.server 8765 (repo root), then node tools/gridlock/phone-roll-test.js
const { chromium } = require('playwright');
const U = 'http://127.0.0.1:8765/games/gridlock/index.html';
let ok = 0, bad = 0; const t = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? ok++ : bad++ }, W = ms => new Promise(r => setTimeout(r, ms));
// rotate v by quaternion [x,y,z,w]
const rot = ([x, y, z, w], [vx, vy, vz]) => { const ix = w * vx + y * vz - z * vy, iy = w * vy + z * vx - x * vz, iz = w * vz + x * vy - y * vx, iw = -x * vx - y * vy - z * vz;
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x] };
const inv = ([x, y, z, w]) => [-x, -y, -z, w];
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const errs = [];
  // ---------- the top row on phones ----------
  for (const w of [320, 360, 390, 430]) for (const theme of ['dark', 'light']) {
    const c = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await c.addInitScript(th => localStorage.setItem('nexellant-theme', th), theme); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(U); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => { const e = document.getElementById('themeBtn').getBoundingClientRect(), top = document.elementFromPoint(e.left + e.width / 2, e.top + e.height / 2);
      return { iw: innerWidth, sw: document.documentElement.scrollWidth, right: e.right, hit: !!(top && top.closest('#themeBtn')) } });
    t(r.iw === w && r.sw <= w, `${w}px ${theme}: the page fits the screen (no sideways scroll, no zooming out)`);
    t(r.right <= w && r.hit, `${w}px ${theme}: the theme button is fully on screen and not covered`);
    if (w === 390) { const before = await p.evaluate(() => document.body.classList.contains('light')); await p.tap('#themeBtn'); await p.waitForTimeout(200);
      t(await p.evaluate(() => document.body.classList.contains('light')) !== before, `390px ${theme}: tapping it switches the theme`) }
    await c.close() }
  const c = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }); const p = await c.newPage(); await p.goto(U); await p.waitForTimeout(1200);
  t(/Light|Dark/.test(await p.textContent('#themeBtn')), 'on a computer the theme button still says Light or Dark'); await c.close();

  // ---------- other players' balls roll the right way ----------
  const c2 = await b.newContext({ serviceWorkers: 'block', viewport: { width: 900, height: 640 } }); await c2.route(/supabase|cdnjs/, r => r.abort());
  await c2.addInitScript(() => { if (localStorage.getItem('init')) return; localStorage.setItem('init', 1); localStorage.setItem('gridlock-settings', JSON.stringify({ sound: false, music: false, pad: false, ai: false, chat: true })) });
  const P = []; for (const nm of ['Ana', 'Ben']) { const q = await c2.newPage(); q.on('pageerror', e => errs.push(nm + ': ' + e.message)); await q.goto(U + '?net=local'); await q.waitForSelector('[data-lv]');
    await q.click('#mpBtn'); await q.click('[data-mode="together"]'); await q.fill('#nameIn', nm); P.push(q) }
  const [A, B] = P, M = q => q.evaluate(() => window.gridlock.state.mp);
  await A.click('#createBtn'); await W(1500); await B.fill('#codeIn', (await M(A)).room); await B.click('#joinBtn'); await W(2500);
  await A.click('#readyBtn'); await B.click('#readyBtn'); await W(1500); await A.click('#startBtn'); await W(5000);
  t((await M(B)).match, 'a two-player game starts');
  for (const [label, sp] of [['forwards', 4], ['backwards', -2.5]]) {
    await A.evaluate(s => gridlock.__set({ speed: s }), sp); await W(700);
    const a = (await M(B)).peers[0]; await W(250); const z = (await M(B)).peers[0];
    const mx = z.x - a.x, mz = z.z - a.z, d = Math.hypot(mx, mz);
    const top = rot(z.q, rot(inv(a.q), [0, 1, 0]));   // where the point that was on top has turned to
    const along = (top[0] * mx + top[2] * mz) / (d || 1);
    t(d > .05 && along > 0, `Ana rolling ${label}: on Ben's screen her ball turns the way it moves (moved ${d.toFixed(2)} m, top of the ball went ${along > 0 ? 'with' : 'against'} it)`);
    await A.evaluate(() => gridlock.__set({ speed: 0 })); await W(400) }
  t(!errs.length, 'no page errors ' + errs.join(' | ')); await b.close(); console.log(bad ? bad + ' FAILED, ' + ok + ' passed' : 'ALL ' + ok + ' PASS'); process.exit(bad ? 1 : 0) })();
