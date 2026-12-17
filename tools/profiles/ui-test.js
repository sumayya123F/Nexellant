// Drives the profile pages in a browser against the test server (tools/profiles/server.mjs), as four people.
//   NODE_PATH=$(npm root -g) node tools/profiles/ui-test.js [http://127.0.0.1:8770] [screenshot folder]
const { chromium, devices } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8770', SHOTS = process.argv[3] || '';
let fails = 0, n = 0; const errors = [];
const ok = (c, what) => { n++; if (!c) { fails++; console.log('FAIL', what) } };
const setAi = o => fetch(BASE + '/__test/ai', { method: 'POST', body: JSON.stringify(o) });
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  async function person(name, opts) { const ctx = await browser.newContext({ serviceWorkers: 'block', ...(opts || {}) }); const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push(name + ' console: ' + m.text()) });
    await page.route(/supabase\.co|cdnjs/, r => r.abort());
    await page.goto(BASE + '/index.html?net=local#/profile'); await page.fill('#vName', name); await page.fill('#vEmail', name.toLowerCase() + '@made.up'); await page.fill('#vPw', 'secret1'); await page.fill('#vPw2', 'secret1'); await page.click('[data-act=signup]');
    await page.waitForSelector('.pf-hero h1'); const code = await page.evaluate(() => JSON.parse(localStorage.getItem(NX.pkey)).code);
    return { name, ctx, page, code } }
  const pid = async u => { for (let i = 0; i < 40; i++) { const p = await u.page.evaluate(() => JSON.parse(localStorage.getItem(NX.pkey)).pid); if (p) return p; await wait(150) } return '' };
  const follow = async (u, v) => { await u.page.evaluate(() => NX.go('friends')); await u.page.fill('#vFollow', v.code); await u.page.click('[data-act=follow]'); await wait(1800) };
  const go = async (u, h) => { await u.page.evaluate(h => { location.hash = h }, h); await wait(500) };

  // some progress on Ann's device, so her profile has games and achievements
  const ann = await person('Ann');
  await ann.page.evaluate(() => { localStorage.setItem('gridlock-progress', JSON.stringify({ done: ['a', 'b', 'c'], best: {} })); localStorage.setItem('nexellant-played', JSON.stringify({ GRIDLOCK: { n: 4, last: Date.now() }, VYRO: { n: 1, last: Date.now() - 1e5 } })); localStorage.setItem('petalpop-progress', JSON.stringify({ stars: { 1: 3 } })) });
  await ann.page.reload(); await ann.page.waitForSelector('.pf-hero h1');
  const ben = await person('Ben'), cat = await person('Cat'), dan = await person('Dan');
  ok(await ann.page.textContent('.pf-hero h1') === 'Ann', 'Ann sees her name at the top');
  ok(await ann.page.locator('.pf-game').count() >= 3, 'games played are listed');
  ok((await ann.page.textContent('body')).includes('First Exit') && await ann.page.locator('.pf-a:not(.off)').count() >= 3, 'achievements are earned from game saves');
  ok(!(await ann.page.locator('.pf-hero').textContent()).includes(ann.code), 'the friend code isn\'t in the profile header');
  await ann.page.waitForLoadState('networkidle');   // everything has loaded, as when a person starts typing
  // edit name and bio
  await ann.page.click('[data-pf=edit]'); await wait(100); await ann.page.fill('#pfBio', 'I love mazes'); await ann.page.click('[data-pf=save]'); for (let i = 0; i < 40 && (await ann.page.textContent('.pf-bio').catch(() => '')) !== 'I love mazes'; i++) await wait(100);
  const bioT = await ann.page.textContent('.pf-bio'); ok(bioT === 'I love mazes', 'bio saved: ' + bioT);
  await ann.page.click('[data-pf=edit]'); await wait(100); await ann.page.fill('#pfBio', 'still typing'); await ann.page.evaluate(() => dispatchEvent(new Event('nx-outbox'))); await wait(200);
  ok(await ann.page.inputValue('#pfBio') === 'still typing', 'what you are typing stays when the page refreshes by itself'); await ann.page.click('[data-pf=cancel]');
  await ann.page.click('[data-pf=edit]'); await wait(100); await ann.page.fill('#pfBio', 'hey @Ben'); await ann.page.click('[data-pf=save]'); for (let i = 0; i < 40 && !(await ann.page.textContent('[data-pfmsg]').catch(() => '')).includes('Tagging'); i++) await wait(100);
  ok((await ann.page.textContent('[data-pfmsg]')).includes('Tagging'), 'no tagging in the bio'); await ann.page.click('[data-pf=cancel]');
  // a Nexellant picture
  await ann.page.click('[data-pf=pick]'); await ann.page.click('[data-pfav="game:GRIDLOCK"]'); await wait(300);
  ok(await ann.page.locator('.pf-hero .pf-av img[src*="gridlock/icon.png"]').count() === 1, 'a Nexellant picture becomes the avatar');

  // Ann and Ben follow each other; Cat follows Ann; Dan follows nobody
  await follow(ann, ben); await follow(ben, ann); await follow(cat, ann);
  const annPid = await pid(ann); ok(/^[0-9a-z]{12}$/.test(annPid), 'Ann\'s profile is in the database');
  await go(ben, '#/friends'); await wait(800);
  ok(await ben.page.locator(`[data-go="profile/${annPid}"]`).count() === 1, 'Friends has a Profile button');
  await ben.page.click(`[data-go="profile/${annPid}"]`); await ben.page.waitForSelector('.pf-hero h1');
  ok((await ben.page.textContent('body')).includes('Friends: you follow each other') && (await ben.page.textContent('.pf-bio')) === 'I love mazes', 'Ben sees Ann as a friend, with her bio');
  ok((await ben.page.textContent('body')).includes('First Exit'), 'and her achievements');
  ok(!(await ben.page.textContent('#profileView')).includes(ann.code), 'Ann\'s friend code isn\'t shown to Ben');
  // comments
  await setAi({ asks: true, found: null });
  await ben.page.fill('#pfCm', 'sauce?'); await ben.page.click('[data-pf=comment]'); await wait(1500);
  ok((await ben.page.textContent('body')).includes('That\'s the GRIDLOCK icon'), 'Nexellant Helper answers "sauce?" from the records');
  ok(await ben.page.locator('.pf-reply [data-go="game/GRIDLOCK"]').count() === 1, 'with a button to the game');
  await ben.page.fill('#pfCm', 'see you @Cat'); await ben.page.click('[data-pf=comment]'); await wait(300);
  ok(await ben.page.locator('.pf-c').count() === 1, 'tagging is refused');
  await ben.page.click('[data-pfrx="❤️"][data-pft="p"]'); await wait(800);
  ok((await ben.page.locator('[data-pfrx="❤️"][data-pft="p"]').textContent()).includes('1'), 'a heart on the profile');
  // Cat (a follower) sees games, not comments; Dan (no relation) sees only the name
  await go(cat, '#/profile/' + annPid); await cat.page.waitForSelector('.pf-hero h1');
  const ct = await cat.page.textContent('body');
  ok(ct.includes('First Exit') && ct.includes('Only friends see and write comments') && !ct.includes('sauce?') && await cat.page.locator('#pfCm').count() === 0, 'a follower sees gaming info only');
  await go(dan, '#/profile/' + annPid); await dan.page.waitForSelector('.pf-hero h1'); const dt = await dan.page.textContent('body');
  ok(dt.includes('shares their games') && !dt.includes('First Exit') && !dt.includes('I love mazes'), 'someone who doesn\'t follow sees only the name and picture');

  // Ann: the small number on Profile, then it clears when she opens her profile
  await go(ann, '#/'); await ann.page.reload(); await wait(2500);
  ok((await ann.page.textContent('#pfDot')) === '1' && await ann.page.locator('#pfDot.on').count() === 1, 'the sidebar shows 1 new comment');
  await go(ann, '#/profile'); await wait(1200);
  ok(await ann.page.locator('#pfDot.on').count() === 0, 'opening the profile clears it');
  ok((await ann.page.textContent('body')).includes('sauce?') && (await ann.page.textContent('body')).includes('Nexellant Helper'), 'Ann sees the comment and the answer');
  // Ann turns off Ben's comments
  await ann.page.click('.pf-tog'); await wait(800);
  await go(ben, '#/'); await go(ben, '#/profile/' + annPid); await ben.page.waitForSelector('.pf-hero h1'); await wait(500);
  ok((await ben.page.textContent('body')).includes('turned off your comments') && await ben.page.locator('#pfCm').count() === 0, 'a muted friend can\'t comment');
  await ann.page.click('.pf-tog'); await wait(600);
  // Ann deletes the Helper's answer
  const dels = await ann.page.locator('.pf-reply [data-pfdel]').count(); ann.page.once('dialog', d => d.accept()); await ann.page.click('.pf-reply [data-pfdel]'); await wait(800);
  ok(dels === 1 && await ann.page.locator('.pf-reply:not(.pf-ask)').count() === 0, 'the owner deletes the Helper\'s answer');

  // her own picture: upload (checked first)
  await ann.page.click('[data-pf=pick]'); await wait(300);
  ok(await ann.page.locator('[data-pf=upload]').count() === 1 && await ann.page.locator('[data-pf=camera]').count() === 1, 'Upload and Camera are there when the check is on');
  await setAi({ avatar: 'no' });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC', 'base64');
  ann.page.once('filechooser', fc => fc.setFiles({ name: 'me.png', mimeType: 'image/png', buffer: png })); await ann.page.click('[data-pf=upload]'); await wait(1500);
  ok((await ann.page.textContent('[data-pfmsg]')).includes('phone number'), 'an unsuitable picture is refused, with the reason');
  await setAi({ avatar: 'ok' }); await ann.page.fill('#pfSrc', 'drawn by me');
  ann.page.once('filechooser', fc => fc.setFiles({ name: 'me.png', mimeType: 'image/png', buffer: png })); await ann.page.click('[data-pf=upload]'); await wait(1500);
  ok(await ann.page.locator('.pf-hero .pf-av img[src^="data:image"]').count() === 1, 'an accepted picture becomes the avatar');
  await go(ben, '#/'); await go(ben, '#/profile/' + annPid); await ben.page.waitForSelector('.pf-hero h1');
  ok(await ben.page.locator('.pf-hero .pf-av img[src^="data:image"]').count() === 1, 'friends see the uploaded picture');
  await ben.page.fill('#pfCm', 'where is that pic from?'); await ben.page.click('[data-pf=comment]'); await wait(1500);
  ok((await ben.page.textContent('body')).includes('Ann uploaded this picture and credits: drawn by me. Ann or a friend can answer where it comes from.'), 'sauce? on an upload: Helper leaves the answer to people');
  // no paid key: the free check on the device (NSFWJS) is used instead, and the server checks its scores again
  await setAi({ key: 'none' }); await ann.page.route('**/vendor/nsfwjs/nsfwjs.min.js', r => r.abort()); await go(ann, '#/'); await ann.page.reload(); await go(ann, '#/profile'); await ann.page.waitForSelector('.pf-hero h1');
  await ann.page.click('[data-pf=pick]'); await wait(300);
  ann.page.once('filechooser', fc => fc.setFiles({ name: 'me.png', mimeType: 'image/png', buffer: png })); await ann.page.click('[data-pf=upload]');
  for (let i = 0; i < 40 && !/couldn't download/.test(await ann.page.textContent('[data-pfmsg]')); i++) await wait(250);
  ok(/couldn't download.*open it again/.test(await ann.page.textContent('[data-pfmsg]')), 'when the check can\'t download, the message says so and what to do');
  await ann.page.unroute('**/vendor/nsfwjs/nsfwjs.min.js');
  ok((await fetch(BASE + '/vendor/nsfwjs/model.min.js')).ok && (await fetch(BASE + '/vendor/nsfwjs/group1-shard1of1.min.js')).ok, 'the older checker files stay, for pages a browser saved before an update');
  await setAi({ key: 'none' }); await go(ann, '#/'); await ann.page.reload(); await go(ann, '#/profile'); await ann.page.waitForSelector('.pf-hero h1');
  await ann.page.click('[data-pf=pick]'); await wait(300);
  ok(await ann.page.locator('[data-pf=upload]').count() === 1 && /Your device checks it first/.test(await ann.page.textContent('body')) && /Never use a picture that shows your address/.test(await ann.page.textContent('body')), 'without the paid key, Upload is there with the free device check and a warning about personal details');
  for (let i = 0; i < 40 && !(await ann.page.evaluate(() => !!window.nsfwjs)); i++) await wait(250);
  ok(await ann.page.evaluate(() => !!window.nsfwjs), 'opening the picture picker gets the free check ready before a picture is chosen');
  const drawn = await ann.page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#9cf'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fc3'; x.beginPath(); x.arc(64, 64, 40, 0, 7); x.fill(); return c.toDataURL('image/png').split(',')[1] });
  const before = await ann.page.evaluate(() => (document.querySelector('.pf-hero .pf-av img') || {}).src || '');
  ann.page.once('filechooser', fc => fc.setFiles({ name: 'sun.png', mimeType: 'image/png', buffer: Buffer.from(drawn, 'base64') })); await ann.page.click('[data-pf=upload]');
  for (let i = 0; i < 60 && (await ann.page.evaluate(() => (document.querySelector('.pf-hero .pf-av img') || {}).src || '')) === before; i++) await wait(500);
  ok((await ann.page.evaluate(() => (document.querySelector('.pf-hero .pf-av img') || {}).src || '')) !== before, 'a friendly drawing passes the device check and becomes the avatar');
  ok(await ann.page.evaluate(() => !!window.nsfwjs), 'the free picture checker was loaded only for the upload');
  const bad = await ann.page.evaluate(async () => { const p = JSON.parse(localStorage.getItem(NX.pkey)), img = document.querySelector('.pf-hero .pf-av img').src;
    const post = dev => fetch('api/avatar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: p.code, key: p.key, img, cam: false, src: '', dev }) }).then(r => r.json());
    return [await post({ Porn: 0.7, Hentai: 0.1, Sexy: 0.1, Neutral: 0.1, Drawing: 0 }), await post(undefined), await post({ Porn: 0.01, Hentai: 0, Sexy: 0.02 })] });
  ok(!bad[0].ok && !bad[1].ok && bad[2].ok, 'the server refuses rude scores, and pictures sent without the check');
  ok((await (await fetch(BASE + '/api/avatar')).json()).mode === 'device', 'the website says which check it uses');
  await setAi({ key: 'on' });
  // Ann answers her friend's question from her own profile
  await go(ann, '#/'); await go(ann, '#/profile'); await ann.page.waitForSelector('[data-pf=answer]');
  ok(/Answer this/.test(await ann.page.textContent('[data-pf=answer]')), 'the owner sees "Answer this" under the question');
  await ann.page.click('[data-pf=answer]'); await ann.page.fill('#pfAns', 'I drew it with my cousin'); await ann.page.click('[data-pf=ansPost]'); await wait(1200);
  await go(ben, '#/'); await go(ben, '#/profile/' + annPid); await ben.page.waitForSelector('.pf-hero h1'); await wait(600);
  const rep = await ben.page.locator('.pf-reply', { hasText: 'I drew it with my cousin' }).count();
  ok(rep === 1, 'Ben sees Ann\'s answer under his question');
  ok(await ben.page.locator('[data-pf=answer]').count() === 0, 'there is no Answer button under your own question');
  if (SHOTS) await ben.page.locator('.card', { hasText: 'I drew it with my cousin' }).screenshot({ path: SHOTS + '/sauce-answer.png' });

  // game page comments: anyone reads, profiles write; they show on the writer's profile
  await go(cat, '#/game/GRIDLOCK'); await cat.page.waitForSelector('#gcText'); await cat.page.fill('#gcText', 'The mazes are great'); await cat.page.click('[data-gcpost]'); await wait(800);
  ok((await cat.page.textContent('#gameComments')).includes('The mazes are great'), 'Cat comments on GRIDLOCK');
  const guest = await (await browser.newContext({ serviceWorkers: 'block' })).newPage(); await guest.route(/supabase\.co|cdnjs/, r => r.abort());
  await guest.goto(BASE + '/index.html?net=local#/game/GRIDLOCK'); await wait(1500);
  ok((await guest.textContent('#gameComments')).includes('The mazes are great') && await guest.locator('#gcText').count() === 0, 'a guest reads game comments and can\'t write');
  await follow(ann, cat); const catPid = await pid(cat);
  await go(ann, '#/profile/' + catPid); await ann.page.waitForSelector('.pf-hero h1'); await wait(400);
  ok((await ann.page.textContent('body')).includes('The mazes are great'), 'game comments show on the writer\'s profile');

  // rooms: Ann makes a room; Cat sees it locked on Ann's profile until Ann invites her
  await go(ann, '#/rooms'); await wait(400);
  const made = await ann.page.evaluate(async () => { const b = [...document.querySelectorAll('button')].find(x => /create|new room/i.test(x.textContent)); if (b) b.click(); return !!b });
  await wait(400); const nm = ann.page.locator('#rNew, #rName, input[placeholder*="name" i]').first(); if (await nm.count()) { await nm.fill('Maze Club'); await nm.press('Enter') } await wait(2500);
  const roomId = await ann.page.evaluate(() => (JSON.parse(localStorage.getItem(NX.pkey)).rooms[0] || {}).id);
  ok(made && /^r[0-9a-z]{10}$/.test(roomId || ''), 'Ann makes a room');
  await ann.page.evaluate(id => location.hash = '#/room/' + id, roomId); await wait(500);
  await ann.page.evaluate(id => import(NX.root + 'nx/rooms.js').then(m => m.post(id, 'Welcome to the club')), roomId); await wait(2500);
  await go(cat, '#/'); await go(cat, '#/profile/' + annPid); await cat.page.waitForSelector('.pf-hero h1'); await wait(400);
  ok(await cat.page.locator('[data-pflock]').count() === 1, 'Cat sees Ann\'s room with a lock');
  await go(cat, '#/room/view/' + roomId); await wait(800); ok((await cat.page.textContent('body')).includes('aren’t invited'), 'and can\'t open it');
  await ann.page.evaluate(([id, code]) => import(NX.root + 'nx/db.js').then(D => D.call('nx_room_invite', { p_id: id, p_to: code })), [roomId, cat.code]); await wait(400);
  await go(cat, '#/profile/' + annPid); await cat.page.waitForSelector('.pf-hero h1'); await wait(400);
  ok(await cat.page.locator(`[data-pfroom="${roomId}"]`).count() === 1, 'the invite unlocks it');
  await cat.page.click(`[data-pfroom="${roomId}"]`); await wait(1000);
  ok((await cat.page.textContent('body')).includes('Welcome to the club'), 'Cat reads the whole conversation');

  // screenshots: own profile dark and light, a visitor on a phone
  if (SHOTS) { await go(ann, '#/profile'); await wait(800); await ann.page.setViewportSize({ width: 1280, height: 900 }); await ann.page.screenshot({ path: SHOTS + '/own-dark.png', fullPage: true });
    await ann.page.evaluate(() => { localStorage.setItem('nexellant-theme', 'light') }); await ann.page.reload(); await wait(1500); await ann.page.screenshot({ path: SHOTS + '/own-light.png', fullPage: true }) }
  const phone = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }); const ph = await phone.newPage(); await ph.route(/supabase\.co|cdnjs/, r => r.abort());
  ph.on('pageerror', e => errors.push('phone: ' + e.message));
  await ph.goto(BASE + '/index.html?net=local'); await ph.evaluate(p => localStorage.setItem(NX.pkey, p), await ben.page.evaluate(() => localStorage.getItem(NX.pkey)));
  await ph.goto(BASE + '/index.html?net=local#/profile/' + annPid); await ph.waitForSelector('.pf-hero h1'); await wait(800);
  const wide = await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1); ok(wide, 'the profile fits a phone screen');
  if (SHOTS) await ph.screenshot({ path: SHOTS + '/visitor-phone.png', fullPage: true });
  await ph.evaluate(() => location.hash = '#/profile'); await wait(1200); ok(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'your own profile fits a phone screen');
  if (SHOTS) await ph.screenshot({ path: SHOTS + '/own-phone.png', fullPage: true });

  ok(!errors.length, 'no page errors: ' + errors.join(' | '));
  console.log(fails ? `${fails} of ${n} FAILED` : `ALL ${n} PASS`); await browser.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
