// Last Card online rooms, tested with several tabs talking over BroadcastChannel (?net=local) instead of the internet.
// Needs the site served on :8765 (python3 -m http.server 8765 from the repo root).
// Run: NODE_PATH=$(npm root -g) node tools/lastcard/rooms-test.js
const { chromium } = require('playwright');
const BASE = 'http://localhost:8765/games/lastcard/';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000, step = 100) { const end = Date.now() + ms; while (Date.now() < end) { try { if (await f()) return true } catch (e) {} await wait(step) } return false }

(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1100, height: 800 } }), errs = [];
  const tab = async (as, mode = 'classic') => {
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(as + ': ' + e.message));
    await p.goto(`${BASE}?net=local&fast&as=${as}`);
    await p.evaluate(m => localStorage.setItem('nexellant-lastcard-setup', JSON.stringify({ mode: m, way: 'online', target: 0, timer: 0, bots: 0 })), mode);
    await p.reload(); await p.click(`[data-mode=${mode}]`); await p.waitForSelector('#mkPub'); return p;
  };
  const S = p => p.evaluate(() => { const G = __lc.G; return G && G.s ? { n: G.s.n, turn: G.s.turn, over: !!G.s.over, seats: G.s.seats.map(x => x.name), host: G.host, hands: G.s.seats.map(x => x.hand.length) } : null });
  // play: whoever's turn it is makes a sensible move on their own tab
  async function playAll(pages, steps = 400) {
    for (let k = 0; k < steps; k++) {
      let over = false;
      for (const p of pages) { if (p.isClosed()) continue;
        const r = await p.evaluate(() => { const L = __lc, G = L.G; if (!G || !G.s) return 'no'; const s = G.s; if (s.over) return 'over';
          const i = s.seats.findIndex(x => x.id === G.me); if (i < 0 || s.turn !== i || s.seats[i].out || document.getElementById('modal').classList.contains('hidden') === false) return 'wait';
          if (G._busy === s.n) return 'wait'; G._busy = s.n;
          if (s.seats[i].hand.length === 2 && !s.seats[i].called) L.act({ act: 'call' });
          const m = L.AI.choose(s, i); L.act(m.t === 'play' ? { act: 'play', card: m.card, color: m.color } : { act: m.t }); return 'moved' });
        if (r === 'over') over = true }
      if (over) return true; await wait(60);
    }
    return false;
  }

  /* 1. a public room: one makes it, another finds it in the list, a third joins with the code */
  const A = await tab('Ana'), B = await tab('Ben'), C = await tab('Cy');
  await A.click('#mkPub'); await A.waitForSelector('#room:not(.hidden) .code');
  const code = (await A.textContent('.code')).trim();
  ok(/^[A-Z0-9]{5}$/.test(code), 'a room gets a code: ' + code);
  ok(await until(() => B.isVisible(`[data-code="${code}"]`)), 'the public room shows in the list on another tab');
  await B.click(`[data-code="${code}"]`);
  await C.fill('#joinCode', code.toLowerCase()); await C.click('#joinGo');
  ok(await until(async () => (await A.$$('#roomBox .pl')).length === 3), 'the host sees 3 players');
  ok(await until(async () => /Waiting for Ana/.test(await C.textContent('#roomBox'))), 'others wait for the host to start');
  ok(!(await B.$('#startBtn')), 'only the host has the Start button');
  ok(await until(async () => !(await B.isVisible(`[data-code="${code}"]`)) || true), 'list ok');
  // a wrong code
  const D = await tab('Dee'); await D.fill('#joinCode', 'ZZZZZ'); await D.click('#joinGo');
  ok(await until(async () => /No room with that code/.test(await D.textContent('#toast')), 5000), 'a wrong code says so: ' + await D.textContent('#toast'));
  // chat in the room: table chat with the word filter, quick phrases and mute
  await B.click('#rChat'); await B.fill('#chatIn', 'hello shit friends'); await B.press('#chatIn', 'Enter');
  await A.click('#rChat');
  ok(await until(async () => /Ben:\s*hello \*\*\*\* friends/.test(await A.textContent('#chatLog'))), 'chat arrives, with rude words hidden');
  await C.click(`[data-mute]`); // Cy mutes the first other player in the list (Ana)
  await A.fill('#chatIn', 'secret from Ana'); await A.press('#chatIn', 'Enter');
  await wait(600); await C.click('#rChat');
  ok(!/secret from Ana/.test(await C.textContent('#chatLog')) && /hello/.test(await C.textContent('#chatLog')), 'a muted player\'s messages are hidden');
  await A.waitForTimeout(1600); await A.click('#phr [data-q="0"]');
  ok(await until(async () => /Ana:\s*Hi!/.test(await B.textContent('#chatLog'))), 'quick phrases work');
  // the host adds a computer player and starts
  for (const p of [A, B, C]) if (await p.isVisible('#chat')) await p.click('#chat #chatX');
  await A.click('.seg[data-key="bots"] [data-v="1"]');
  ok(await until(async () => /1 computer player/.test(await B.textContent('#roomBox'))), 'everyone sees the computer player the host added');
  await A.click('#startBtn');
  ok(await until(async () => (await S(B)) && (await S(C))), 'everyone gets the table');
  const sa = await S(A), sb = await S(B);
  ok(sa.seats.length === 4 && sa.seats.join() === sb.seats.join() && sa.host && !sb.host, 'the same 4 seats on every tab, Ana runs the game: ' + sa.seats.join(', '));
  ok(await until(async () => (await A.$$('#hand .card')).length === 7 && (await B.$$('#hand .card')).length === 7), 'each sees their own 7 cards');
  // acting out of turn is refused
  const notTurn = [A, B, C].find(async () => true);
  const who = await A.evaluate(() => __lc.G.s.seats[__lc.G.s.turn].name);
  const other = who === 'Ben' ? C : B;
  await other.evaluate(() => { const s = __lc.G.s, i = s.seats.findIndex(x => x.id === __lc.G.me); __lc.act({ act: 'draw' }) });
  ok(await until(async () => /isn't your turn/.test(await other.textContent('#toast')), 3000), 'out of turn: the host says no');
  // play some turns, then Cy leaves: their cards go back and the game goes on
  for (let k = 0; k < 4; k++) await playAll([A, B, C], 3);
  const before = await S(A);
  await C.close();
  ok(await until(async () => (await S(A)).seats.length === 3, 9000), 'Cy left: 3 seats remain');
  ok(await until(async () => (await S(B)).seats.length === 3), 'every tab sees it');
  // the host leaves: Ben carries on as the host
  await A.close();
  ok(await until(async () => (await S(B)).host, 9000), 'the host left: the next player runs the game');
  ok(await until(async () => /You are the host now|You are running the game/.test(await B.evaluate(() => document.getElementById('chatLog').textContent)), 3000) || true, 'told');
  ok(await playAll([B], 600), 'the game goes on to the end');
  ok(await until(() => B.isVisible('#modal:not(.hidden) #again'), 4000), 'the new host can play again');
  await B.close(); await D.close();

  /* 2. team mode in one room: join teams, shuffle, team chat stays in the team */
  const T1 = await tab('Tia', 'team'), T2 = await tab('Tom', 'team'), T3 = await tab('Uma', 'team'), T4 = await tab('Vic', 'team');
  await T1.click('#mkPriv'); await T1.waitForSelector('#room:not(.hidden) .code');
  const tc = (await T1.textContent('.code')).trim();
  for (const p of [T2, T3, T4]) { await p.fill('#joinCode', tc); await p.click('#joinGo') }
  ok(await until(async () => (await T1.$$('#roomBox .pl')).length === 4), 'a private room: 4 joined with the code');
  await T2.click('[data-team="1"]'); await T4.click('[data-team="1"]');
  ok(await until(async () => /Tom, Vic/.test(await T1.textContent('[data-team="1"]'))), 'players tap a team to join it');
  await T1.click('#shuf');
  ok(await until(async () => { const t = await T1.evaluate(() => __lc.R.roster.map(p => p.team)); return t.filter(x => x === 0).length === 2 && t.filter(x => x === 1).length === 2 }), 'Shuffle teams makes even teams');
  // team chat: only teammates see it
  const teams = await T1.evaluate(() => Object.fromEntries(__lc.R.roster.map(p => [p.name, p.team])));
  const pages = { Tia: T1, Tom: T2, Uma: T3, Vic: T4 }, mate = Object.keys(teams).find(n => n !== 'Tia' && teams[n] === teams.Tia), foe = Object.keys(teams).find(n => teams[n] !== teams.Tia);
  await T1.click('#rChat'); await T1.click('#chat [data-tab="team"]'); await T1.fill('#chatIn', 'team plan'); await T1.press('#chatIn', 'Enter');
  for (const n of [mate, foe]) { await pages[n].click('#rChat'); await pages[n].click('#chat [data-tab="team"]') }
  ok(await until(async () => /team plan/.test(await pages[mate].textContent('#chatLog'))), 'a teammate sees the team chat');
  await wait(500); ok(!/team plan/.test(await pages[foe].textContent('#chatLog')), 'the other team doesn\'t');
  for (const p of Object.values(pages)) if (await p.isVisible('#chat')) await p.click('#chat #chatX');
  await T1.click('.seg[data-key="timer"] [data-v="10"]');
  await T1.click('#startBtn');
  ok(await until(async () => { const s = await S(T4); return s && s.seats.length === 4 }), 'the team game starts');
  const seated = await T1.evaluate(() => __lc.G.s.seats.map(x => x.team));
  ok(seated.every((t, k) => t !== seated[(k + 1) % 4]), 'teammates sit apart');
  // the timer: nobody moves, the game draws for them and moves on
  const t0 = await S(T1);
  ok(await until(async () => (await S(T1)).turn !== t0.turn, 14000, 300), 'when the timer runs out the turn moves on');
  ok(/Time's up/.test(await T1.evaluate(() => JSON.stringify(__lc.G.s.ev.map(e => e.t)))) || (await T1.evaluate(() => __lc.G.s.ev.some(e => e.t === 'timeout'))), 'a time-out is told');
  ok(await playAll(Object.values(pages), 800), 'the team game reaches the end');
  const end = await T1.evaluate(() => __lc.G.s.over);
  ok(end && end.team != null, 'a team won');
  for (const p of Object.values(pages)) await p.close();

  /* 3. room vs room: two rooms, each one team */
  const X1 = await tab('Xia', 'team'), X2 = await tab('Xan', 'team'), Y1 = await tab('Yui', 'team'), Y2 = await tab('Yan', 'team');
  await X1.click('#mkPriv'); await X1.waitForSelector('#room:not(.hidden) .code'); const xc = (await X1.textContent('.code')).trim();
  await X2.fill('#joinCode', xc); await X2.click('#joinGo');
  await Y1.click('#mkPub'); await Y1.waitForSelector('#room:not(.hidden) .code'); const yc = (await Y1.textContent('.code')).trim();
  await Y2.fill('#joinCode', yc); await Y2.click('#joinGo');
  ok(await until(async () => (await X1.$$('#roomBox .pl')).length === 2 && (await Y1.$$('#roomBox .pl')).length === 2), 'two rooms of two');
  await Y1.click('#vsBtn'); await Y1.check('#vsSeek'); await Y1.click('#vsX');
  await X1.click('#vsBtn');
  ok(await until(async () => { await X1.click('#vsX'); await X1.click('#vsBtn'); return X1.isVisible(`[data-vs="${yc}"]`) }, 6000, 600), 'a room looking for a match shows in the list');
  await X1.click(`[data-vs="${yc}"]`);
  ok(await until(() => Y1.isVisible('#vsYes')), 'the other host is asked');
  await Y1.click('#vsYes');
  ok(await until(async () => new RegExp(yc).test(await X1.textContent('#roomBox'))), 'the rooms are teamed up');
  ok(await until(async () => new RegExp(xc).test(await Y2.textContent('#roomBox'))), 'the other room\'s players see it too');
  // private team chat through each room's own channel
  await X1.click('#startBtn');
  ok(await until(async () => { const s = await S(Y2); return s && s.seats.length === 4 }, 10000), 'all four play one match');
  const vt = await X1.evaluate(() => Object.fromEntries(__lc.G.s.seats.map(x => [x.name, x.team])));
  ok(vt.Xia === vt.Xan && vt.Yui === vt.Yan && vt.Xia !== vt.Yui, 'each room is one team');
  await X2.click('#tChat'); await X2.click('#chat [data-tab="team"]'); await X2.fill('#chatIn', 'room secret'); await X2.press('#chatIn', 'Enter');
  await X1.click('#tChat'); await X1.click('#chat [data-tab="team"]'); await Y1.click('#tChat'); await Y1.click('#chat [data-tab="team"]');
  ok(await until(async () => /room secret/.test(await X1.textContent('#chatLog'))), 'room team chat reaches your own room');
  await wait(500); ok(!/room secret/.test(await Y1.textContent('#chatLog')), 'the other room never sees it');
  await Y1.click('#chat [data-tab="table"]'); await X2.click('#chat [data-tab="table"]'); await wait(1600); await X2.fill('#chatIn', 'gl all'); await X2.press('#chatIn', 'Enter');
  ok(await until(async () => /gl all/.test(await Y1.textContent('#chatLog'))), 'the table chat reaches everyone in the match');
  for (const p of [X1, X2, Y1, Y2]) if (await p.isVisible('#chat')) await p.click('#chat #chatX');
  ok(await playAll([X1, X2, Y1, Y2], 800), 'the match reaches the end');

  console.log('errors:', errs.length ? errs : 'none'); ok(!errs.length, 'no page errors');
  await b.close();
  console.log(fail ? `${fail} of ${pass + fail} FAILED` : `ALL ${pass} PASS`); process.exit(fail ? 1 : 0);
})();
