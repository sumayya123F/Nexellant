// Last Card with no internet: against the computers (phone size), pass and play on one device, the tutorial, and nearby
// play (a host and a guest linked over nx/nearby.js), at phone and desktop sizes.
// Needs the site served on :8765 (python3 -m http.server 8765 from the repo root).
// Run: NODE_PATH=$(npm root -g) node tools/lastcard/offline-test.js
const { chromium } = require('playwright');
const U = 'http://127.0.0.1:8765/games/lastcard/';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000, step = 100) { const end = Date.now() + ms; while (Date.now() < end) { try { if (await f()) return true } catch (e) {} await wait(step) } return false }
const PHONE = { width: 390, height: 844 }, DESK = { width: 1280, height: 860 };

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }), errs = [];
  const mk = async (name, vp, setup) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', permissions: ['camera'], viewport: vp, deviceScaleFactor: 1 });
    await ctx.route(u => !/^http:\/\/127\.0\.0\.1/.test(u.href), r => r.abort());          // no internet
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false }));
    if (setup) await ctx.addInitScript(s => { if (!localStorage.getItem('lc-test')) { localStorage.setItem('lc-test', 1); localStorage.setItem('nexellant-lastcard-setup', JSON.stringify(s.setup)); if (s.name) localStorage.setItem('nexellant-name', s.name) } }, setup);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.goto(U + '?fast'); await p.waitForFunction(() => window.__lc); return p;
  };
  const overflow = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const S = p => p.evaluate(() => { const G = __lc.G; return G && G.s ? JSON.parse(JSON.stringify({ ...G.s, me: G.me, host: G.host, cover: G.cover })) : null });
  // one sensible move for whoever's turn it is on this device
  const move = p => p.evaluate(() => { const L = __lc, G = L.G; if (!G || !G.s || G.s.over || G.cover) return; const s = G.s, i = s.seats.findIndex(x => x.id === G.me);
    if (i < 0 || s.turn !== i || !document.getElementById('modal').classList.contains('hidden')) return; if (G._b === s.n) return; G._b = s.n;
    if (s.seats[i].hand.length === 2 && !s.seats[i].called) L.act({ act: 'call' });
    const m = L.AI.choose(s, i); L.act(m.t === 'play' ? { act: 'play', card: m.card, color: m.color } : { act: m.t }) });

  /* 1. against the computers at phone size: the table fits, cards match, sounds can be switched off */
  {
    const P = await mk('solo', PHONE, { setup: { mode: 'classic', way: 'solo', bots: 4, target: 0, timer: 0 } });
    ok(await P.isVisible('#home .logo') && await P.isVisible('[data-mode=classic]') && await P.isVisible('[data-mode=team]'), 'home: logo, Classic and Team');
    ok(await overflow(P) <= 0, 'home fits a phone');
    await P.click('#hSfx'); ok(await P.evaluate(() => JSON.parse(localStorage.getItem('nexellant-lastcard-audio')).sfx === false), 'the sound switch is saved');
    await P.click('#hMusic'); ok(await P.evaluate(() => JSON.parse(localStorage.getItem('nexellant-lastcard-audio')).music === false), 'the music switch is separate');
    await P.click('[data-mode=classic]'); ok(await P.isVisible('#setup') && /Wild Draw Four only/.test(await P.textContent('#sAbout')), 'setup explains Classic');
    await P.click('#goSolo');
    let s = await S(P);
    ok(s.seats.length === 5 && s.seats.every(x => x.hand.length === 7), 'you and 4 computer players, 7 cards each');
    ok((await P.$$('#hand .card')).length === 7 && (await P.$$('.opp')).length === 4, 'your 7 cards and 4 others at the table');
    ok(await overflow(P) <= 0, 'the table fits a phone');
    // a card that doesn't match is refused
    const bad = await P.evaluate(() => { const s = __lc.G.s; return s.seats[0].hand.find(id => !__lc.E.canPlay(s, 0, id)) });
    if (s.turn === 0 && bad != null) { await P.click(`#hand [data-id="${bad}"]`, { force: true }); ok(await until(async () => /match|Wild Draw Four/.test(await P.textContent('#toast'))), 'a card that doesn\'t match is refused') } else ok(true, 'skip');
    // a wild card asks for a colour
    await wait(300); await P.evaluate(() => { const s = __lc.G.s; s.turn = 0; s.drew = null; s.pile = null; s.seats[0].hand[0] = 100; window.dispatchEvent(new Event("resize")) });  // id 100 = a Wild
    await P.click('#hand [data-id="100"]', { force: true });
    ok(await P.isVisible('#modal .colors'), 'a wild card asks for a colour');
    await P.click('#modal .colors .g'); s = await S(P);
    ok(s.color === 'g' && s.discard[s.discard.length - 1] === 100, 'the colour chosen is the new colour');
    for (let k = 0; k < 600 && !(await S(P)).over; k++) { await move(P); await wait(40) }
    s = await S(P); ok(!!s.over, 'the game ends: ' + (s.over && s.seats[s.over.seat] ? s.seats[s.over.seat].name : '?') + ' won');
    ok(await until(() => P.isVisible('#modal:not(.hidden) .score')), 'the scores show at the end');
    await P.screenshot({ path: require('os').tmpdir() + '/lastcard-solo-end-phone.png' });
    await P.close();
  }

  /* 2. pass and play: a cover between people, each sees only their own cards */
  {
    const P = await mk('pass', DESK, { setup: { mode: 'team', way: 'pass', bots: 0, teams: 2, target: 0, timer: 0, people: [{ name: 'Ana', team: 0 }, { name: 'Ben', team: 1 }, { name: 'Cy', team: 0 }, { name: 'Dee', team: 1 }] } });
    await P.click('[data-mode=team]'); ok((await P.$$('#wayBox .person')).length === 4, 'pass and play lists 4 people');
    await P.click('#goPass');
    ok(await P.isVisible('#cover:not(.hidden)') && /Pass to/.test(await P.textContent('#cover')), 'a cover asks to pass the device');
    ok((await P.$$('#hand .card')).length === 0, 'no cards show under the cover');
    let s = await S(P); const first = s.seats[s.turn].name;
    await P.click('#coverGo'); ok((await P.$$('#hand .card')).length === 7 && (await S(P)).me === s.seats[s.turn].id, first + ' sees their own 7 cards');
    const seated = s.seats.map(x => x.team); ok(seated.every((t, k) => t !== seated[(k + 1) % 4]), 'teammates sit apart');
    await move(P); await wait(200);
    s = await S(P);
    ok(s.cover && s.seats[s.turn].name !== first, 'after a move the device goes to the next person');
    for (let k = 0; k < 900 && !(await S(P)).over; k++) { if (await P.isVisible('#coverGo')) await P.click('#coverGo'); await move(P); await wait(30) }
    s = await S(P); ok(s.over && s.over.team != null, 'pass and play reaches the end: team ' + (s.over && s.over.team));
    await P.close();
  }

  /* 3. the tutorial, from the How to Play page, at phone size */
  {
    const P = await mk('tutorial', PHONE);
    await P.click('#hHow'); ok(/Classic/.test(await P.textContent('#howBox')) && /Team/.test(await P.textContent('#howBox')) && /Coaches/.test(await P.textContent('#howBox')), 'How to Play covers both modes and coaching');
    ok(await overflow(P) <= 0, 'How to Play fits a phone');
    await P.click('#howTut'); ok(await P.isVisible('#guide') && /Nexellant/.test(await P.textContent('#guide')), 'the tutorial starts with Nexellant\'s tip');
    // a wrong move is refused
    await P.click('#gNext');
    const wrong = await P.evaluate(() => { const s = __lc.G.s; return s.seats[0].hand.find(id => __lc.E.card(id).v !== '2') });
    await P.evaluate(w => __lc.act({ act: 'play', card: w }), wrong);
    ok(/Not that one/.test(await P.textContent('#toast')), 'the tutorial only lets you do the step it asks');
    let done = false;
    for (let k = 0; k < 80 && !done; k++) {
      await wait(200);
      if (await P.isVisible('#modal:not(.hidden) #tc')) { done = true; break }
      if (await P.isVisible('#modal:not(.hidden) .colors')) { await P.click('#modal .colors .r'); continue }
      const n = await P.$('#gNext'); if (n) { await n.click(); continue }
      const f = await P.$('.focus'); if (f) { await f.click({ force: true }); await wait(450) }
    }
    ok(done, 'the tutorial can be played to the end');
    const ev = await P.evaluate(() => __lc.G.s.ev.map(e => e.t));
    ok(['catch', 'call', 'skip', 'rev', 'draw'].every(t => ev.includes(t)), 'the tutorial teaches catching, calling, Skip, Reverse and drawing');
    await P.close();
  }

  /* 4. nearby: Ana makes the game, Ben joins by code, both play with no internet */
  {
    const H = await mk('host', DESK, { setup: { mode: 'classic', way: 'nearby' }, name: 'Ana' }), G = await mk('guest', PHONE, { setup: { mode: 'classic', way: 'nearby' }, name: 'Ben' });
    const NB = p => p.evaluate(() => import('/nx/nearby.js').then(m => m.__test.code()));
    await H.click('[data-mode=classic]'); await G.click('[data-mode=classic]');
    await H.click('#nbHost'); await until(async () => !!(await NB(H)), 15000);
    const offer = await NB(H);
    await G.click('#nbJoin'); await G.waitForSelector('.nb-scanbox');
    await G.evaluate(c => import('/nx/nearby.js').then(m => m.__test.scan(c)), offer);
    await until(async () => !!(await NB(G)), 15000);
    await H.evaluate(c => import('/nx/nearby.js').then(m => m.__test.scan(c)), await NB(G));
    ok(await until(() => G.isVisible('#room:not(.hidden)'), 20000), 'Ben joined nearby with no internet');
    await H.click('.nb-done').catch(() => {});
    ok(await until(async () => (await H.$$('#roomBox .pl')).length === 2 && /Waiting for Ana/.test(await G.textContent('#roomBox'))), 'both are in the nearby game, Ben waits for Ana');
    await H.click('.seg[data-key="bots"] [data-v="1"]'); await H.click('#startBtn');
    ok(await until(async () => { const s = await S(G); return s && s.seats.length === 3 }), 'Ben gets the table (2 people and a computer player)');
    ok(await overflow(G) <= 0, 'the guest table fits a phone');
    for (let k = 0; k < 900; k++) { const a = await S(H); if (a && a.over) break; await move(H); await move(G); await wait(40) }
    const sh = await S(H), sg = await S(G);
    ok(sh.over && sg && sg.over && sh.n === sg.n, 'the nearby game is played to the end, the same on both');
    await H.close(); await G.close();
  }

  console.log('errors:', errs.length ? errs : 'none'); ok(!errs.length, 'no page errors');
  await b.close();
  console.log(fail ? `${fail} of ${pass + fail} FAILED` : `ALL ${pass} PASS`); process.exit(fail ? 1 : 0);
})();
