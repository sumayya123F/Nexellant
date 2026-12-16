// Calls: the other players' small game screens in GRIDLOCK
// (pc + phone + sideways phone): they start on the left, never cover the map, the coins or the buttons, and ⇄ is remembered.
// Needs the site served on 8765 (python3 -m http.server 8765). Run: NODE_PATH=$(npm root -g) node tools/calls/screens-test.js
const { chromium } = require('playwright'); const SHOTS = process.env.SHOTS || require('os').tmpdir();
let pass = 0, fail = 0; const t = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++ };
const hit = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [vw, vh, tag] of [[1280, 720, 'pc'], [390, 844, 'phone'], [844, 390, 'phone-sideways']]) {
    const ctx = await b.newContext({ viewport: { width: vw, height: vh }, hasTouch: tag !== 'pc' }); const p = await ctx.newPage();
    await p.route(/cdnjs/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8765/games/gridlock/index.html'); await p.waitForSelector('[data-lv]'); await p.waitForTimeout(400);
    await p.click('[data-lv]'); await p.waitForTimeout(1500);
    const measure = () => p.evaluate(() => { const R = e => { if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const x = e.getBoundingClientRect(); return x.width ? { l: x.left, t: x.top, r: x.right, b: x.bottom } : null };
      return { ms: R(document.querySelector('.nx-ms')), map: R(document.querySelector('#miniMap')), side: (document.querySelector('.nx-ms') || {}).dataset?.side,
        ui: [...document.querySelectorAll('.hud>*, .hud button, .pad button, button.ctl, #touch button, .pill')].filter(e => !e.closest('.nx-ms')).map(e => ({ n: e.id || e.className, r: R(e) })).filter(x => x.r) } });
    const check = async (what) => { await p.waitForTimeout(400); await p.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.nx-ms')).map(a => a.finished.catch(() => {}))));   // the slide-in has finished
 const m = await measure();
      t(!!m.ms, `${tag} ${what}: the small screens show`);
      t(!hit(m.ms, m.map), `${tag} ${what}: they don't cover the map`);
      const over = m.ui.filter(x => hit(m.ms, x.r)).map(x => x.n); t(!over.length, `${tag} ${what}: they don't cover the game's buttons or coins ${over.join(' ')}`);
      t(m.ms && m.ms.r <= vw && m.ms.b <= vh, `${tag} ${what}: they stay on the screen`); return m };
    await p.evaluate(async () => (await import('/nx/meetcall.js')).__test.screens([{ c: 'AAAA', n: 'Ann', key: 'k1', at: 1, v: 0 }, { c: 'BBBB', n: 'Ben', key: 'k2', at: 1, v: 0 }]));
    let m = await check('2 players'); t(m.side === 'left', `${tag}: they start on the left`);
    await p.screenshot({ path: require('path').join(SHOTS, `screens-${tag}-left.png`) });
    await p.evaluate(async () => (await import('/nx/meetcall.js')).__test.screens([]));
    await check('waiting for the others'); await p.screenshot({ path: require('path').join(SHOTS, `screens-${tag}-wait.png`) });
    await p.click('.nx-ms [data-m=side]'); m = await check('moved to the right with ⇄'); t(await p.evaluate(() => localStorage.getItem('nx-ms-side')) === 'right' && (m.side === 'right' || tag === 'phone-sideways'), `${tag}: ⇄ moves them to the right${tag === 'phone-sideways' ? ' (chosen; on a sideways phone there is no room under the map, so they stay left for now)' : ''}`);
    await p.screenshot({ path: require('path').join(SHOTS, `screens-${tag}-right.png`) });
    await p.reload(); await p.waitForSelector('[data-lv]'); await p.click('[data-lv]'); await p.waitForTimeout(1200);
    await p.evaluate(async () => (await import('/nx/meetcall.js')).__test.screens([]));
    m = await check('after reload'); t(await p.evaluate(() => localStorage.getItem('nx-ms-side')) === 'right', `${tag}: the chosen side is remembered`);
    await p.evaluate(() => localStorage.removeItem('nx-ms-side'));
    t(!errs.length, `${tag}: no page errors ${errs.join(' | ').slice(0, 200)}`); await ctx.close() }
  await b.close(); console.log(fail ? `${fail} FAILED, ${pass} passed` : `ALL ${pass} PASS`); process.exit(fail ? 1 : 0) })();
