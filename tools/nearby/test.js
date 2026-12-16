// Nearby play: a host and two guests pair through the QR codes (the "scan" is fed the code text), then talk.
// Run: python3 -m http.server 8765 (repo root), then node tools/nearby/test.js
const { chromium } = require('playwright');
let ok = 0, bad = 0; const t = (c, m) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const U = 'http://127.0.0.1:8765/tools/nearby/demo.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const errs = [];
  const mk = async (name, offline) => { const ctx = await b.newContext({ serviceWorkers: 'block', permissions: ['camera'] }); await ctx.route(u => !/^http:\/\/127\.0\.0\.1/.test(u.href), r => r.abort());   // no internet: only the local network works
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message)); await p.goto(U + '?name=' + name); return p };
  const H = await mk('Ana', true), G1 = await mk('Ben', true), G2 = await mk('Cy', true);
  await H.click('#h'); await H.waitForFunction(() => NB.__test.code(), null, { timeout: 15000 });
  const qrOk = await H.evaluate(async () => { const cv = document.querySelector('.nb-qr'); const x = cv.getContext('2d'); const d = x.getImageData(0, 0, cv.width, cv.height); const r = jsQR(d.data, d.width, d.height); return !!r && r.data === NB.__test.code() });
  t(qrOk, 'the QR code on screen reads back as the same code');
  t((await H.evaluate(() => NB.__test.code().length)) < 900, 'the code is small enough to scan (' + await H.evaluate(() => NB.__test.code().length) + ' characters)');
  await H.screenshot({ path: require('os').tmpdir() + '/nearby-host.png' });
  for (const [G, n] of [[G1, 'Ben'], [G2, 'Cy']]) {
    const offer = await H.evaluate(() => NB.__test.code());
    await G.click('#j'); await G.waitForSelector('.nb-scanbox'); await G.evaluate(c => NB.__test.scan(c), offer);
    await G.waitForFunction(() => NB.__test.code(), null, { timeout: 15000 });
    if (n === 'Ben') await G.screenshot({ path: require('os').tmpdir() + '/nearby-guest.png' });
    const ans = await G.evaluate(() => NB.__test.code());
    await H.evaluate(c => NB.__test.scan(c), ans);
    await G.waitForFunction(() => window.net && window.net.roster().length > 1, null, { timeout: 20000 }).catch(() => {});
    t(await G.evaluate(() => !!window.net && window.net.role === 'guest'), n + ' joined the host with no internet');
    await H.waitForFunction(c => NB.__test.code() && NB.__test.code() !== c, offer, { timeout: 15000 }).catch(() => {}) }
  await H.waitForTimeout(500);
  t((await H.evaluate(() => net.roster().map(p => p.name).join(','))) === 'Ana,Ben,Cy', 'host sees Ana, Ben, Cy');
  t((await G2.evaluate(() => net.roster().map(p => p.name).join(','))) === 'Ana,Ben,Cy', 'guest sees everyone too');
  t(await H.evaluate(() => /Done — start playing/.test(document.querySelector('.nb-done').textContent)), 'host can start playing');
  await H.click('.nb-done');
  await G1.evaluate(() => net.send('p', { x: 1 })); await H.evaluate(() => net.send('g', { go: true }));
  await G1.evaluate(() => net.track({ name: 'Ben', st: 'ready' }));
  await H.waitForTimeout(600);
  t(await H.evaluate(() => got.some(([e, p]) => e === 'p' && p.x === 1 && p.id)), 'host gets a guest message, with who sent it');
  t(await G2.evaluate(() => got.some(([e, p]) => e === 'p' && p.x === 1)), 'the host passes it on to the other guest');
  t(await G1.evaluate(() => got.some(([e, p]) => e === 'g' && p.go)) && await G2.evaluate(() => got.some(([e, p]) => e === 'g' && p.go)), 'host messages reach every guest');
  t(!(await G1.evaluate(() => got.some(([e]) => e === 'p'))), 'a guest doesn’t get its own message back');
  t(await G2.evaluate(() => net.roster().find(p => p.name === 'Ben').st === 'ready'), 'a guest’s status change reaches the others');
  t(await G1.evaluate(() => net.roster().some(p => p.id === net.id && p.name === 'Ben')), 'a guest finds itself in the list by its own id');
  await H.evaluate(() => { const ben = net.roster().find(p => p.name === 'Ben'); net.sendTo(ben.id, 'hand', { cards: [1, 2] }) });
  await G1.evaluate(() => net.sendTo('', 'secret', { k: 1 })); await H.waitForTimeout(600);
  t(await G1.evaluate(() => got.some(([e, p]) => e === 'hand')) && !(await G2.evaluate(() => got.some(([e]) => e === 'hand'))), 'the host can send to one player only');
  t(await H.evaluate(() => got.some(([e]) => e === 'secret')) && !(await G2.evaluate(() => got.some(([e]) => e === 'secret'))), 'a guest can send to the host only');
  await G2.evaluate(() => net.leave()); await H.waitForTimeout(1500);
  t((await H.evaluate(() => net.roster().length)) === 2, 'a guest who leaves drops off the list');
  await H.evaluate(() => net.leave()); await G1.waitForFunction(() => window.dropped, null, { timeout: 8000 }).catch(() => {});
  t(await G1.evaluate(() => !!window.dropped), 'guests hear when the host leaves');
  // wrong codes
  const G3 = await mk('Dee', true); await G3.click('#j'); await G3.waitForSelector('.nb-scanbox');
  await G3.evaluate(() => NB.__test.scan('hello')); await G3.waitForTimeout(300);
  t(/isn’t a Nexellant/.test(await G3.innerText('.nb-pn')), 'a random QR code is refused politely');
  t(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(bad ? bad + ' FAILED' : 'ALL ' + ok + ' PASS'); await b.close() })();
