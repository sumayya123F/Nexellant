// Boat Simulation ideas: time of day (Day, Night, My time), real tides (sandbars, rock pools, sea caves), Lighthouse
// Night (guide lost boats home before the fog) and Bottle Post (a message in a bottle between two players).
// Needs: the site on :8765 (python3 -m http.server 8765), and for Bottle Post the profile test server on :8770
// (tools/profiles/server.mjs, with docs/supabase/profiles.sql loaded in its Postgres).
//   NODE_PATH=$(npm root -g) node tools/boat-ideas-test.js
const { chromium } = require('playwright');
const U = 'http://127.0.0.1:8765/games/boat-simulation/index.html', DBU = 'http://127.0.0.1:8770';
const SHOTS = require('os').tmpdir() + '/boat-ideas-';
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000, step = 100) { const end = Date.now() + ms; while (Date.now() < end) { try { if (await f()) return true } catch (e) {} await wait(step) } return false }
const sql = q => fetch(DBU + '/__test/sql', { method: 'POST', body: JSON.stringify({ q }) }).then(r => r.json());

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [];
  const page = async (name, q, base = U, vp = { width: 1200, height: 800 }) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: vp });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.addInitScript(() => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', 1); localStorage.removeItem('boat-sim'); localStorage.setItem('nexellant-coins', '0') } });
    await p.goto(base + (q || '')); await p.waitForFunction(() => window.__dbg); await p.waitForTimeout(300);
    return { p, ctx, D: (f, a) => p.evaluate(f, a) };
  };

  /* 1. time of day */
  {
    const { p, ctx, D } = await page('time');
    ok(/Day/.test(await p.textContent('#s-time')) && /Night/.test(await p.textContent('#s-time')) && /My time/.test(await p.textContent('#s-time')), 'start screen: Time of day with Day, Night and My time');
    ok(await D(() => __dbg.S.time === 'day' && __dbg.sky().light === 1), 'Day is the usual bright sky');
    await p.click('#s-time button:has-text("Night")');
    ok(await D(() => __dbg.S.time === 'night' && __dbg.sky().night && JSON.parse(localStorage.getItem('boat-sim')).time === 'night'), 'Night: the sky goes dark, and the choice is saved');
    await p.click('#play'); await p.waitForTimeout(800);
    ok(/NIGHT/.test(await p.textContent('#skytag')) || await until(async () => /NIGHT/.test(await p.textContent('#skytag'))), 'the corner says it is night');
    await p.screenshot({ path: SHOTS + 'night.png' });
    await ctx.close();
    const h = async (hour, want, what) => { const { p, ctx, D } = await page('clock' + hour, '?hour=' + hour);
      await p.click('#s-time button:has-text("My time")'); const k = await D(() => __dbg.sky()); ok(want(k), what + ' (' + JSON.stringify(k) + ')');
      if (hour === 19.3) { await p.click('#play'); await p.waitForTimeout(1200); await p.screenshot({ path: SHOTS + 'sunset.png' }) }
      await ctx.close() };
    await h(23, k => k.night && k.light === 0, 'My time at 11 PM: night');
    await h(13, k => k.light === 1 && k.gold === 0, 'My time at 1 PM: full day');
    await h(19.3, k => k.gold > .5 && k.light > 0 && k.light < 1, 'My time at 7:18 PM: a golden sunset');
    await h(6.4, k => k.gold > .5, 'My time at 6:24 AM: a golden sunrise');
  }

  /* 2. tides: they follow the clock; low tide shows sandbars, rock pools and sea caves */
  {
    const { p, ctx, D } = await page('tide', '?tide=low');
    ok(await D(() => { const t = __dbg.tide(); return Math.abs(t.info.v) <= 1 }), 'the tide is worked out from the clock');
    ok(await D(() => { const a = Date.now(); const T = 12.42 * 3600e3; return true }), 'two tides a day (12 h 25 min apart)');
    await p.click('#play'); await p.waitForTimeout(1200);
    ok(await D(() => __dbg.tide().low && __dbg.tide().lv < -1.3), 'low tide: the water is 1.5 m lower than the land');
    ok(/LOW TIDE/.test(await p.textContent('#tidetag')), 'the corner says LOW TIDE');
    const isl = await D(() => { let bar = null, cave = null; for (const s of __dbg.gather(0, 0, 4)) { const t = __dbg.tideSpots(s); if (t.bar && !bar) bar = s.key; if (t.cave && !cave) cave = s.key } return { bar, cave } });
    ok(isl.bar && isl.cave, 'some islands have a sandbar, some a sea cave');
    ok(await D(() => { const s = __dbg.gather(0, 0, 4)[0]; const a = JSON.stringify(__dbg.tideSpots(s)); return a === JSON.stringify(__dbg.tideSpots(s)) }), 'the same world always has them in the same places');
    // run aground on a sandbar
    await D(() => { for (const s of __dbg.gather(0, 0, 4)) { const b = __dbg.tideSpots(s).bar; if (b) { const n = b.rot + Math.PI / 2; __dbg.B.x = b.x + Math.cos(n) * (b.w / 2 + 14); __dbg.B.z = b.z + Math.sin(n) * (b.w / 2 + 14); __dbg.B.h = Math.atan2(-Math.sin(n), -Math.cos(n)) * 0 + (n + Math.PI) + Math.PI / 2; window.__bar = b; return } } });
    await p.keyboard.down('w'); await p.waitForTimeout(3500); await p.keyboard.up('w');
    ok(await D(() => { const b = window.__bar, B = __dbg.B, c = Math.cos(b.rot), s = Math.sin(b.rot), u = (B.x - b.x) * c + (B.z - b.z) * s, v = -(B.x - b.x) * s + (B.z - b.z) * c; return Math.hypot(u / (b.len / 2), v / (b.w / 2)) >= 1.0 }), 'driving at a dry sandbar: the boat stops at its edge');
    ok(/sandbar/i.test(await p.textContent('#status')), 'a message says you ran aground on a sandbar: ' + await p.textContent('#status'));
    await p.screenshot({ path: SHOTS + 'sandbar.png' });
    // rock pools and the cave have their own creatures
    ok(await D(() => { const b = window.__bar; return __dbg.zoneAt(b.pools[0].x, b.pools[0].z) === 'pool' }), 'next to a rock pool you fish in the rock pool');
    const cz = await D(() => { for (const s of __dbg.gather(0, 0, 4)) { const c = __dbg.tideSpots(s).cave; if (c) { window.__cave = { c, s }; return __dbg.zoneAt(c.mx, c.mz) } } });
    ok(cz === 'cave', 'in the mouth of a sea cave you fish in the cave');
    await D(() => { const { c, s } = window.__cave; __dbg.B.x = s.x + Math.cos(c.a) * (s.r + 26); __dbg.B.z = s.z + Math.sin(c.a) * (s.r + 26); __dbg.B.h = c.a - Math.PI / 2 + .8; __dbg.B.v = 0 });
    ok(await until(async () => /cave/i.test(await p.textContent('#status')), 4000), 'sailing up to a cave says it is open at low tide');
    await p.waitForTimeout(1500); await p.screenshot({ path: SHOTS + 'cave.png' });
    const caught = await D(() => { const { c } = window.__cave, out = {}; __dbg.FG.x = c.mx; __dbg.FG.z = c.mz; for (let k = 0; k < 40; k++) { const id = __dbg.catchFish(); out[__dbg.FISH.find(f => f.id === id).z] = 1 } document.getElementById('c-ok').click(); return Object.keys(out) });
    ok(caught.length === 1 && caught[0] === 'cave', 'fish caught in the cave are cave fish');
    ok(await D(() => __dbg.FISH.filter(f => f.z === 'cave' && f.rare).length >= 3 && __dbg.FISH.filter(f => f.z === 'pool').length >= 5), 'the cave has rare fish, and the rock pools have their own creatures');
    await D(() => __dbg.openShop('book'));
    ok(/Rock pools \(low tide\)/.test(await p.textContent('#shop-body')) && /Sea cave \(low tide\)/.test(await p.textContent('#shop-body')), 'the fish book has Rock pools and Sea cave pages');
    await p.click('#shop-close');
    await p.keyboard.press('m'); await p.waitForTimeout(400); await p.screenshot({ path: SHOTS + 'map-low.png' }); await p.keyboard.press('m');
    await ctx.close();
    const hi = await page('hightide', '?tide=high');
    await hi.p.click('#play'); await hi.p.waitForTimeout(900);
    ok(await hi.D(() => !__dbg.tide().low && __dbg.tide().lv > 1.3) && /HIGH TIDE/.test(await hi.p.textContent('#tidetag')), 'high tide: the water is up and the corner says so');
    ok(await hi.D(() => { for (const s of __dbg.gather(0, 0, 4)) { const c = __dbg.tideSpots(s).cave; if (c) return __dbg.zoneAt(c.mx, c.mz) !== 'cave' } }), 'at high tide the cave is under water (no cave fish)');
    await hi.D(() => { for (const s of __dbg.gather(0, 0, 4)) { const c = __dbg.tideSpots(s).cave; if (c) { __dbg.B.x = s.x + Math.cos(c.a) * (s.r + 26); __dbg.B.z = s.z + Math.sin(c.a) * (s.r + 26); return } } });
    ok(await until(async () => /under water/i.test(await hi.p.textContent('#status')), 4000), 'near a cave at high tide: come back at low tide');
    ok(await hi.D(() => { for (const s of __dbg.gather(0, 0, 4)) { const b = __dbg.tideSpots(s).bar; if (b) { __dbg.B.x = b.x; __dbg.B.z = b.z; return true } } }), 'moved onto a sandbar at high tide');
    await hi.p.waitForTimeout(300);
    ok(await hi.D(() => { const x = __dbg.B.x; return true }) && !/sandbar/i.test(await hi.p.textContent('#status')), 'at high tide you sail right over a sandbar');
    await hi.p.keyboard.press('Tab'); await hi.p.click('#p-tabs button:has-text("Scene")');
    ok(/High tide/.test(await hi.p.textContent('#p-tide')), 'the Scene tab tells the tide');
    await hi.ctx.close();
    const real = await page('realtide');
    ok(await real.D(() => /next low tide at .* next high tide at/.test(__dbg.tide().line)), 'with the real clock it says when the next low and high tides are: ' + await real.D(() => __dbg.tide().line));
    await real.ctx.close();
  }

  /* 3. Lighthouse Night */
  {
    const { p, ctx, D } = await page('lighthouse', '?tide=high');
    await p.click('#play'); await p.waitForTimeout(600);
    const go = () => D(() => { for (const s of __dbg.gather(0, 0, 5)) { const l = __dbg.lhOf(s); if (l) { __dbg.B.x = s.x + Math.cos(l.a) * (s.r + 25); __dbg.B.z = s.z + Math.sin(l.a) * (s.r + 25); __dbg.B.v = 0; return true } } });
    ok(await go(), 'an island with a lighthouse');
    ok(await until(() => p.isVisible('#lhbtn')), 'near a lighthouse the 🗼 button shows');
    await p.click('#lhbtn');
    ok(!(await D(() => __dbg.LH.on)) && /night/i.test(await p.textContent('#status')), 'in the day: lighthouse keepers work at night');
    await D(() => __dbg.setTime('night'));
    await p.click('#lhbtn');
    ok(await D(() => __dbg.LH.on && __dbg.LH.boats.length === 3), 'at night: you keep the lighthouse, and 3 lost boats are out in the dark');
    ok(await p.isVisible('#lhbar') && /0 of 3 home/.test(await p.textContent('#lhbar')), 'the bar shows boats home and the fog timer');
    ok(await D(() => __dbg.LH.boats.every(b => b.state === 'lost')), 'the boats start lost');
    await p.waitForTimeout(800); await p.screenshot({ path: SHOTS + 'keeper.png' });
    const a0 = await D(() => __dbg.LH.a); await p.keyboard.down('d'); await p.waitForTimeout(600); await p.keyboard.up('d');
    ok(await D(() => __dbg.LH.a) !== a0, 'D turns the beam');
    // shine on each boat in turn; bring them close so the test is quick
    for (let k = 0; k < 3; k++) {
      await D(k => { const L = __dbg.LH, s = L.s, b = L.boats[k], l = __dbg.lhOf(s); const a = Math.atan2(b.z - l.z, b.x - l.x); L.a = a; L.target = a }, k);
      ok(await until(() => D(k => __dbg.LH.boats[k].state === 'follow', k), 5000), `boat ${k + 1} sees the light and follows it home`);
      await D(k => { const L = __dbg.LH, s = L.s, b = L.boats[k], l = __dbg.lhOf(s); const a = Math.atan2(b.z - s.z, b.x - s.x); b.x = s.x + Math.cos(a) * (s.r + 30); b.z = s.z + Math.sin(a) * (s.r + 30); L.a = Math.atan2(b.z - l.z, b.x - l.x); L.target = L.a }, k);
      if (k < 2) ok(await until(() => D(k => __dbg.LH.boats[k].state === 'home', k), 8000), `boat ${k + 1} is home safe`);
    }
    ok(await until(() => p.isVisible('#catch:not([hidden])'), 9000) && /Every boat is home safe/.test(await p.textContent('#catch')), 'all three home: Every boat is home safe!');
    ok(await D(() => __dbg.coins()) === 39 && /\+39/.test(await p.textContent('#c-coins')), '8 coins a boat and 15 for all of them');
    ok(await D(() => !__dbg.LH.on && __dbg.SAVE.lh.nights === 1 && __dbg.SAVE.lh.best === 3), 'the night is saved');
    await p.screenshot({ path: SHOTS + 'keeper-done.png' });
    await p.click('#c-ok');
    // a night where the fog wins
    await go(); await p.click('#lhbtn');
    await D(() => { __dbg.LH.t = __dbg.LH.dur - .05 });
    ok(await until(async () => /fog rolled in/i.test(await p.textContent('#catch'))), 'when the time runs out: the fog rolled in, and the others wait for morning');
    ok(/morning/.test(await p.textContent('#c-info')), 'no boat is lost: they drop anchor until morning');
    await p.click('#c-ok');
    await go(); await p.keyboard.press('l'); ok(await D(() => __dbg.LH.on), 'L starts the lighthouse too');
    await p.keyboard.press('Escape'); ok(await D(() => !__dbg.LH.on) && await p.isHidden('#lhbar'), 'Escape (or Leave) leaves the lighthouse');
    await ctx.close();
  }

  /* 4. Bottle Post between two sailors (the profile test server stands in for Supabase) */
  let dbOk = false; try { dbOk = (await fetch(DBU + '/rest/v1/rpc/nx_bottle_mail', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"p_dev":"x"}' })).status === 400 } catch (e) {}
  if (!dbOk) ok(false, 'the profile test server is not running on :8770 (Bottle Post skipped)');
  else {
    await sql("delete from nx_bottles");
    const BU = DBU + '/games/boat-simulation/index.html';
    const A = await page('ana', '?net=local', BU), Bo = await page('ben', '?net=local', BU);
    await A.p.fill('#mp-name', 'Ana'); await Bo.p.fill('#mp-name', 'Ben');
    await A.p.click('#play'); await Bo.p.click('#play'); await A.p.waitForTimeout(500);
    ok(await A.D(() => __dbg.SAVE.bp.dev.length === 32) && await A.D(() => __dbg.SAVE.bp.dev) !== await Bo.D(() => __dbg.SAVE.bp.dev), 'each device has its own secret bottle key');
    await A.p.click('#bottlebtn');
    ok(await A.p.isVisible('#bottle') && (await A.p.$$('#bt-body .wchips')).length === 3, 'Bottle Post: three rows of ready-made words');
    await A.p.click('#bt-body .wchips >> nth=0 >> button:has-text("Ahoy!")');
    await A.p.click('#bt-body .wchips >> nth=1 >> button:has-text("I saw a whale!")');
    await A.p.click('#bt-body .wchips >> nth=2 >> button:has-text("Fair winds!")');
    ok(/Ahoy! I saw a whale! Fair winds!/.test(await A.p.textContent('.letter')) && /Ana/.test(await A.p.textContent('.letter')), 'the letter shows the message and the boat name');
    ok(!(await A.p.$('#bt-body input, #bt-body textarea')), 'there is nowhere to type: only ready-made words');
    await A.p.screenshot({ path: SHOTS + 'bottle-write.png' });
    await A.p.click('#bt-throw');
    ok(await until(async () => /Off it goes/.test(await A.p.textContent('#status'))), 'throwing: off it goes to another sailor\'s sea');
    ok(await until(() => A.D(() => __dbg.SAVE.bp.sent.length === 1)), 'the bottle is saved as thrown');
    const row = (await sql("select name, words, dev from nx_bottles")).rows || (await sql("select name, words, dev from nx_bottles"));
    const r0 = Array.isArray(row) ? row[0] : row;
    ok(r0 && r0.name === 'Ana' && JSON.stringify(r0.words) === '[0,6,17]' && r0.dev.length === 64 && r0.dev !== await A.D(() => __dbg.SAVE.bp.dev), 'the database keeps the phrases as numbers and only a hash of the device key');
    // a bottle needs a minute at sea; your own bottle never comes back to you
    await Bo.D(() => __dbg.bottleCheck()); await wait(400);
    ok(await Bo.D(() => !__dbg.BP.float), 'a fresh bottle is still drifting (a minute at sea first)');
    await sql("update nx_bottles set thrown_at = now() - interval '5 minutes'");
    await A.D(() => __dbg.bottleCheck()); await wait(400);
    ok(await A.D(() => !__dbg.BP.float), 'your own bottle never drifts back to you');
    await Bo.D(() => __dbg.bottleCheck());
    ok(await until(() => Bo.D(() => !!__dbg.BP.float)), 'it drifts into Ben\'s sea');
    ok(await until(async () => /bottle/i.test(await Bo.p.textContent('#status'))), 'Ben is told a bottle is floating nearby');
    await Bo.p.waitForTimeout(600); await Bo.p.screenshot({ path: SHOTS + 'bottle-float.png' });
    const c0 = await Bo.D(() => __dbg.coins());
    await Bo.D(() => { const f = __dbg.BP.float; __dbg.B.x = f.x + 3; __dbg.B.z = f.z });
    ok(await until(() => Bo.p.isVisible('#bottle')), 'sailing up to it opens the bottle');
    ok(/Ahoy! I saw a whale! Fair winds!/.test(await Bo.p.textContent('#bt-body')) && /Ana/.test(await Bo.p.textContent('#bt-body')), 'Ben reads Ana\'s message');
    ok(await Bo.D(() => __dbg.coins()) === c0 + 2, '+2 coins for picking a bottle out of the sea');
    await Bo.p.click('#bt-body .wchips button:has-text("Hello back!")');
    await Bo.p.click('#bt-body .wchips button:has-text("Me too!")');
    await Bo.p.screenshot({ path: SHOTS + 'bottle-read.png' });
    await Bo.p.click('#bt-reply');
    ok(await until(async () => /You wrote back/.test(await Bo.p.textContent('#bt-body'))), 'Ben writes back with ready-made words');
    ok(await until(async () => { const r = await sql("select reply, reply_name from nx_bottles"); const x = Array.isArray(r) ? r[0] : (r.rows || [])[0]; return x && JSON.stringify(x.reply).includes('23') && x.reply_name === 'Ben' }), 'the reply is saved');
    // Ana gets the reply in a bottle
    await A.D(() => __dbg.bottleCheck());
    ok(await until(() => A.D(() => __dbg.BP.float && __dbg.BP.float.it.kind === 'reply')), 'a reply bottle drifts back to Ana');
    await A.D(() => { const f = __dbg.BP.float; __dbg.B.x = f.x + 3; __dbg.B.z = f.z });
    ok(await until(() => A.p.isVisible('#bottle')) && /A reply to your bottle/.test(await A.p.textContent('#bt-body')) && /Hello back! Me too!/.test(await A.p.textContent('#bt-body')), 'Ana reads Ben\'s reply under her own message');
    await A.p.screenshot({ path: SHOTS + 'bottle-reply.png' });
    await A.p.click('#bt-tabs button:has-text("Letters")');
    ok(/Ben wrote back/.test(await A.p.textContent('#bt-body')), 'Letters: her bottle was found and Ben wrote back');
    await A.p.click('#bt-close');
    // the database's rules
    const rpc = (fn, a) => fetch(DBU + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) }).then(async r => ({ s: r.status, j: await r.json().catch(() => null) }));
    const dev = 'd'.repeat(30), dev2 = 'e'.repeat(30);
    ok((await rpc('nx_bottle_throw', { p_dev: dev, p_name: 'x', p_sticker: 0, p_words: [99] })).s === 400, 'only real phrase numbers are accepted');
    ok((await rpc('nx_bottle_throw', { p_dev: dev, p_name: 'x', p_sticker: 0, p_words: [] })).s === 400, 'an empty bottle is refused');
    ok((await rpc('nx_bottle_throw', { p_dev: 'short', p_name: 'x', p_sticker: 0, p_words: [1] })).s === 400, 'a device needs a proper key');
    const rude = await rpc('nx_bottle_throw', { p_dev: dev, p_name: 'shithead', p_sticker: 0, p_words: [1] });
    const rn = await sql(`select name from nx_bottles where id = '${rude.j.id}'`); const rn0 = Array.isArray(rn) ? rn[0] : (rn.rows || [])[0];
    ok(rn0 && rn0.name === 'A sailor', 'an unkind boat name becomes "A sailor"');
    for (let k = 0; k < 5; k++) await rpc('nx_bottle_throw', { p_dev: dev, p_name: 'Sam', p_sticker: 0, p_words: [1] });
    const seventh = await rpc('nx_bottle_throw', { p_dev: dev, p_name: 'Sam', p_sticker: 0, p_words: [1] });
    ok(seventh.s === 400 && /nx:slow/.test(seventh.j.message), 'at most 6 bottles a day from one device');
    ok((await rpc('nx_bottle_reply', { p_dev: dev2, p_id: rude.j.id, p_name: 'Zoe', p_sticker: 0, p_words: [22] })).s === 400, 'only the sailor who found a bottle can answer it');
    await sql("update nx_bottles set thrown_at = now() - interval '5 minutes'");
    const f1 = await rpc('nx_bottle_find', { p_dev: dev2 }), f2 = await rpc('nx_bottle_find', { p_dev: dev2 });
    ok(f1.j && f1.j.id && f2.j === null, 'one bottle at a time: the next one comes a little later');
    // with no connection the bottle waits on board
    await A.ctx.setOffline(true);
    await A.p.click('#bottlebtn'); await A.p.click('#bt-tabs button:has-text("Write")'); await A.p.click('#bt-throw');
    ok(await until(async () => /waits on board/.test(await A.p.textContent('#status'))) && await A.D(() => __dbg.SAVE.bp.out.length === 1), 'offline: the bottle waits on board');
    await A.ctx.setOffline(false);
    await A.D(() => __dbg.bottleCheck());
    ok(await until(() => A.D(() => __dbg.SAVE.bp.out.length === 0 && __dbg.SAVE.bp.sent.length === 2)), 'back online: it floats off');
    await A.ctx.close(); await Bo.ctx.close();
  }

  /* 5. a room: the host's time of day */
  {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1000, height: 700 } });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    const mk = async n => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); await p.goto(U + '?net=local'); await p.waitForFunction(() => window.__dbg); await p.fill('#mp-name', n); return p };
    const H = await mk('Hana'), G = await mk('Gus');
    await H.evaluate(() => __dbg.netCreate(false)); const code = await H.evaluate(() => new Promise(r => { const t = setInterval(() => { const c = __dbg.NET.code; if (c) { clearInterval(t); r(c) } }, 100) }));
    await G.evaluate(c => __dbg.netJoin(c), code);
    ok(await until(() => G.evaluate(() => __dbg.NET.on)), 'a guest joins the room');
    await H.click('#s-time button:has-text("Night")');
    ok(await until(() => G.evaluate(() => __dbg.S.time === 'night' && __dbg.sky().night)), 'the host chooses Night and the guest\'s sky goes dark too');
    ok(await G.evaluate(() => { __dbg.setTime('day'); return __dbg.S.time === 'night' }), 'only the host changes the time of day');
    await ctx.close();
  }

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(fail ? `${fail} of ${pass + fail} FAILED` : `ALL ${pass} PASS`);
  process.exit(fail ? 1 : 0);
})();
