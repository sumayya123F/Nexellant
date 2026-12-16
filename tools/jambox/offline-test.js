// JAMBOX with no internet: online rooms explained, a nearby band (host + guests over WebRTC, paired with the
// QR-code test hooks), a band on one device (members take turns), Top Bands says it needs the internet,
// and the test-mode band (?net=local) still works.
// Run: python3 -m http.server 8765 (repo root), then NODE_PATH=$(npm root -g) node tools/jambox/offline-test.js
const { chromium } = require('playwright');
const os = require('os'), path = require('path');
const SHOT = n => path.join(os.tmpdir(), 'jambox-offline-' + n + '.png');
const U = 'http://127.0.0.1:8765/games/jambox/index.html';
let ok = 0, bad = 0; const t = (c, m) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const errs = [];

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  // a device with no internet: only this computer's own server answers, and the browser says it's offline
  async function dev(name, { phone = false, prefs = null, offline = true, query = '' } = {}) {
    const ctx = await b.newContext({ serviceWorkers: 'block', permissions: ['camera'], deviceScaleFactor: 1,
      viewport: phone ? { width: 390, height: 844 } : { width: 1100, height: 900 }, hasTouch: false });
    await ctx.route(u => !/^http:\/\/127\.0\.0\.1/.test(u.href), r => r.abort());
    await ctx.addInitScript(([off, pr]) => {
      if (off) Object.defineProperty(navigator, 'onLine', { get: () => false });
      if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('jambox-intro', '1');
        if (pr) localStorage.setItem('jambox', JSON.stringify(pr)) } }, [offline, prefs]);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.goto(U + query); await p.waitForFunction(() => typeof band === 'object'); return p }
  const nb = (p, f) => p.evaluate(f => import('/nx/nearby.js').then(NB => NB.__test[f]()), f);
  const scan = (p, code) => p.evaluate(c => import('/nx/nearby.js').then(NB => NB.__test.scan(c)), code);
  const form = async (p, name, bandName) => { await p.click('#friendsBtn'); await p.fill('#nameIn', name); if (bandName != null) await p.fill('#bandIn', bandName) };
  // tap cells in the note grid (scrolling it so the cell shows): steps s on pad row (0 = top)
  async function cells(p, steps, row) {
    if (!(await p.evaluate(() => $('gridwrap').classList.contains('show')))) await p.click('#gridBtn');
    for (const s of steps) { await p.evaluate(s => { $('gscroll').scrollLeft = Math.max(0, s * 26 - 20) }, s);
      await p.click('#grid', { position: { x: s * 26 + 13, y: 18 + row * 30 + 15 } }) } }
  const noHScroll = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const tracks = p => p.evaluate(() => Object.fromEntries(Object.entries(song.tracks).filter(([, v]) => v.length).map(([k, v]) => [k, v.length])));

  /* ---------- 1. offline: online rooms are explained, nearby and one device are there ---------- */
  const H = await dev('host', { phone: true });
  await form(H, 'Ana', 'The Owls');
  t(await H.isDisabled('#makeBand') && await H.isDisabled('#joinBand') && await H.isDisabled('#joinCode'), 'offline: Start a band and Join a band (room codes) are turned off');
  t(await H.isVisible('#offNote') && /Needs the internet — use Nearby or This device instead/.test(await H.textContent('#offNote')), 'offline: a plain line says they need the internet');
  t(!(await H.isDisabled('#nbHost')) && !(await H.isDisabled('#nbJoin')) && !(await H.isDisabled('#devBand')), 'offline: Host nearby, Join nearby and This device can be used');
  t(await noHScroll(H), 'band screen fits a phone (no sideways scrolling)');
  await H.screenshot({ path: SHOT('band-screen-phone'), fullPage: true });

  /* ---------- 2. nearby: a host and two guests, no internet ---------- */
  await H.click('#nbHost');
  await H.waitForFunction(() => import('/nx/nearby.js').then(NB => !!NB.__test.code()), null, { timeout: 15000 });
  t(await H.isVisible('.nb-ov') && await H.isVisible('#bandBar.show'), 'Host nearby: the pairing card opens over the band studio');
  t((await H.textContent('.nb-pn h2')).includes('The Owls'), 'the pairing card names the band');
  await H.screenshot({ path: SHOT('nearby-host-phone') });
  async function joinNearby(G, name) {
    const offer = await nb(H, 'code');
    await form(G, name, ''); await G.click('#nbJoin'); await G.waitForSelector('.nb-scanbox'); await scan(G, offer);
    await G.waitForFunction(() => import('/nx/nearby.js').then(NB => !!NB.__test.code()), null, { timeout: 15000 });
    await scan(H, await nb(G, 'code'));
    await G.waitForSelector('#bandBar.show', { timeout: 20000 }).catch(async e => { console.log('guest says:', await G.textContent('#bandMsg'), await G.evaluate(() => window.__dbg ? JSON.stringify(window.__dbg.roster()) : '-')); throw e });
    await H.waitForFunction(c => import('/nx/nearby.js').then(NB => NB.__test.code() && NB.__test.code() !== c), offer, { timeout: 15000 }).catch(() => {}) }
  const G1 = await dev('ben');
  await joinNearby(G1, 'Ben');
  t(/Done — start playing/.test(await H.textContent('.nb-done')), 'host sees Ben joined and can start');
  await H.click('.nb-done'); await H.waitForTimeout(800);
  const roster = p => p.evaluate(() => byJoin(band.roster).map(x => x.name + ':' + x.inst).join(','));
  t(await roster(H) === 'Ana:keys,Ben:drums' && await roster(G1) === 'Ana:keys,Ben:drums', 'both see the band: Ana on Piano, Ben on Drum kit (' + await roster(G1) + ')');
  t(await H.evaluate(() => isLeader()) && !(await G1.evaluate(() => isLeader())), 'the host leads the band');
  t(await G1.evaluate(() => song.band) === 'The Owls', 'Ben’s band song has the host’s band name');
  t(await H.textContent('#bbRoom') === '📶 Nearby' && await H.isVisible('#bbAdd') && !(await G1.isVisible('#bbAdd')), 'band bar says Nearby; only the host has Add a player');
  t(await G1.isDisabled('#bpmUp') && await G1.isDisabled('#title'), 'only the leader changes tempo and title');
  // play: Ana keys in a few notes, Ben adds a starter beat, Ana sets tempo and title, Ben writes a lyric
  await cells(H, [0, 16, 32], 3);
  await G1.click('#beatBtn');
  await H.click('#bpmUp'); await H.fill('#title', 'Owl Song');
  await G1.click('[data-l="0"]'); await G1.keyboard.type('Hoot hoot in the night');
  await G1.click('[data-i=keys]');
  t(/Ana is playing the Piano/.test(await G1.textContent('#msg')), 'Ben can’t take Ana’s instrument');
  await H.waitForTimeout(1200);
  { const a = await tracks(H), g = await tracks(G1);
    t(g.keys === 3 && g.drums > 10 && JSON.stringify(a) === JSON.stringify(g), 'parts reach each other: ' + JSON.stringify(a)) }
  t(await G1.evaluate(() => song.bpm === 105 && song.title === 'Owl Song'), 'Ben gets the leader’s tempo and title');
  t(await H.evaluate(() => song.lyrics[0]) === 'Hoot hoot in the night', 'Ana gets Ben’s lyric line');
  // a third player joins later through Add a player, owns Bass, and gets the whole song so far
  const G2 = await dev('cy', { prefs: { owned: ['bass'], inst: 'bass' } });
  await H.click('#bbAdd'); await H.waitForFunction(() => import('/nx/nearby.js').then(NB => !!NB.__test.code()), null, { timeout: 15000 });
  await joinNearby(G2, 'Cy'); await H.click('.nb-done'); await G2.waitForTimeout(1500);
  t(await roster(G2) === 'Ana:keys,Ben:drums,Cy:bass', 'Cy joins late on Bass; everyone sees 3 players');
  t(JSON.stringify(await tracks(G2)) === JSON.stringify(await tracks(H)) && await G2.evaluate(() => song.title) === 'Owl Song', 'the newcomer gets the whole song from the host');
  await cells(G2, [0, 4, 16, 20, 32, 36], 5);
  await G2.waitForTimeout(1200);
  t((await tracks(G1)).bass === 6, 'Cy’s part goes through the host to Ben (relay)');
  t(await G1.evaluate(() => harmonyState(song).done) && await H.evaluate(() => harmonyState(song).done), 'the band song reaches harmony on every device');
  t(/Your parts play together/.test(await G1.textContent('#path')), 'the steps bar shows the harmony');
  await G1.click('#playBtn'); await G1.waitForTimeout(1500); await G1.click('#playBtn');
  t(await noHScroll(G2), 'nearby band studio fits (no sideways scrolling)');
  await H.screenshot({ path: SHOT('nearby-band-studio-phone') });
  await G1.screenshot({ path: SHOT('nearby-band-guest') });
  // Ben saves a copy; then the host ends the band and the guests keep a copy
  await G1.click('#keepBtn');
  t(await G1.evaluate(() => songs.some(s => s.title === 'Owl Song' && s.band === 'The Owls' && s.tracks.bass.length === 6)), 'Save a copy puts the band song in Ben’s My songs');
  await H.click('#bbLeave'); await H.click('#cfYes');
  await G2.waitForSelector('#bandScreen.show', { timeout: 10000 }).catch(() => {});
  t(/The host stopped the band/.test(await G2.textContent('#bandMsg')), 'when the host stops, guests are told: ' + await G2.textContent('#bandMsg'));
  t(await G2.evaluate(() => songs.some(s => s.band === 'The Owls' && s.title === 'Owl Song')), '…and keep a copy of the band song in My songs');

  /* ---------- 3. one band on one device: three members take turns ---------- */
  const D = await dev('device', { phone: true, prefs: { owned: ['bass'], inst: 'keys' } });
  await form(D, 'Dee', 'Solo Stars'); await D.click('#devBand');
  await D.waitForSelector('#devBox.show');
  t((await D.$$('#devList .devm')).length === 2, 'This device starts with 2 members');
  await D.click('#devAdd'); await D.click('#devAdd');
  t((await D.$$('#devList .devm')).length === 4 && await D.isDisabled('#devAdd'), 'up to 4 members (Piano, Drums, Vocals, Bass all owned)');
  await D.click('#devList [data-x="3"]');
  await D.fill('[data-n="1"]', 'Eli'); await D.fill('[data-n="2"]', 'Fay');
  await D.selectOption('[data-i="2"]', 'bass');
  t(await D.evaluate(() => devDraft.map(m => m.inst).join(',')) === 'keys,drums,bass', 'each member picks a different instrument');
  await D.selectOption('[data-i="1"]', 'keys');
  t(await D.evaluate(() => devDraft.map(m => m.inst).join(',')) === 'drums,keys,bass', 'picking a taken instrument swaps the two');
  await D.selectOption('[data-i="0"]', 'keys');
  t(await noHScroll(D), 'the members card fits a phone');
  await D.screenshot({ path: SHOT('device-members-phone') });
  await D.click('#devGo');
  await D.waitForSelector('#turnBox.show');
  t(await D.textContent('#turnTitle') === 'Dee’s turn' && /Your instrument: Piano/.test(await D.textContent('#turnInst')), 'turn card: “Dee’s turn — your instrument: Piano”');
  await D.screenshot({ path: SHOT('device-turn-phone') });
  await D.click('#turnGo');
  t(await D.evaluate(() => cur) === 'keys' && await D.textContent('#bbRoom') === '📱 This device' && /Next: Eli/.test(await D.textContent('#bbNext')), 'Dee plays Piano; the band bar says This device and Next: Eli');
  await D.click('[data-i=drums]');
  t(await D.evaluate(() => cur) === 'keys' && /Eli's part/.test(await D.textContent('#msg')), 'Dee can’t play Eli’s instrument on Dee’s turn');
  // Dee really records: Rec, the count-in, then play pads with the keyboard
  await D.click('#recBtn'); await D.waitForFunction(() => T.playing && stepAt(ac.currentTime) > 1, null, { timeout: 8000 });
  for (const k of ['a', 's', 'd', 'f', 'g']) { await D.keyboard.down(k); await D.waitForTimeout(90); await D.keyboard.up(k); await D.waitForTimeout(350) }
  await D.click('#recBtn'); await D.click('#playBtn');
  t((await tracks(D)).keys >= 4, 'Dee recorded a Piano part (' + (await tracks(D)).keys + ' notes)');
  await cells(D, [16, 32, 48], 2);                                    // and fixes a few notes in the grid
  await D.click('#bbNext');
  t(await D.textContent('#turnTitle') === 'Eli’s turn' && /Drum kit/.test(await D.textContent('#turnInst')), 'Next player: “Eli’s turn — your instrument: Drum kit”');
  await D.click('#turnGo'); await D.click('#beatBtn');
  t(await D.evaluate(() => cur) === 'drums' && (await tracks(D)).drums > 10, 'Eli adds a starter beat on the Drum kit');
  await D.click('#bbNext'); await D.click('#turnGo');
  t(await D.evaluate(() => cur) === 'bass', 'Fay’s turn on Bass');
  await cells(D, [0, 16, 32, 48], 6);
  t(await D.evaluate(() => harmonyState(song).done), 'the three members’ parts make the harmony');
  await D.screenshot({ path: SHOT('device-studio-phone') });
  await D.click('#bbNext');
  t(await D.textContent('#turnTitle') === 'Dee’s turn' && (await D.$$('#turnList .mem')).length === 3 && (await D.textContent('#turnList')).split('✓').length === 4, 'turns go round: back to Dee, with all 3 parts ticked');
  await D.click('#turnGo');
  await D.fill('#title', 'Star Jam'); await D.click('[data-l="0"]'); await D.keyboard.type('We play all night'); await D.click('[data-l="1"]'); await D.keyboard.type('Under shining light');
  await D.waitForTimeout(500);
  t(await D.evaluate(() => songs.some(s => s.title === 'Star Jam' && s.band === 'Solo Stars')), 'the band song is kept in My songs with the band name');
  t(await D.evaluate(() => prefs.missions.includes('band')), 'the “Play in a band with a friend” challenge counts');
  t(await D.evaluate(() => (store.get('jambox-bands', {})['solo stars'] || {}).pts > 0), 'the band earns band points');
  t(await noHScroll(D), 'one-device studio fits a phone');
  await D.click('#bbLeave'); await D.click('#cfYes');
  t(await D.isVisible('#bandScreen') && /Star Jam.*saved in My songs/.test(await D.textContent('#bandMsg')), 'End band: back to Band Mode, “saved in My songs”');
  const kept = await D.evaluate(() => { const s = songs.find(s => s.title === 'Star Jam'); return Object.keys(s.tracks).filter(k => s.tracks[k].length).sort().join(',') });
  t(kept === 'bass,drums,keys', 'the saved song has every member’s part (' + kept + ')');

  /* ---------- 4. Top Bands needs the internet, and says so ---------- */
  await D.click('#bandBack'); await D.click('#topBtn'); await D.waitForTimeout(300);
  t(/offline.*needs?|connect to the internet/i.test(await D.textContent('#topStatus')), 'Top Bands says it needs the internet: ' + await D.textContent('#topStatus'));

  /* ---------- 5. help ---------- */
  await D.click('#topBack'); await D.click('#setBtnHome'); await D.click('#setHelp');
  const help = await D.textContent('#helpScreen');
  t(/Host nearby/.test(help) && /Join nearby/.test(help) && /This device/.test(help) && /Next player/.test(help), 'How to play explains Nearby and This device');

  /* ---------- 6. the test-mode band (?net=local) still works ---------- */
  const A = await dev('A', { query: '?net=local', offline: false }); await form(A, 'Ann', 'Locals');
  t(!(await A.isDisabled('#makeBand')), 'test mode: Start a band is on');
  await A.click('#makeBand'); await A.waitForSelector('#bandBar.show'); const room = await A.textContent('#bbRoom');
  const B = await A.context().newPage(); B.on('pageerror', e => errs.push('B: ' + e.message)); await B.goto(U + '?net=local');
  await form(B, 'Bob', ''); await B.fill('#joinCode', room); await B.click('#joinBand'); await B.waitForSelector('#bandBar.show'); await B.waitForTimeout(1200);
  await cells(A, [0, 16], 1); await B.waitForTimeout(1000);
  t(await roster(B) === 'Ann:keys,Bob:drums' && (await tracks(B)).keys === 2, 'room-code band in test mode still plays together');

  t(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(bad ? bad + ' FAILED, ' + ok + ' passed' : 'ALL ' + ok + ' PASS'); console.log('screenshots: ' + SHOT('*'));
  await b.close(); process.exit(bad ? 1 : 0) })().catch(e => { console.error(e); process.exit(2) });
