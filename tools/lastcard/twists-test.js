// Last Card table twists in the browser: the three switches in setup, the weather chip, Fog hiding the top card, the
// Blind card face down in your hand, Echo cards, the How to Play section, and twists chosen by a room's host.
// Needs the site served on :8765 (python3 -m http.server 8765 from the repo root).
// Run: NODE_PATH=$(npm root -g) node tools/lastcard/twists-test.js
const { chromium } = require('playwright');
const U = 'http://127.0.0.1:8765/games/lastcard/';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000, step = 100) { const end = Date.now() + ms; while (Date.now() < end) { try { if (await f()) return true } catch (e) {} await wait(step) } return false }
const PHONE = { width: 390, height: 844 }, DESK = { width: 1280, height: 860 }, shot = n => require('os').tmpdir() + '/lastcard-' + n + '.png';

(async () => {
  const b = await chromium.launch(), errs = [];
  const mk = async (name, vp, q = '') => {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: vp, deviceScaleFactor: 1 });
    await ctx.route(u => !/^http:\/\/(127\.0\.0\.1|localhost)/.test(u.href), r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.goto(U + '?fast' + q); await p.waitForFunction(() => window.__lc);
    await p.evaluate(() => localStorage.setItem('nexellant-lastcard-setup', JSON.stringify({ mode: 'classic', way: 'solo', bots: 3, target: 0, timer: 0 })));
    await p.reload(); await p.waitForFunction(() => window.__lc); return { p, ctx };
  };
  const S = p => p.evaluate(() => { const G = __lc.G; return G && G.s ? JSON.parse(JSON.stringify(G.s)) : null });
  const repaint = p => p.evaluate(() => window.dispatchEvent(new Event('resize')));
  const move = p => p.evaluate(() => { const L = __lc, G = L.G; if (!G || !G.s || G.s.over || G.cover) return; const s = G.s, i = s.seats.findIndex(x => x.id === G.me);
    if (i < 0 || s.turn !== i || !document.getElementById('modal').classList.contains('hidden')) return; if (G._b === s.n) return; G._b = s.n;
    if (s.seats[i].hand.length === 2 && !s.seats[i].called) L.act({ act: 'call' });
    const m = L.AI.choose(s, i); L.act(m.t === 'play' ? { act: 'play', card: m.card, color: m.color } : { act: m.t }) });

  /* 1. setup: three switches, saved, off by default */
  const { p: P } = await mk('phone', PHONE);
  await P.click('[data-mode=classic]');
  ok(await P.isVisible('.twists') && (await P.$$('[data-tw]')).length === 3, 'setup shows three table twists');
  ok(await P.evaluate(() => [...document.querySelectorAll('[data-tw]')].every(b => b.getAttribute('aria-pressed') === 'false')), 'all twists are off by default');
  for (const k of ['weather', 'echo', 'blind']) await P.click(`[data-tw=${k}]`);
  ok(await P.evaluate(() => [...document.querySelectorAll('[data-tw]')].every(b => b.getAttribute('aria-pressed') === 'true')), 'tapping turns them on');
  ok(await P.evaluate(() => { const t = JSON.parse(localStorage.getItem('nexellant-lastcard-setup')).tw; return t.weather && t.echo && t.blind }), 'the switches are saved');
  ok(await P.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'setup with twists fits a phone');
  await P.screenshot({ path: shot('twists-setup-phone'), fullPage: true });

  /* 2. a game with every twist on */
  await P.click('#goSolo');
  let s = await S(P);
  ok(s.tw.weather && s.tw.echo && s.tw.blind && !!s.weather, 'the game has the twists, and a weather card: ' + s.weather);
  ok(await until(() => P.isVisible('#wChip')), 'the weather chip shows at the table');
  ok(await until(async () => /Heatwave|Fog|Wind/.test(await P.textContent('#toast'))), 'a toast says what the weather does');
  ok(s.blinds.length === 4 && (await P.$$('#hand .card.blind')).length === 1 && (await P.$$('#hand .card')).length === 7, 'one blind card, face down, in your 7 cards');
  ok(await P.evaluate(() => { const c = document.querySelector('#hand .card.blind'); return c && !c.dataset.id ? true : c.textContent.includes('?') }), 'the blind card shows a question mark, not its face');
  ok(await P.evaluate(() => { const h = [...document.querySelectorAll('#hand .card')]; return h[h.length - 1].classList.contains('blind') }), 'the blind card sits at the end of your hand');
  // tapping the blind card early is refused
  await P.evaluate(() => { const s = __lc.G.s; s.turn = 0; s.drew = null; s.pile = null; window.dispatchEvent(new Event('resize')) });
  await P.click('#hand .card.blind', { force: true });
  ok(await until(async () => /only be played last/.test(await P.textContent('#toast'))), 'the blind card can only be played last');
  // the chip explains itself
  await P.click('#wChip'); ok(await until(async () => /:/.test(await P.textContent('#toast'))), 'tapping the weather chip explains it');
  // Fog hides the top card
  await P.evaluate(() => { const s = __lc.G.s; s.weather = 'fog'; window.dispatchEvent(new Event('resize')) });
  ok(await until(() => P.isVisible('#disc .fogCard')) && (await P.$$('#disc .card:not(.fogCard)')).length === 0, 'Fog: the top card is hidden, only its colour shows');
  await P.screenshot({ path: shot('twists-fog-phone') });
  // a wrong guess in the fog: +1 card and the turn passes
  const guess = await P.evaluate(() => { const s = __lc.G.s; s.turn = 0; s.drew = null; s.pile = null; const id = s.seats[0].hand.find(h => !__lc.E.isBlind(s, h) && __lc.E.card(h).c && __lc.E.card(h).c !== s.color && !__lc.E.canPlay(s, 0, h)); window.dispatchEvent(new Event('resize')); return id });
  if (guess != null) {
    const n0 = (await S(P)).seats[0].hand.length;
    await P.click(`#hand [data-id="${guess}"]`, { force: true });
    ok(await until(async () => { const t = await S(P); return t.seats[0].hand.length === n0 + 1 && t.turn !== 0 }), 'a wrong guess in the fog: +1 card, and the turn passes');
    ok(await until(async () => /fog/.test(await P.textContent('#toast'))), 'a toast says the guess missed');
  } else ok(true, 'no card to guess with');
  // Echo cards: a purple card with the echo sign
  await P.evaluate(() => { const s = __lc.G.s; s.weather = null; s.seats[0].hand[0] = 1000; s.seats[0].hand[1] = 1003; window.dispatchEvent(new Event('resize')) });
  ok(await until(async () => (await P.$$('#hand .card.echo')).length === 2), 'Echo cards show in your hand');
  ok(await P.evaluate(() => document.querySelector('#hand .card.echo').textContent.includes('↻')), 'an Echo card has the ↻ sign');
  await P.screenshot({ path: shot('twists-hand-phone') });
  // play the round out: no errors
  for (let k = 0; k < 900 && !(await S(P)).over; k++) { await move(P); await wait(30) }
  s = await S(P); ok(!!s.over, 'the round ends with twists on');
  ok(await until(() => P.isVisible('#modal:not(.hidden) .score')), 'the scores show');
  await P.close();

  /* 3. the end of a round won on a blind card says double */
  {
    const { p: Q } = await mk('blindwin', DESK);
    await Q.click('[data-mode=classic]'); await Q.click('[data-tw=blind]'); await Q.click('#goSolo');
    await Q.evaluate(() => { const s = __lc.G.s, E = __lc.E; s.turn = 0; s.drew = null; s.pile = null; s.open = null;
      const keep = s.seats[0].hand.find(h => E.isBlind(s, h)); for (const h of s.seats[0].hand) if (h !== keep) s.deck.push(h);
      s.seats[0].hand = [keep]; s.seats[0].called = true; s.color = E.card(keep).c || s.color;
      if (E.card(keep).c && E.card(keep).c !== s.color) s.color = E.card(keep).c; window.dispatchEvent(new Event('resize')) });
    await Q.screenshot({ path: shot('twists-blind-desk') });
    await Q.click('#hand .card.blind', { force: true });
    if (await Q.evaluate(() => __lc.G.s.seats[0].hand.length && __lc.E.isWild(__lc.G.s.seats[0].hand[0]) === false && !__lc.G.s.over)) await wait(10);
    ok(await until(async () => (await S(Q)).over && (await S(Q)).over.blind), 'going out on the blind card: the round is won with double points');
    ok(await until(async () => /double/i.test(await Q.textContent('#modal'))), 'the scores say the points are doubled');
    await Q.screenshot({ path: shot('twists-blind-win-desk') });
    // How to Play has the twists, with a real Echo card
    await Q.evaluate(() => { document.getElementById('modal').classList.add('hidden'); __lc.show('home') }); await Q.click('#hHow');
    ok(await until(async () => /Table twists/.test(await Q.textContent('body'))), 'How to Play explains the table twists');
    ok(await Q.evaluate(() => [...document.querySelectorAll('.card.echo')].some(c => c.offsetParent)), 'How to Play shows an Echo card');
    ok(await Q.evaluate(() => /Heatwave/.test(document.body.textContent) && /Fog/.test(document.body.textContent) && /Wind/.test(document.body.textContent) && /Blind/.test(document.body.textContent)), 'every weather and the Blind card are explained');
    await Q.screenshot({ path: shot('twists-how-desk'), fullPage: true });
    await Q.close();
  }

  /* 4. a room: the host chooses twists, the guest sees them, the game uses them */
  {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1100, height: 800 } });
    const tab = async as => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(as + ': ' + e.message));
      await p.goto(`http://localhost:8765/games/lastcard/?net=local&fast&as=${as}`);
      await p.evaluate(() => localStorage.setItem('nexellant-lastcard-setup', JSON.stringify({ mode: 'classic', way: 'online', target: 0, timer: 0, bots: 0 })));
      await p.reload(); await p.click('[data-mode=classic]'); await p.waitForSelector('#mkPriv'); return p };
    const A = await tab('Ana'), B = await tab('Ben');
    await A.click('#mkPriv'); await A.waitForSelector('#room:not(.hidden) .code');
    const code = (await A.textContent('.code')).trim();
    await B.fill('#joinCode', code); await B.click('#joinGo');
    ok(await until(async () => (await A.$$('#roomBox .pl')).length === 2), 'the guest joins the room');
    ok(await A.isVisible('#roomBox [data-tw=echo]') && !(await B.$('#roomBox [data-tw]')), 'only the host can switch twists');
    await A.click('#roomBox [data-tw=echo]'); await A.click('#roomBox [data-tw=weather]');
    ok(await until(async () => /Table twists: .*Weather.*Echo/.test(await B.textContent('#roomBox'))), 'the guest sees which twists are on');
    await A.click('#startBtn');
    ok(await until(async () => { const t = await S(B); return t && t.tw && t.tw.echo && t.tw.weather && !t.tw.blind && !!t.weather }), 'the room game uses the host\'s twists');
    ok(await until(() => B.isVisible('#wChip')), 'the guest sees the weather chip');
    await ctx.close();
  }

  ok(errs.length === 0, 'no page errors: ' + errs.slice(0, 3).join(' | '));
  console.log('errors:', errs.length ? errs.join('\n') : 'none');
  await b.close();
  console.log(fail ? `${fail} of ${pass + fail} FAILED` : `ALL ${pass} PASS`);
  process.exit(fail ? 1 : 0);
})();
