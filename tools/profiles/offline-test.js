// Save and send later: comments, reactions, game-page comments and room messages written with no internet wait on
// the device (⏳) and go out when the internet is back. Runs against the test server (tools/profiles/server.mjs).
//   NODE_PATH=$(npm root -g) node tools/profiles/offline-test.js [http://127.0.0.1:8770]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8770';
let fails = 0, n = 0; const errors = [];
const ok = (c, what) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + what); if (!c) fails++ };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch();
  async function person(name) { const ctx = await browser.newContext({ serviceWorkers: 'block' }); const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(name + ': ' + e.message));
    await page.route(/supabase\.co|cdnjs/, r => r.abort());
    await page.goto(BASE + '/index.html?net=local#/profile'); await page.fill('#vName', name); await page.fill('#vEmail', name.toLowerCase() + '@made.up'); await page.fill('#vPw', 'secret1'); await page.fill('#vPw2', 'secret1'); await page.click('[data-act=signup]');
    await page.waitForSelector('.pf-hero h1'); const code = await page.evaluate(() => JSON.parse(localStorage.getItem(NX.pkey)).code);
    return { name, ctx, page, code } }
  const pid = async u => { for (let i = 0; i < 40; i++) { const p = await u.page.evaluate(() => JSON.parse(localStorage.getItem(NX.pkey)).pid); if (p) return p; await wait(150) } return '' };
  const follow = async (u, v) => { await u.page.evaluate(() => NX.go('friends')); await u.page.fill('#vFollow', v.code); await u.page.click('[data-act=follow]'); await wait(1800) };
  const go = async (u, h) => { await u.page.evaluate(h => { location.hash = h }, h); await wait(700) };
  const offline = async u => { await u.page.route(/rest\/v1|api\//, r => r.abort());
    await u.page.evaluate(() => { window.__off = true; Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => !window.__off }); dispatchEvent(new Event('offline')) }) };
  const online = async u => { await u.page.unroute(/rest\/v1|api\//); await u.page.evaluate(() => { window.__off = false; dispatchEvent(new Event('online')) }) };
  const G = 'GRIDLOCK';
  const ann = await person('Ann'), ben = await person('Ben');
  await follow(ann, ben); await follow(ben, ann); await follow(ann, ben);
  const annPid = await pid(ann);
  // Ben looks at Ann's profile and a game page while online
  await go(ben, '#/profile/' + annPid); await ben.page.waitForSelector('#pfCm', { timeout: 8000 }).catch(() => {});
  ok(await ben.page.locator('#pfCm').count() === 1, 'online: Ben can comment on his friend Ann');
  await go(ben, '#/game/' + G); await ben.page.waitForSelector('#gcText', { timeout: 8000 }).catch(() => {});
  // no internet
  await offline(ben);
  await go(ben, '#/friends'); await go(ben, '#/profile/' + annPid); await wait(800);
  const t1 = await ben.page.textContent('#profileView, main').catch(() => '');
  ok(/You're offline: this is what you saw last time/.test(t1), 'offline: Ann\'s page shows from Ben\'s last visit');
  await ben.page.fill('#pfCm', 'Hello from the train'); await ben.page.click('[data-pf=comment]'); await wait(400);
  ok(/Waiting to send[\s\S]*Hello from the train|Hello from the train/.test(await ben.page.textContent('.pf-c')), 'the comment shows at once, waiting to send');
  ok(await ben.page.locator('text=⏳ Waiting to send').count() === 1, 'marked ⏳ Waiting to send');
  const rx = ben.page.locator('[data-pfrx]').first(); if (await rx.count()) { await rx.click(); await wait(300) }
  ok(await ben.page.evaluate(() => import(NX.root + 'nx/db.js').then(D => D.outbox().length)) === 2, 'the comment and a reaction wait on the device');
  await go(ben, '#/game/' + G); await wait(600);
  ok(/comments from your last visit/.test(await ben.page.textContent('#gameComments')), 'offline: the game page shows comments from last time');
  await ben.page.fill('#gcText', 'Mirrors are cool'); await ben.page.click('[data-gcpost]'); await wait(500);
  ok(/Waiting to send/.test(await ben.page.textContent('#gameComments')) && /Mirrors are cool/.test(await ben.page.textContent('#gameComments')), 'the game comment waits too');
  // a room message offline
  await go(ann, '#/rooms'); await ann.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /create|new room/i.test(x.textContent)); if (b) b.click() }); await wait(400);
  { const nm = ann.page.locator('#rNew, #rName, input[placeholder*="name" i]').first(); if (await nm.count()) { await nm.fill('Maze Club'); await nm.press('Enter') } } await wait(2500);
  const roomId = await ann.page.evaluate(() => (JSON.parse(localStorage.getItem(NX.pkey)).rooms[0] || {}).id);
  await go(ann, '#/room/' + roomId); await offline(ann); await wait(500);
  ok(await ann.page.locator('#rSay:not([disabled])').count() === 1, 'offline: the room message box still works');
  await ann.page.fill('#rSay', 'See you at 6'); await ann.page.press('#rSay', 'Enter'); await wait(400);
  ok(/waiting to send/.test(await ann.page.textContent('#rChat')), 'the room message waits (⏳)');
  await online(ann); await wait(3500);
  ok(!/waiting to send/.test(await ann.page.textContent('#rChat')) && /See you at 6/.test(await ann.page.textContent('#rChat')), 'back online: the room message is sent');
  // back online: everything goes out
  await online(ben); await wait(4000);
  ok(await ben.page.evaluate(() => import(NX.root + 'nx/db.js').then(D => D.outbox().length)) === 0, 'back online: nothing is left waiting');
  ok(/Mirrors are cool/.test(await ben.page.textContent('#gameComments')) && !/Waiting to send/.test(await ben.page.textContent('#gameComments')), 'the game comment is posted');
  await go(ann, '#/profile'); await wait(1500);
  ok(/Hello from the train/.test(await ann.page.textContent('body')), 'Ann sees Ben\'s comment from the train');
  ok(!errors.length, 'no page errors ' + errors.join(' | '));
  console.log(fails ? fails + ' FAILED of ' + n : 'ALL ' + n + ' PASS'); await browser.close() })();
