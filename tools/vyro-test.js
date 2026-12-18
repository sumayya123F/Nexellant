// VYRO Ball Studio (the same ball and shop as GRIDLOCK: colours, patterns, decorations, try before you buy) and pickups that pay coins.
// Run with a static server on the site folder:  python3 -m http.server 8765  then  node tools/vyro-test.js [http://127.0.0.1:8765]
const { chromium } = require('playwright');
const BASE = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('FAIL', m) } };

(async () => {
  const b = await chromium.launch();
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 780 }]) {
    const p = await (await b.newContext({ viewport: size })).newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    // an earlier save that used one of the old free colours
    await p.addInitScript(() => { if (!sessionStorage.getItem('vyro-test')) { sessionStorage.setItem('vyro-test', 1); sessionStorage.setItem('vyro', JSON.stringify({ col: 'mint', tut: true })); localStorage.setItem('nexellant-coins', '0') } });
    await p.goto(BASE + '/games/vyro/index.html'); await p.waitForFunction(() => window.__vyro);
    const V = (f, a) => p.evaluate(f, a);
    const tag = ' (' + size.width + ')';
    const GL = () => V(() => JSON.parse(localStorage.getItem('gridlock-ball')) || {});
    ok(await V(() => __vyro.LOOK.col) === '#5fe0b8', 'a ball from the old VYRO studio (Mint) becomes the shared ball' + tag);

    // the studio: Colour first, every swatch, any colour, hex
    await V(() => __vyro.openStudio()); await p.waitForTimeout(200);
    ok((await p.locator('#sTabs button').allTextContents()).join(' ') === 'Colour Pattern Decoration Finish', 'four tabs, Colour first' + tag);
    ok(await p.locator('#sItems [data-c=col][data-cv]').count() === 19 && await p.locator('#sItems [data-c=col2][data-cv]').count() === 19, 'the same 19 swatches as GRIDLOCK for both colours' + tag);
    ok(await p.locator('#sItems input[type=color]').count() === 2 && await p.locator('#sItems .hexin').count() === 2, 'Any colour and Hex for both colours' + tag);
    await p.click('#sItems [data-c=col][data-cv="#8b5a2b"]');
    ok(await V(() => __vyro.LOOK.col) === '#8b5a2b' && (await GL()).col === '#8b5a2b' && await V(() => !!__vyro.ballMat.map), 'brown is free, goes on the ball and is saved as the GRIDLOCK ball too' + tag);
    await p.fill('#sItems .hexin[data-hex=col]', '3af');
    ok(await V(() => __vyro.LOOK.col) === '#33aaff', 'a typed short code (3af) works' + tag);
    await p.fill('#sItems .hexin[data-hex=col]', 'zz99');
    ok(await V(() => __vyro.LOOK.col) === '#33aaff' && await p.locator('#sItems .hexin.bad').count() === 1, 'a wrong code is marked and changes nothing' + tag);
    await p.click('#sItems [data-c=col2][data-cv="#ffd23f"]');
    ok(await V(() => __vyro.LOOK.col2) === '#ffd23f', 'second colour chosen' + tag);
    ok(/Gold Leaf/.test(await p.textContent('#sItems')) && /💎 3/.test(await p.textContent('#sItems')), 'special colours still cost gems' + tag);

    // patterns: the same shop as GRIDLOCK, try before you buy
    await p.click('#sTabs [data-t=pat]');
    ok(await p.locator('#sItems [data-id]').count() === 16 && /Belt/.test(await p.textContent('#sItems')) && /Starlight/.test(await p.textContent('#sItems')), 'all 16 patterns: GRIDLOCK’s and the gem ones' + tag);
    await p.click('#sItems [data-id=dots]');
    ok(await V(() => __vyro.trying) === 'dots' && await V(() => __vyro.look().pat) === 'dots', 'tapping Polka dots tries it on' + tag);
    ok(await p.locator('#buyBtn[disabled]').count() === 1 && /35 more coins/.test(await p.textContent('#sTry')), 'with no coins, Buy is greyed out and says how many are needed' + tag);
    await p.click('#offBtn');
    ok(await V(() => __vyro.trying) === null && await V(() => __vyro.LOOK.pat) === 'plain', 'Take it off' + tag);
    await V(() => { localStorage.setItem('nexellant-coins', '100'); __vyro.paintStudio() });
    await p.click('#sItems [data-id=dots]'); await p.click('#buyBtn');
    ok(await V(() => __vyro.LOOK.pat) === 'dots' && (await GL()).owned.includes('dots') && await V(() => localStorage.getItem('nexellant-coins')) === '65', 'buying Polka dots costs 35 coins and wears it' + tag);

    // decorations
    await p.click('#sTabs [data-t=deco]');
    ok(await p.locator('#sItems [data-id]').count() === 8, 'None and seven decorations' + tag);
    await p.click('#sItems [data-id=star]'); await p.click('#buyBtn');
    ok(await V(() => __vyro.LOOK.deco) === 'star' && await V(() => localStorage.getItem('nexellant-coins')) === '40', 'a Star decoration for 25 coins' + tag);
    // trying something on and leaving takes it off
    await p.click('#sItems [data-id=crown]');
    ok(await V(() => __vyro.look().deco) === 'crown', 'the Crown is tried on' + tag);
    await V(() => __vyro.closeStudio());
    ok(await V(() => __vyro.trying) === null && await V(() => __vyro.look().deco) === 'star' && /Polka dots · Star/.test(await p.textContent('#myBallLine')), 'leaving the studio takes off what was only tried on; the menu names the look' + tag);
    // gem items still work
    await V(() => { __vyro.S.gems = 3; __vyro.openStudio() });
    await p.click('#sTabs [data-t=col]'); await p.click('#sItems [data-id=ruby]'); await p.click('#buyBtn');
    ok(await V(() => __vyro.LOOK.spc) === 'ruby' && await V(() => __vyro.LOOK.col) === '#e0245e' && await V(() => __vyro.S.gems) === 0, 'Ruby still costs 3 gems' + tag);
    await p.click('#sItems [data-c=col][data-cv="#2ec27e"]');
    ok(await V(() => __vyro.LOOK.spc) === 'own' && await V(() => __vyro.LOOK.owned.includes('ruby')), 'a plain colour takes Ruby off, and Ruby stays yours' + tag);
    await p.click('#sItems [data-id=ruby]');
    ok(await V(() => __vyro.LOOK.spc) === 'ruby' && await V(() => __vyro.S.gems) === 0, 'and wearing it again is free' + tag);
    // GRIDLOCK shows the same ball
    if (size.width > 1000) {
      const g = await p.context().newPage(); await g.route(/supabase|cdnjs/, r => r.abort());
      await g.goto(BASE + '/games/gridlock/'); await g.waitForTimeout(1500);
      ok(/Ruby · Polka dots · Star/.test(await g.textContent('#myBallInfo')), 'GRIDLOCK shows the same ball: ' + (await g.textContent('#myBallInfo')));
      await g.evaluate(() => document.getElementById('myBall').click()); await g.waitForTimeout(800);
      await g.evaluate(() => document.querySelector('#tabBody [data-c=col][data-v="#ff6fb5"]').click());
      await g.close(); await V(() => __vyro.paintMenu());
      ok(await V(() => __vyro.LOOK.col) === '#ff6fb5' && await V(() => __vyro.LOOK.pat) === 'dots', 'pink chosen in GRIDLOCK is VYRO’s ball too' + tag);
    }
    await V(() => __vyro.closeStudio());

    // pickups are coins: once each, live in the HUD, never in the practice run
    // grab(same): put the ball on a shell and roll a moment, all at once (the game keeps rolling between checks, into the next shell)
    const grab = same => V(same => { const v = __vyro, w = () => +localStorage.getItem('nexellant-coins');
      const o = same ? v.OBJ.find(o => o.k === 'shell' && o.taken) : v.OBJ.find(o => o.k === 'shell' && !o.taken && o.s > v.st.s + 3); if (!o) return null;
      if (same) o.taken = false;
      const c0 = v.st.coins, w0 = w(), L = v.lane(o.s, o.b || 0); Object.assign(v.st, { s: o.s - .05, x: L.x + (o.u || 0), y: L.y + .5, vy: 0, vx: 0, kx: 0 }); v.sim(2);
      return { taken: o.taken, dc: v.st.coins - c0, dw: w() - w0, hud: document.getElementById('runCoins').textContent, coins: v.st.coins } }, !!same);
    const seek = (step, n) => V(([step, n]) => { const v = __vyro; for (let i = 0; i < 40 && !v.OBJ.some(o => o.k === 'shell' && o.s > v.st.s + 3); i++) { v.st.s += step; v.sim(n) } }, [step, n]);
    await V(() => __vyro.startRun()); await seek(40, 30);
    let g = await grab();
    ok(g && g.taken, 'a shell can be picked up' + tag);
    ok(g && g.dc === 1 && g.dw === 1 && g.hud === '🪙 ' + g.coins, 'a shell is 1 coin, straight away, and the HUD counts it' + tag);
    ok(await V(() => __vyro.S.gems) === 0, 'shells are not gems' + tag);
    // the end of an Endless run says what the pickups paid
    await V(() => { const v = __vyro; v.st.x += 60; v.sim(900) }); await p.waitForTimeout(300);
    ok(await V(() => __vyro.state) === 'over' && /🪙 \d+ from shells/.test(await p.textContent('#overSub')) && /\+\d+ 🪙/.test(await p.textContent('#overBest')), 'the end card shows the coins from shells and the total' + tag);
    // a level: a shell that comes back after a fall doesn't pay twice
    await V(() => __vyro.playLevel(0)); await seek(40, 30);
    g = await grab();
    ok(g && g.taken && g.dc === 1 && g.dw === 1, 'a shell in a level is 1 coin' + tag);
    g = await grab(true);
    ok(g && g.taken && g.dc === 0 && g.dw === 0, 'the same shell again (after a fall) pays nothing more' + tag);
    // the practice run pays no coins
    await V(() => __vyro.startPractice()); await p.waitForTimeout(100);
    if (await V(() => !!(__vyro.LV && __vyro.LV.tut))) { await seek(30, 20); g = await grab(); if (g) ok(g.taken && g.dw === 0, 'shells in the practice run are not paid' + tag) }
    ok(errs.length === 0, 'no page errors' + tag + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    if (size.width === 390) { await V(() => { __vyro.openStudio() }); await p.click('#sTabs [data-t=pat]'); await p.screenshot({ path: process.env.SHOT || '/tmp/vyro-studio.png' }) }
    await p.close();
  }
  await b.close();
  console.log(fails ? `${fails} of ${fails + passes} FAILED` : `ALL ${passes} PASS`);
  process.exit(fails ? 1 : 0);
})();
