// VYRO play together: two tabs talk over BroadcastChannel (?net=local). One makes a Level race room, the other joins with its code,
// both get ready, the race starts on both, each sees the other's ghost, and the race line shows both balls with how far apart they are.
// Run with a static server on the site folder:  python3 -m http.server 8765  then  node tools/vyro-raceline-test.js [http://127.0.0.1:8765]
const { chromium } = require('playwright');
const BASE = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('FAIL', m) } };

(async () => {
  const b = await chromium.launch();
  for (const phone of [false, true]) {
    const c = await b.newContext(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 900, height: 640 } });
    await c.addInitScript(() => { try { sessionStorage.setItem('vyro', JSON.stringify({ tut: true })) } catch (e) {} });
    const errs = [], P = [], size = phone ? 'phone' : 'desktop';
    for (const nm of ['Ana', 'Ben']) { const q = await c.newPage(); q.on('pageerror', e => errs.push(nm + ': ' + e.message)); await q.goto(BASE + '/games/vyro/index.html?net=local'); await q.waitForFunction(() => window.__vyro); P.push(q) }
    for (const [i, q] of P.entries()) {
      await q.evaluate(() => document.getElementById('mpBtn').click()); await q.waitForTimeout(300);
      await q.click('#modeCards button >> nth=0'); await q.waitForTimeout(300);
      await q.fill('#nameIn', ['Ana', 'Ben'][i]); await q.dispatchEvent('#nameIn', 'change')
    }
    await P[0].click('#createBtn'); await P[0].waitForTimeout(1200);
    const code = (await P[0].$eval('#roomName', e => e.innerText)).replace(/\W/g, '').slice(-4);
    await P[1].fill('#codeIn', code); await P[1].click('#joinBtn'); await P[1].waitForTimeout(1500);
    ok(/Ben/.test(await P[0].$eval('#roster', e => e.innerText)), `${size}: Ben joined Ana's room ${code}`);
    for (const q of P) await q.click('#readyBtn');
    await P[0].waitForTimeout(600); await P[0].click('#startBtn'); await P[0].waitForTimeout(5000);
    ok((await Promise.all(P.map(q => q.evaluate(() => __vyro.state)))).every(s => s === 'play'), `${size}: the race started on both`);
    await P[0].evaluate(() => { __vyro.st.s = 160 }); await P[0].waitForTimeout(2000);   // Ana far ahead, out of Ben's sight
    const line = await Promise.all(P.map(q => q.evaluate(() => { const el = document.getElementById('mpLine'); return { shown: getComputedStyle(el).display !== 'none', dots: [...el.querySelectorAll('.mpd')].map(d => ({ left: parseFloat(d.style.left), tag: d.innerText })) } })));
    ok(line.every(l => l.shown && l.dots.length === 2), `${size}: both tabs show the race line with two balls`);
    const ana = line[0].dots, ben = line[1].dots;
    ok(ana.some(d => d.tag === 'You' && d.left > 30) && ana.some(d => /^Ben · \d+ m behind$/.test(d.tag) && d.left < 15), `${size}: Ana sees herself ahead and Ben behind (${JSON.stringify(ana)})`);
    ok(ben.some(d => d.tag === 'You' && d.left < 15) && ben.some(d => /^Ana · \d+ m ahead$/.test(d.tag) && d.left > 30), `${size}: Ben sees Ana ahead (${JSON.stringify(ben)})`);
    // the line clears the top pills: the labels don't sit on the status bar or the clock
    const clear = await P[1].evaluate(() => { const r = e => document.getElementById(e).getBoundingClientRect(), labs = [...document.querySelectorAll('#mpLine .mpd i')].map(i => i.getBoundingClientRect()), over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      return labs.every(l => !over(l, r('mpBar')) && !over(l, r('hud'))) });
    ok(clear, `${size}: the race line's names don't cover the status bar or the timer`);
    ok(!errs.length, `${size}: no page errors ${errs.join(' | ')}`);
    await c.close()
  }
  await b.close();
  console.log(fails ? `${fails} FAILED, ${passes} passed` : `ALL ${passes} PASS`); process.exit(fails ? 1 : 0)
})();
