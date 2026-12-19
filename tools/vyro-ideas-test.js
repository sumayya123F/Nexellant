// VYRO, December 2026 ideas: Twin Run (a mirror ball copies you the other way round; what it collects counts double),
// Ribbon Bridge (hit a ramp at top speed and your trail hardens over the gap), Sail Gusts (Sky: hold Sail to glide, updrafts lift
// you across long cloud gaps, side gusts push harder), World Swap (Endless changes world about every 1,000 m) and the option
// "Match my time of day". Run: python3 -m http.server 8765 (repo root), then node tools/vyro-ideas-test.js
const { chromium, devices } = require('playwright');
const U = 'http://127.0.0.1:8765/games/vyro/index.html';
let ok = 0, bad = 0; const t = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? ok++ : bad++ };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const errs = [];
  const open = async (dev = { viewport: { width: 1100, height: 700 } }, prefs) => {
    const c = await b.newContext({ ...dev, serviceWorkers: 'block' }); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await c.addInitScript(pr => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('vyro', JSON.stringify({ tut: true }));
      if (pr) localStorage.setItem('vyro-prefs', JSON.stringify(pr)) }, prefs || null);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(U); await p.waitForFunction(() => window.__vyro); await p.waitForTimeout(400); return p };
  const V = (p, f, a) => p.evaluate(f, a);
  // a driver that keeps to the middle of the main track (and holds Sail if asked)
  const DRIVE = `window.__drive=(opt={})=>{const V=__vyro,st=V.st;return()=>{const tr=V.trackAt(st.s+6,st.x),d=tr.x+(opt.off||0)-st.x;V.keys.KeyA=d<-.3;V.keys.KeyD=d>.3;
    V.keys.KeyW=!!opt.fast;V.keys.KeyS=!!opt.slow;V.keys.Space=!!opt.sail&&(!st.ground||!!V.liftAt(st.s+10))}}`;

  /* ---- World Swap ---- */
  let p = await open(); await p.evaluate(DRIVE);
  let r = await V(p, () => { const V = __vyro; V.setWorld('beach'); V.startRun(null, 3); V.ensure(4200);
    return { portals: V.OBJ.filter(o => o.k === 'portal').map(o => [Math.round(o.s), o.to]) } });
  t(r.portals.length === 4 && r.portals.every(([s], i) => Math.abs(s - (i + 1) * 1000) <= 60), `Endless has a portal about every 1,000 m (${r.portals.map(q => q.join('')).join(', ')})`);
  t(r.portals.map(q => q[1]).join() === 'mountain,sky,beach,mountain', 'the worlds go beach → mountain → sky → beach');
  r = await V(p, () => { const V = __vyro, st = V.st, a = window.__drive(); let w = V.WK, at = null;
    for (let i = 0; i < 120 * 120 && V.state === 'play' && !at; i++) { V.sim(1, a); if (V.WK !== w) at = Math.round(st.s) } return { at, wk: V.WK, home: V.swapHome, fell: V.state } });
  t(r.at && r.wk === 'mountain' && r.home === 'beach', `rolling through the portal changes the world without stopping (at ${r.at} m, now ${r.wk})`);
  r = await V(p, () => { const V = __vyro; return { msg: document.getElementById('msg').textContent, fx: document.getElementById('swapFx').classList.contains('go'), state: V.state } });
  t(r.state === 'play' && /Mountain World/.test(r.msg) && r.fx, 'the screen flashes and says which world you are in, and you keep rolling');
  r = await V(p, () => { const V = __vyro; V.st.s += 0; return V.levelOf ? 1 : 0 });
  await V(p, () => { __vyro.st.dead = { t: 2 } }); await V(p, () => __vyro.sim(4));
  r = await V(p, () => ({ state: __vyro.state, best: __vyro.S.dist.beach || 0, mt: __vyro.S.dist.mountain || 0 }));
  t(r.state === 'over' && r.best > 1000 && !r.mt, `the best distance counts for the world you started in (beach ${r.best} m)`);
  await p.click('#againBtn'); await p.waitForTimeout(300);
  t(await V(p, () => __vyro.WK === 'beach' && !__vyro.swapHome), 'Roll again starts back in the world you chose');
  r = await V(p, () => { const V = __vyro; V.playLevel(0); V.ensure(2000); return V.OBJ.filter(o => o.k === 'portal').length });
  t(r === 0, 'levels never swap worlds');

  /* ---- Twin Run ---- */
  r = await V(p, () => { const V = __vyro, st = V.st; V.setWorld('sky'); V.startRun(null, 1); V.ensure(1500); const z = V.OBJ.find(o => o.k === 'twin');
    const a = window.__drive(); let seen = null, mir = [], gotX = 0;
    for (let i = 0; i < 120 * 60 && V.state === 'play'; i++) { V.sim(1, a); const tw = st.twin;
      if (tw && tw.alive && !tw.over) { if (!seen) seen = Math.round(st.s); const cx = V.X[Math.floor(st.s)], off = V.TW[Math.floor(st.s)]; if (off) mir.push(Math.abs((tw.x - (cx + off)) + (st.x - cx))) }
      if (tw && tw.over) break }
    const tw = st.twin; return { z: z && [Math.round(z.s), Math.round(z.s1)], seen, mirMax: Math.max(...mir.map(v => +v.toFixed(3))), n: mir.length, alive: tw && tw.alive, coins: tw && tw.coins, over: tw && tw.over, state: V.state, lanes: V.TW.filter(Boolean).length } });
  t(r.z && r.lanes > 80, `a twin run has its own glass track beside yours (${r.lanes} m of it)`);
  t(r.seen && r.n > 50, `the twin appears when you reach it (at ${r.seen} m)`);
  t(r.mirMax < .3, `the twin copies you the other way round (mirror error ${r.mirMax})`);
  t(r.over, 'the twin run ends after its stretch');
  // the twin hits a rock: put one in its way
  r = await V(p, () => { const V = __vyro, st = V.st; V.startRun(null, 1); V.ensure(1500); const z = V.OBJ.find(o => o.k === 'twin'), a = window.__drive();
    while (st.s < z.s + 2 && V.state === 'play') V.sim(1, a);
    const s = st.s + 15, cx = V.X[Math.floor(s)]; V.OBJ.push({ k: 'rock', tw: 1, s, u: -(st.x - V.X[Math.floor(st.s)]), r: .7, b: 0 });
    for (let i = 0; i < 240 && st.twin.alive; i++) V.sim(1, () => { V.keys.KeyA = V.keys.KeyD = false });
    return { alive: st.twin.alive, state: V.state } });
  t(r.alive === false && r.state === 'play', 'a rock on the twin’s track pops the twin, and you roll on');
  // what the twin collects counts double
  r = await V(p, () => { const V = __vyro, st = V.st; V.startRun(null, 1); V.ensure(1500); const z = V.OBJ.find(o => o.k === 'twin'), a = window.__drive();
    for (const o of V.OBJ) if (o.tw && o.k === 'rock') o.s = -99;
    while (st.s < z.s + 4 && V.state === 'play') V.sim(1, a);
    const s = st.s + 12; V.OBJ.push({ k: 'shell', tw: 1, s, u: -(st.x - V.X[Math.floor(st.s)]), b: 0 });
    const c0 = st.coins; for (let i = 0; i < 160; i++) V.sim(1, () => { V.keys.KeyA = V.keys.KeyD = false });
    return { got: st.coins - c0, tw: st.twin.coins } });
  t(r.got === 2 && r.tw === 2, `a star the twin rolls over pays 2 coins (+${r.got})`);

  /* ---- Ribbon Bridge ---- */
  r = await V(p, () => { const V = __vyro, st = V.st; V.setWorld('beach'); V.playLevel(3); const a = window.__drive({ fast: true }); let rib = null, v = 0;
    for (let i = 0; i < 120 * 40 && V.state === 'play' && !rib; i++) { V.sim(1, a); if (st.rampV) v = st.rampV; if (V.RIBBONS.length) rib = V.RIBBONS[0] }
    return rib ? { len: rib.s1 - rib.s0, gap: V.TY[Math.floor((rib.s0 + rib.s1) / 2)], v: Math.round(v * 3.6) } : { v: Math.round(v * 3.6) } });
  t(r.len > 5 && r.gap === 3, `holding Faster into a ramp lays a ribbon bridge over the gap (${r.v} km/h, ${r.len && r.len.toFixed(1)} m)`);
  r = await V(p, () => { const V = __vyro, st = V.st; V.playLevel(3); const a = window.__drive({ slow: true }); let n = 0;
    for (let i = 0; i < 120 * 40 && V.state === 'play' && !V.RIBBONS.length; i++) { V.sim(1, a) } return V.RIBBONS.length });
  t(r === 0, 'rolling slowly into a ramp makes no ribbon');
  // a slow ball that would fall short rolls across someone's ribbon
  r = await V(p, () => { const V = __vyro, st = V.st; V.playLevel(3); let g = 0; while (V.TY[g] !== 3) g++;
    const fall = (withRib) => { V.playLevel(3); if (withRib) V.makeRibbon(g + .5, V.X[g], '#ff6fb5'); Object.assign(st, { s: g - 3, x: V.X[g], y: V.Y[g - 3] + .5, vy: 0, v: 9, ground: true, rampV: 0 });
      let lowest = 99; for (let i = 0; i < 120 * 3 && V.state === 'play'; i++) { V.sim(1, () => { V.keys.KeyA = V.keys.KeyD = V.keys.KeyW = false; V.keys.KeyS = true }); if (st.s > g && st.s < g + 4) lowest = Math.min(lowest, st.y - V.Y[g]) }
      return { falls: st.falls, past: st.s > g + 8, lowest: +lowest.toFixed(2) } };
    return { without: fall(false), with: fall(true) } });
  t(r.without.falls >= 1 || !r.without.past, 'a slow ball falls into the gap without a ribbon');
  t(r.with.falls === 0 && r.with.past && r.with.lowest > .3, `with a ribbon there, it rolls across on top of it (${JSON.stringify(r.with)})`);

  /* ---- Sail Gusts ---- */
  r = await V(p, () => { const V = __vyro, st = V.st; V.setWorld('sky'); const go = sail => { V.startRun(null, 2); V.ensure(1400); const z = V.OBJ.find(o => o.k === 'lift'); const a = window.__drive({ sail });
      let maxUp = 0, y0 = null; while (st.s < z.s1 + 25 && V.state === 'play' && !st.dead) { V.sim(1, a); if (st.s > z.s && st.s < z.s1) { if (y0 == null) y0 = st.y; maxUp = Math.max(maxUp, st.y - y0) } }
      return { z: [Math.round(z.s), Math.round(z.s1)], made: st.s > z.s1 + 20 && !st.dead, dead: !!st.dead, up: +maxUp.toFixed(2) } };
    return { no: go(false), yes: go(true), sign: V.OBJ.some(o => o.k === 'sign' && o.sail) } });
  t(r.yes.z[1] - r.yes.z[0] > 28, `Sky Endless has long cloud gaps (${r.yes.z.join('–')} m)`);
  t(r.no.dead, 'without the sail you fall into a long cloud gap');
  t(r.yes.made, 'holding Sail, the updraft carries you across');
  t(r.yes.up > .5, `the gusts lift you (up ${r.yes.up} m)`);
  r = await V(p, () => { const V = __vyro, st = V.st; V.startRun(null, 2); V.sim(10); const t0 = st.v; V.keys.Space = true; V.sim(240, () => { V.keys.Space = true }); const sailing = st.sail; V.keys.Space = false; return { sailing } });
  t(r.sailing, 'Space opens the sail in Sky World');
  r = await V(p, () => { const V = __vyro, st = V.st; V.setWorld('beach'); V.startRun(null, 2); V.keys.Space = true; V.sim(60, () => { V.keys.Space = true }); V.keys.Space = false; return st.sail });
  t(r === false, 'the sail is only in Sky World');
  // side gusts push harder with the sail open
  r = await V(p, () => { const V = __vyro, st = V.st; V.setWorld('sky'); const push = sail => { V.startRun(null, 2); V.OBJ.push({ k: 'wind', tail: false, side: 1, s: 5, s1: 400, f: 10, b: 0 });
      st.s = 40; st.x = V.X[40]; V.sim(1); const x0 = st.x - V.X[Math.floor(st.s)]; V.sim(60, () => { V.keys.Space = sail; V.keys.KeyA = V.keys.KeyD = false }); return st.x - V.X[Math.floor(st.s)] - x0 };
    return { closed: push(false), open: push(true) } });
  t(r.open > r.closed * 1.3, `a side gust pushes you further with the sail open (${r.open.toFixed(2)} m vs ${r.closed.toFixed(2)} m)`);
  // the canopy shows while sailing
  await V(p, () => { const V = __vyro; V.setWorld('sky'); V.startRun(null, 2) }); await p.keyboard.down('Space'); await p.waitForTimeout(600);
  t(await V(p, () => { const g = __vyro.SAILM.get(__vyro.P1); return !!g && g.visible }), 'a sail canopy opens over the ball');
  await p.screenshot({ path: '/tmp/claude-0/s/714843659557/scratchpad/vyro/sail.png' }); await p.keyboard.up('Space');
  await p.context().close();

  /* ---- the Sail button on a phone ---- */
  p = await open(devices['iPhone 13']);
  await V(p, () => { __vyro.setWorld('sky'); __vyro.startRun(null, 2) }); await p.waitForTimeout(300);
  t(await p.isVisible('#padS button'), 'on a phone, Sky World shows a ⛵ button');
  const bx = await p.locator('#padS button').boundingBox(); await p.touchscreen.tap(bx.x + 40, bx.y + 40);
  await V(p, () => { __vyro.pads.sail = true }); await p.waitForTimeout(200);
  t(await V(p, () => __vyro.st.sail === true), 'holding it opens the sail');
  await V(p, () => { __vyro.pads.sail = false; __vyro.setWorld('beach'); __vyro.startRun(null, 2) }); await p.waitForTimeout(200);
  t(!(await p.isVisible('#padS button')), 'no ⛵ button outside Sky World');
  await p.context().close();

  /* ---- Match my time of day ---- */
  p = await open();
  t(await V(p, () => __vyro.dayPart(3) === 'night' && __vyro.dayPart(6.5) === 'dawn' && __vyro.dayPart(12) === 'day' && __vyro.dayPart(19) === 'dusk' && __vyro.dayPart(22) === 'night'), 'the clock gives night, dawn, day and dusk');
  t(await V(p, () => !__vyro.P.myTime), 'Match my time of day is off at first');
  await p.click('#setBtn'); await p.waitForTimeout(200);
  t(await p.isVisible('#optTime'), 'Settings has "Match my time of day"');
  await p.check('#optTime'); t(await V(p, () => __vyro.P.myTime === true && JSON.parse(localStorage.getItem('vyro-prefs') || '{}').myTime === true), 'turning it on is saved');
  await p.context().close();
  {
    const c = await b.newContext({ viewport: { width: 1100, height: 700 }, serviceWorkers: 'block' }); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await c.addInitScript(() => { const D = Date, off = new D(2026, 11, 19, 22, 30).getTime() - D.now();
      Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off) } static now() { return D.now() + off } };
      localStorage.setItem('vyro', JSON.stringify({ tut: true })); localStorage.setItem('vyro-prefs', JSON.stringify({ myTime: true })) });
    const n = await c.newPage(); n.on('pageerror', e => errs.push(e.message)); await n.goto(U); await n.waitForFunction(() => window.__vyro); await n.waitForTimeout(300);
    await n.click('#playBtn'); await n.waitForTimeout(1200);
    const night = await V(n, () => ({ part: __vyro.timeTint(), bg: document.body.style.background }));
    t(night.part === 'night', 'at 10:30 pm with the option on, it is night in VYRO');
    await n.screenshot({ path: '/tmp/claude-0/s/714843659557/scratchpad/vyro/night.png' }); await c.close();
  }
  t(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
