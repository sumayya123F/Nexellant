// Boat Simulation on a computer and a phone: the war is gone, three.js comes from the site, AI boats and whales,
// weather, fishing, the fish book, the shop and saving, then the touch controls.
// Run with a static server on the site folder:  python3 -m http.server 8765  then  node tools/boat-test.js
const { chromium, devices } = require('playwright');
const U = 'http://127.0.0.1:8765/games/boat-simulation/index.html';
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [];
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1200, height: 800 } });
  const outside = [];
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { outside.push(r.request().url()); r.abort() });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('desktop: ' + e.message));
  await p.addInitScript(() => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', 1); localStorage.removeItem('boat-sim'); localStorage.setItem('nexellant-coins', '0') } });
  await p.goto(U); await p.waitForFunction(() => window.__dbg); await p.waitForTimeout(500);
  const D = f => p.evaluate(f);
  ok(await D(() => typeof THREE !== 'undefined' && THREE.REVISION === '128'), 'three.js r128 loads from the site');
  ok(!outside.some(u => /cdnjs|peerjs/.test(u)), 'nothing is loaded from cdnjs or PeerJS');
  const txt = await p.textContent('#start');
  ok(!/war/i.test(await p.textContent('#s-weather')) && !/warship/i.test(txt), 'no War weather and no warship');
  ok(!/cannon|machine gun/i.test(await p.textContent('#hint')), 'no weapons in the help line');
  ok((await p.textContent('#s-style')).includes('🔒 Ferry'), 'shop boats show a lock on the start screen');
  await p.click('#s-style button:has-text("Kayak")');
  ok(!(await p.isHidden('#shop')), 'tapping a locked boat opens the shop');
  ok((await p.textContent('#shop-body')).includes('need 40 more'), 'the shop says how many more coins you need');
  await p.click('#shop-close');
  await p.click('#play'); await p.waitForTimeout(300);
  await p.keyboard.down('w'); await p.waitForTimeout(1500); await p.keyboard.up('w');
  ok(await D(() => __dbg.B.v) > 1, 'W drives the boat');
  await D(() => { __dbg.B.v = 0 });
  // the living sea
  await p.waitForTimeout(800);
  const kinds = await D(() => { const k = {}; for (const s of __dbg.gather(__dbg.B.x, __dbg.B.z, 3)) for (const r of __dbg.routesAt(s)) k[r.kind] = 1; return Object.keys(k).sort().join(',') });
  ok(kinds === 'ferry,fisher,jetski,kayak', 'ferries, fishing boats, jet skis and kayaks sail around the islands (' + kinds + ')');
  ok(await D(() => __dbg.traffic.size) > 0, 'AI boats near you are on the water');
  ok(await D(() => { const t = Date.now() / 1000; for (const s of __dbg.gather(0, 0, 3)) for (const r of __dbg.routesAt(s)) { const a = __dbg.routeAt(r, t), b = __dbg.routeAt(r, t); if (a.x !== b.x || a.z !== b.z) return false } return true }), 'AI boats follow the clock (the same place for everyone)');
  ok(await D(() => { for (const o of __dbg.traffic.values()) if (o.g.userData.decals && o.g.userData.decals.length) return false; return true }), 'AI boats have no stickers or names');
  ok(await D(() => { for (const s of __dbg.gather(__dbg.B.x, __dbg.B.z, 3)) for (const r of __dbg.routesAt(s)) if (r.kind === 'ferry') { const q = __dbg.routeAt(r, 0); if (__dbg.distTo(__dbg.gather(q.x, q.z, 1), q.x, q.z) < 10) return false } return true }), 'ferries dock beside the islands, not on them');
  ok(await D(() => { const D = __dbg; for (let r = 400; r < 6000; r += 50) for (let a = 0; a < 6.28; a += .5) { const x = Math.cos(a) * r, z = Math.sin(a) * r; if (D.distTo(D.gather(x, z, 2), x, z) > 600) { const bx = D.B.x, bz = D.B.z; D.B.x = x; D.B.z = z; const w = D.whaleSpawn(); D.B.x = bx; D.B.z = bz; return w } } return false }), 'whales appear in the deep ocean');
  ok(await D(() => { const D = __dbg, n = D.wild.whales.length; return !D.whaleSpawn() && D.wild.whales.length === n }) , 'no whales close to the islands');
  // weather still works
  for (const w of ['Rain', 'Storm', 'Fog', 'Snow', 'Clear']) { await p.keyboard.press('Tab'); await p.click('#p-tabs button:has-text("Weather")'); await p.click(`#p-weather button:has-text("${w}")`); await p.keyboard.press('Tab'); await p.waitForTimeout(300) }
  ok(await D(() => __dbg.S.weather) === 'clear', 'every weather can be picked and the game keeps running');
  await p.keyboard.press('Tab'); await p.click('#p-tabs button:has-text("Boat")'); await p.keyboard.press('Tab');
  // fishing
  // driving fast: cannot cast
  await D(() => { __dbg.B.v = 10 }); await p.keyboard.press('f');
  ok(await D(() => __dbg.FG.state) === 'idle', 'no casting while the boat is moving');
  ok((await p.textContent('#status')).includes('Slow down'), 'it tells you to slow down');
  await D(() => { __dbg.B.v = 0 });
  await p.keyboard.press('f'); await p.waitForTimeout(800);
  ok(await D(() => __dbg.FG.state) === 'wait', 'F casts the line and waits for a bite');
  ok(await D(() => __dbg.FG.bob.visible), 'the float is in the water');
  await p.keyboard.press('f');
  ok(await D(() => __dbg.FG.state) === 'idle' && (await p.textContent('#status')).includes('Too early'), 'reeling in too early catches nothing');
  await p.keyboard.press('f'); await p.waitForTimeout(700);
  await D(() => { __dbg.FG.wait = 0 }); await p.waitForTimeout(200);
  ok(await D(() => __dbg.FG.state) === 'bite', 'a bite comes');
  ok(await D(() => document.getElementById('fishbtn').classList.contains('bite')), 'the 🎣 button lights up on a bite');
  await p.waitForTimeout(1400);
  ok(await D(() => __dbg.FG.state) === 'wait', 'miss the bite and the fish gets away, the line stays out');
  await D(() => { __dbg.FG.wait = 0 }); await p.waitForTimeout(200);
  await p.keyboard.press('f');
  ok(!(await p.isHidden('#catch')), 'reeling in on a bite shows the catch card');
  const c1 = await D(() => __dbg.coins());
  ok(c1 > 0, 'the catch pays coins into the Nexellant wallet (' + c1 + ')');
  const book = await D(() => JSON.parse(localStorage.getItem('boat-sim')).book);
  ok(Object.keys(book).length === 1, 'the fish book saved the catch');
  ok(await D(() => __dbg.zoneAt(__dbg.FG.x, __dbg.FG.z)) === 'beach' && ['sardine', 'clown', 'shrimp', 'crab', 'puffer', 'boot'].includes(Object.keys(book)[0]), 'near the beach you catch beach fish');
  
  await p.keyboard.press('Enter');
  ok(await p.isHidden('#catch'), 'Enter closes the catch card');
  // deep-sea fish
  await D(() => { const D = __dbg; for (let r = 400; r < 6000; r += 50) for (let a = 0; a < 6.28; a += .5) { const x = Math.cos(a) * r, z = Math.sin(a) * r; if (D.distTo(D.gather(x, z, 2), x, z) > 600) { D.B.x = x; D.B.z = z; return } } });
  await p.keyboard.press('f'); await p.waitForTimeout(700); await D(() => { __dbg.FG.wait = 0 }); await p.waitForTimeout(200); await p.keyboard.press('f');
  const deep = await D(() => Object.keys(JSON.parse(localStorage.getItem('boat-sim')).book));
  ok(deep.some(id => ['tuna', 'lobster', 'octopus', 'sword', 'angler', 'giant'].includes(id)), 'in the deep ocean you catch deep-sea fish');
  await p.keyboard.press('Escape');
  // driving away reels in
  await p.keyboard.press('f'); await p.waitForTimeout(300); await D(() => { __dbg.B.v = 6 }); await p.waitForTimeout(200);
  ok(await D(() => __dbg.FG.state) === 'idle', 'driving off reels the line in');
  // buy the kayak
  await D(() => { __dbg.B.v = 0; __dbg.setCoins(100) });
  await p.keyboard.press('Tab'); await p.click('#p-shop');
  await p.click('#shop-body .item:has-text("Kayak") button');
  ok(await D(() => __dbg.S.style) === 'kayak' && await D(() => __dbg.coins()) === 60, 'buying the kayak costs 40 and puts you in it');
  await p.click('#shop-body .item:has-text("Pro rod") button');
  ok(await D(() => __dbg.SAVE.rod) === 'pro' && await D(() => __dbg.coins()) === 0, 'buying the Pro rod costs 60 and uses it');
  await p.click('#shop-tabs button:has-text("Fish book")');
  ok((await p.textContent('#shop-body')).includes('of 17 found'), 'the fish book lists every fish');
  
  await p.click('#shop-close');
  // the sub can't fish
  await p.click('#p-style button:has-text("Submarine")');
  ok(await p.isHidden('#fishbtn'), 'no fishing button in the submarine');
  // saved after reload
  await p.reload(); await p.waitForTimeout(800);
  ok(await D(() => __dbg.SAVE.owned.includes('kayak') && __dbg.SAVE.rod === 'pro' && __dbg.S.style === 'sub'), 'boats, rods and your boat are still there after reloading');
  ok(!(await p.textContent('#s-style')).includes('🔒 Kayak'), 'the kayak is unlocked on the start screen');
  // the phone
  const ph = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }); await ph.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const m = await ph.newPage(); m.on('pageerror', e => errs.push('phone: ' + e.message));
  await m.goto(U); await m.waitForFunction(() => window.__dbg); await m.waitForTimeout(500);
  ok(!(await m.isHidden('#kbnote')), 'the start screen explains the touch controls');
  await m.tap('#play'); await m.waitForTimeout(300);
  ok(!(await m.isHidden('#touch')) && await m.evaluate(() => document.body.classList.contains('touch')), 'touch controls show on a phone');
  const j = await m.locator('#joy').boundingBox(), cx = j.x + j.width / 2, cy = j.y + j.height / 2;
  await m.mouse.move(cx, cy); await m.mouse.down(); await m.mouse.move(cx + 35, cy - 60, { steps: 4 }); await m.waitForTimeout(1800);
  const mv = await m.evaluate(() => ({ v: __dbg.B.v, h: __dbg.B.h }));
  await m.mouse.up();
  ok(mv.v > 4 && Math.abs(mv.h) > .2, 'the joystick drives and turns the boat');
  const brakeAt = await m.evaluate(() => __dbg.B.v);
  const bb = await m.locator('#t-brake').boundingBox(); await m.mouse.move(bb.x + 20, bb.y + 20); await m.mouse.down(); await m.waitForTimeout(800);
  ok(await m.evaluate(() => __dbg.B.v) < brakeAt - 4, 'holding Brake slows the boat'); await m.mouse.up();
  await m.tap('#t-anchor'); ok(await m.evaluate(() => __dbg.B.anchor), 'Anchor drops the anchor'); await m.tap('#t-anchor');
  await m.tap('#t-map'); ok(!(await m.isHidden('#fullmap')), 'Map opens the full map'); await m.tap('#fullmap', { position: { x: 5, y: 5 } });
  await m.tap('#t-cam'); ok((await m.textContent('#status')).includes('Camera'), 'Camera changes the view');
  ok(await m.isHidden('#t-dive'), 'no dive button on a surface boat');
  await m.tap('#t-menu'); await m.tap('#p-style button:has-text("Submarine")'); await m.tap('#p-close');
  ok(!(await m.isHidden('#t-dive')) && await m.isHidden('#t-fish'), 'the submarine gets Dive and Up and no Fish button');
  await m.evaluate(() => { __dbg.B.v = 0 });
  const db = await m.locator('#t-dive').boundingBox(); await m.mouse.move(db.x + 20, db.y + 20); await m.mouse.down(); await m.waitForTimeout(1200); await m.mouse.up();
  ok(await m.evaluate(() => __dbg.B.d) > 2, 'holding Dive takes the submarine down');
  await m.tap('#t-menu'); await m.tap('#p-style button:has-text("Fishing")'); await m.tap('#p-close');
  const W = (f, ms = 10000) => m.waitForFunction(f, null, { timeout: ms, polling: 100 }).then(() => true, () => false);
  await m.evaluate(() => { __dbg.B.v = 0 }); await m.tap('#t-fish');
  ok(await W(() => __dbg.FG.state === 'wait'), 'Fish casts the line on a phone');
  await m.evaluate(() => { __dbg.FG.wait = 0 }); await W(() => __dbg.FG.state === 'bite'); await m.tap('#t-fish', { force: true });
  ok(!(await m.isHidden('#catch')), 'tapping Fish on a bite catches it');
  await m.tap('#c-ok');
  await m.setViewportSize({ width: 844, height: 390 }); await m.waitForTimeout(300);
  const fits = await m.evaluate(() => [...document.querySelectorAll('#touch .tb:not([hidden]),#joy')].every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }));
  ok(fits, 'turned sideways, every control stays on the screen');
  console.log(errs.join('\n') || 'no errors'); console.log(pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail || errs.length ? 1 : 0);
})();
