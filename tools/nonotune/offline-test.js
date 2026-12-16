// NONOTUNE with no internet: nearby Race and Duet (3 and 2 devices paired through the QR-code test hooks), same-device
// Race and Duet, the online room buttons switched off and explained, and solo play still working.
// Run: python3 -m http.server 8765 (repo root), then NODE_PATH=$(npm root -g) node tools/nonotune/offline-test.js
const { chromium } = require('playwright');
const os = require('os'), path = require('path');
const URL = 'http://127.0.0.1:8765/games/nonotune/index.html';
const shot = n => path.join(os.tmpdir(), 'nonotune-offline-' + n + '.png');
let ok = 0, bad = 0; const t = (c, m) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PHONE = { width: 390, height: 844 };
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  const mk = async (name, vp = PHONE, light) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', permissions: ['camera'], viewport: vp, deviceScaleFactor: 1 });
    await ctx.route(u => !/^http:\/\/127\.0\.0\.1/.test(u.href), r => r.abort());   // no internet: only this computer answers
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false }));
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errs.push(name + ': ' + m.text()) });
    p.on('dialog', d => { errs.push(name + ': dialog ' + d.message()); d.dismiss() });
    await p.goto(URL); await p.evaluate(([nm, l]) => { localStorage.clear(); localStorage.setItem('nexellant-name', nm); localStorage.setItem('nexellant-coins', '500'); if (l) localStorage.setItem('nexellant-theme', 'light') }, [name, light]);
    await p.reload(); await p.waitForSelector('.diff'); return p };
  const noHScroll = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const code = p => p.evaluate(async () => (await import('/nx/nearby.js')).__test.code());
  const scan = (p, c) => p.evaluate(async c => (await import('/nx/nearby.js')).__test.scan(c), c);
  const until = (p, fn, arg, ms = 20000) => p.waitForFunction(fn, arg, { timeout: ms });
  const waitCode = async (p, not) => { for (let k = 0; k < 150; k++) { const c = await code(p); if (c && c !== not) return c; await sleep(150) } throw new Error('no nearby code') };
  async function pair(H, G) {   // G joins H's nearby game through the two QR codes
    const offer = await waitCode(H);
    await G.click('#mpBtn'); await G.click('#nbJoin'); await G.waitForSelector('.nb-scanbox'); await scan(G, offer);
    await scan(H, await waitCode(G));
    await until(G, () => !document.querySelector('.nb-ov'));
    await waitCode(H, offer).catch(() => {}) }
  // fill my part of the grid correctly (in a duet, only my half), the way a player would end up
  const solveMine = p => p.evaluate(() => { for (let i = 0; i < n * n; i++) if (!locked.has(i) && canEdit(i)) st[i] = sol[i] ? 1 : 0; paintAll(); duetFlush() });

  /* ---------- 1. the friends screen with no internet ---------- */
  const H = await mk('Ana'), G1 = await mk('Ben'), G2 = await mk('Cy');
  await H.click('#mpBtn');
  t(await H.evaluate(() => $('mkRace').disabled && $('mkDuet').disabled && $('mpJoin').disabled), 'offline: online room buttons are switched off');
  t(/need the internet — use Nearby or This device/.test(await H.textContent('#mpOnlineNote')), 'offline: a plain line says why: ' + await H.textContent('#mpOnlineNote'));
  t(await H.evaluate(() => !$('nbHost').disabled && !$('nbJoin').disabled && !$('locBtn').disabled), 'Nearby and This device are available');
  t(await noHScroll(H), 'friends screen fits a phone');
  await H.screenshot({ path: shot('friends'), fullPage: true });

  /* ---------- 2. nearby Race: 3 devices, no internet ---------- */
  await H.click('#nbHost'); await H.waitForSelector('#nbPick.show'); await H.screenshot({ path: shot('host-pick') });
  await H.click('[data-nbmode="race"]');
  await H.waitForSelector('.nb-ov'); await H.waitForSelector('#lobby.show');
  await H.screenshot({ path: shot('host-qr') });
  await pair(H, G1); await pair(H, G2);
  await H.click('.nb-done');
  await until(H, () => document.querySelectorAll('#lobbyPlayers .pl b').length === 3, null, 6000).catch(() => {});   // each guest's name reaches the host
  for (const G of [G1, G2]) await G.waitForSelector('#lobby.show', { timeout: 8000 });
  const lobbyH = (await H.textContent('#lobbyPlayers')).replace(/\s+/g, ' ');
  t(/Ana.*Ben.*Cy/.test(lobbyH), 'host lobby lists Ana, Ben, Cy: ' + lobbyH);
  t(/Waiting for Ana to start/.test(await G1.textContent('#lobbyHost')), 'guests wait for the host to start');
  t(await H.evaluate(() => isHost() && !!document.querySelector('#mpStart')) && !(await G1.$('#mpStart')), 'only the host can start');
  t((await H.textContent('#roomInvite')) === '➕ Add a player' && await G1.evaluate(() => $('roomInvite').style.display === 'none'), 'host can add more players; no room code to type');
  t(!/[A-Z]{4}$/.test(await H.textContent('#roomCode')), 'no room code shown nearby: ' + await H.textContent('#roomCode'));
  t(await noHScroll(H), 'nearby lobby fits a phone');
  await H.screenshot({ path: shot('nearby-lobby'), fullPage: true });
  await H.click('[data-mpdiff="Easy"]'); await H.click('#mpStart');
  for (const p of [H, G1, G2]) await p.waitForSelector('#game.show', { timeout: 10000 });
  await sleep(400);
  const lk = await Promise.all([H, G1, G2].map(p => p.evaluate(() => P.id + ':' + [...locked].sort((a, c) => a - c).join(','))));
  t(lk[0] === lk[1] && lk[1] === lk[2], 'everyone has the same puzzle and the same pre-crossed cells');
  t(/Race · Easy/.test(await G2.textContent('#stageName')) && /Hint \(3\)/.test(await G2.textContent('#hintBtn')), 'race started with 3 hints each');
  await G2.evaluate(() => { let k = 0; for (let i = 0; i < n * n && k < 6; i++) if (sol[i] && !locked.has(i)) { st[i] = 1; k++ } paintAll() }); await sleep(900);
  const barH = await H.$$eval('#mpBar .row', r => r.map(x => x.textContent));
  t(barH.length === 3, 'host sees a progress bar for each player: ' + barH.join(' | '));
  await solveMine(G1); await G1.click('#playBtn');
  await H.waitForSelector('#raceOver.show', { timeout: 8000 }); await G2.waitForSelector('#raceOver.show', { timeout: 8000 });
  t(/Ben wins/.test(await H.textContent('#roTitle')) && /Ben wins/.test(await G2.textContent('#roTitle')), 'Ben solves first — everyone sees "Ben wins!"');
  await until(G1, () => /You won the race/.test($('rewardLine').textContent), null, 8000).catch(() => {});
  t(/You won the race/.test(await G1.textContent('#rewardLine')), 'Ben: ' + await G1.textContent('#rewardLine'));
  t(await G1.evaluate(() => progress.heard.includes(P.base) && !progress.solved.includes(P.base) && !Object.keys(progress.grids).length), 'race picture goes to Ben\'s Songbook, not to stage progress');
  await H.screenshot({ path: shot('nearby-race-over') });
  await H.click('#roRoom'); await H.waitForSelector('#lobby.show');
  t(/Ben won the last race/.test(await H.textContent('#lobbyHost')), 'back in the room for a rematch');
  // a guest leaves, then the host leaves: the other guest is told plainly
  await G2.click('#roRoom'); await G2.waitForSelector('#lobby.show'); await G2.click('#lobbyLeave'); await sleep(1500);
  t((await H.$$eval('#lobbyPlayers .pl b', e => e.length)) === 2, 'a guest who leaves drops off the host\'s list');
  await G1.click('#toStagesBtn'); await G1.waitForSelector('#lobby.show');
  await H.click('#lobbyLeave');
  await G1.waitForSelector('#mpScreen.show', { timeout: 10000 });
  t(/host left/.test(await G1.textContent('#nbMsg')), 'when the host leaves, guests see: ' + await G1.textContent('#nbMsg'));

  /* ---------- 3. nearby Duet: 2 devices ---------- */
  const D1 = await mk('Dee'), D2 = await mk('Eli', { width: 1000, height: 900 });
  await D1.click('#mpBtn'); await D1.click('#nbHost'); await D1.click('[data-nbmode="duet"]'); await D1.waitForSelector('#lobby.show');
  await pair(D1, D2); await D1.click('.nb-done');
  await D2.waitForSelector('#lobby.show', { timeout: 8000 }); await sleep(600);
  t(/Duet room/.test(await D2.textContent('#lobbyMode')) && /melody/.test(await D1.textContent('#lobbyPlayers')), 'duet room: halves shown');
  await D1.click('[data-mpdiff="Easy"]'); await D1.click('#mpStart');
  for (const p of [D1, D2]) await p.waitForSelector('#game.show', { timeout: 10000 });
  await sleep(600);
  await D2.evaluate(() => { const i = [...Array(n * n).keys()].find(i => canEdit(i) && !locked.has(i) && sol[i]); st[i] = 1; paintAll(); duetFlush(); window.__i = i });
  const di = await D2.evaluate(() => window.__i); await sleep(500);
  t(await D1.evaluate(i => st[i] === 1, di), 'a cell Eli fills shows up on Dee\'s grid');
  await D1.click('#hintBtn'); await sleep(500);
  t(await D2.evaluate(() => hints === 2), 'hints are shared');
  await D2.click('#playBtn'); await sleep(500);
  t(await D1.evaluate(() => hearts === 2), 'a wrong tune costs the team a heart');
  await solveMine(D1); await solveMine(D2); await sleep(700);
  await D1.click('#playBtn');
  await D2.waitForSelector('#solvedbar.show', { timeout: 15000 });
  t(/solved it together/.test(await D2.textContent('#rewardLine')), 'duet solved on both devices: ' + await D2.textContent('#rewardLine'));
  await D1.screenshot({ path: shot('nearby-duet-solved') });

  /* ---------- 4. this device: Race in turns ---------- */
  const L = await mk('Ana');
  const coins0 = await L.evaluate(() => coins());
  await L.click('#mpBtn'); await L.click('#locBtn'); await L.waitForSelector('#localScreen.show');
  t((await L.inputValue('#locNames input')) === 'Ana', 'first player is you');
  await L.click('#locAdd');
  const ins = await L.$$('#locNames input'); await ins[1].fill('Ben'); await ins[2].fill('Cy');
  await L.click('[data-ldiff="Easy"]');
  t(await noHScroll(L), 'this-device setup fits a phone');
  await L.screenshot({ path: shot('local-setup'), fullPage: true });
  await L.click('#locStart');
  await L.waitForSelector('#passBox.show');
  t((await L.textContent('#passTitle')) === 'Pass to Ana', 'first: "Pass to Ana"');
  await L.screenshot({ path: shot('local-pass') });
  const turn = async () => { await L.click('#passGo'); await L.waitForSelector('#game.show'); await until(L, () => !$('countdown').classList.contains('show') && P && P.local && cells.length, null, 8000) };
  await turn();
  const pre = await L.evaluate(() => [...locked].sort((a, c) => a - c).join(','));
  await sleep(1200);
  t(/Ana's turn/.test(await L.textContent('#mpBar')) && /⏱ 0:0[1-9]/.test(await L.textContent('#mpBar')), 'Ana\'s turn with a running clock: ' + (await L.textContent('#mpBar')).trim());
  t(await noHScroll(L), 'race turn fits a phone');
  await L.screenshot({ path: shot('local-turn') });
  await L.click('#playBtn');
  t(await L.evaluate(() => hearts === 2), 'a wrong tune costs a heart');
  await solveMine(L); await L.click('#playBtn');
  await L.waitForSelector('#passBox.show');
  t((await L.textContent('#passTitle')) === 'Pass to Ben' && /Ana played the right tune in 0:0/.test(await L.textContent('#passInfo')), 'after Ana: "Pass to Ben" — ' + await L.textContent('#passInfo'));
  t(await L.evaluate(() => !document.querySelector('#board .cell')), 'Ana\'s solved grid is gone before Ben looks');
  t(await L.evaluate(() => getComputedStyle($('passBox')).backgroundColor.replace(/\s/g, '').match(/rgba?\((\d+),(\d+),(\d+)(,1)?\)$/) !== null), 'the pass screen is not see-through');
  await turn();
  t((await L.evaluate(() => [...locked].sort((a, c) => a - c).join(','))) === pre && await L.evaluate(() => hearts === 3 && hints === 3 && st.every((v, i) => v === 0 || locked.has(i))), 'Ben gets the same puzzle, a fresh grid, 3 hearts and 3 hints');
  await L.click('#gameBack'); t(/Give up this turn, Ben/.test(await L.textContent('#msg')), 'giving up needs a second tap');
  await L.click('#gameBack'); await L.waitForSelector('#passBox.show');
  t((await L.textContent('#passTitle')) === 'Pass to Cy', 'Ben gave up — "Pass to Cy"');
  await turn();
  for (let k = 0; k < 3; k++) await L.click('#hintBtn');
  t(await L.evaluate(() => $('hintBtn').disabled && /No hints left/.test($('hintBtn').textContent)), 'Cy used 3 hints — no buying more');
  await sleep(2600); await solveMine(L); await L.click('#playBtn');   // Cy is slower than Ana
  await L.waitForSelector('#passBox.show');
  const res = (await L.textContent('#passBox')).replace(/\s+/g, ' ');
  t(/Ana wins!/.test(res) && /1\. Ana/.test(res) && /3\. Ben.*gave up/.test(res), 'results: ' + res);
  await L.screenshot({ path: shot('local-results') });
  await L.click('#passSee'); await L.waitForSelector('#solvedbar.show', { timeout: 20000 });
  t(/Ana wins in 0:0/.test(await L.textContent('#rewardLine')), 'everyone sees the picture: ' + await L.textContent('#rewardLine'));
  t(await L.evaluate(c => progress.heard.includes(P.base) && !progress.solved.includes(P.base) && !Object.keys(progress.grids).length && coins() === c, coins0), 'picture in the Songbook; no stage progress, no coins');
  t((await L.textContent('#nextBtn')) === '↻ Race again' && await L.isVisible('#nextBtn'), 'can race again');
  await L.screenshot({ path: shot('local-reveal') });

  /* ---------- 5. this device: Duet in turns ---------- */
  await L.click('#toStagesBtn'); await L.waitForSelector('#localScreen.show');
  await L.click('[data-lmode="duet"]');
  t(/⇄ Pass/.test(await L.textContent('#locRule')), 'duet rule explains taking turns');
  await L.click('[data-lrm="2"]'); t((await L.$$('#locNames input')).length === 2, 'a player can be removed');
  await L.click('#locStart'); await L.waitForSelector('#game.show'); await sleep(300);
  t(/Ana's turn/.test(await L.textContent('#mpBar')) && /Pass to Ben/.test(await L.textContent('#locPass')), 'duet shows whose turn it is');
  t(await L.evaluate(() => !document.querySelector('.cell.halfline') && [...Array(n * n).keys()].every(canEdit)), 'one device: the whole grid is shared');
  await L.click('#locPass'); t(/Ben's turn/.test(await L.textContent('#mpBar')), 'Pass hands over to Ben');
  await L.screenshot({ path: shot('local-duet') });
  await L.click('#playBtn'); t(await L.evaluate(() => hearts === 2), 'shared hearts');
  await solveMine(L); await L.click('#playBtn'); await L.waitForSelector('#solvedbar.show', { timeout: 20000 });
  t(/solved it together, Ana and Ben/.test(await L.textContent('#rewardLine')), 'duet solved: ' + await L.textContent('#rewardLine'));

  /* ---------- 6. solo play still works offline ---------- */
  const S = await mk('Sol', PHONE, true);
  await S.click('[data-diff="Easy"]'); await S.click('[data-stage]'); await S.waitForSelector('#game.show');
  t(await S.evaluate(() => $('mpBar').style.display === 'none'), 'solo puzzle has no players bar');
  const c0 = await S.evaluate(() => coins());
  await S.evaluate(() => { st[0] = sol[0] ? 2 : 1 }); await S.click('#playBtn');
  await S.evaluate(() => { for (let i = 0; i < n * n; i++) if (!locked.has(i)) st[i] = sol[i] ? 1 : 0; paintAll() }); await S.click('#playBtn');
  await S.waitForSelector('#solvedbar.show', { timeout: 20000 });
  t(await S.evaluate(c => coins() === c + 10 && progress.solved.length === 1, c0), 'solo stage pays coins and is saved');
  await S.click('#gameBack'); await S.click('#stagesBack'); await S.click('#mpBtn');
  await S.screenshot({ path: shot('friends-light'), fullPage: true });

  t(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(bad ? bad + ' FAILED, ' + ok + ' passed' : 'ALL ' + ok + ' PASS'); console.log('screenshots: ' + shot('*'));
  await b.close(); process.exit(bad ? 1 : 0) })().catch(e => { console.error(e); process.exit(2) });
