// Last Card online: a player whose connection drops for a moment (a phone switching to another app) keeps their seat,
// while a player who presses Leave is out at once. Two tabs over BroadcastChannel (?net=local).
// Needs the site served on :8765 (python3 -m http.server 8765 from the repo root).
// Run: NODE_PATH=$(npm root -g) node tools/lastcard/drop-test.js
const { chromium } = require('playwright');
const BASE = 'http://localhost:8765/games/lastcard/';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000, step = 100) { const end = Date.now() + ms; while (Date.now() < end) { try { if (await f()) return true } catch (e) {} await wait(step) } return false }

(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1100, height: 800 } }), errs = [];
  const tab = async as => {
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(as + ': ' + e.message));
    await p.goto(`${BASE}?net=local&fast&as=${as}`);
    await p.evaluate(() => localStorage.setItem('nexellant-lastcard-setup', JSON.stringify({ mode: 'classic', way: 'online', target: 0, timer: 0, bots: 0 })));
    await p.reload(); await p.click('[data-mode=classic]'); await p.waitForSelector('#mkPriv'); return p;
  };
  const S = p => p.evaluate(() => { const G = __lc.G; return G && G.s ? { n: G.s.n, turn: G.s.turn, over: G.s.over, seats: G.s.seats.map(x => x.name), me: G.s.seats.findIndex(x => x.id === G.me) } : null });
  const chat = p => p.evaluate(() => document.getElementById('chatLog').textContent);
  const room = async () => {
    const A = await tab('Ana'), B = await tab('Ben');
    await A.click('#mkPriv'); await A.waitForSelector('#room:not(.hidden) .code');
    const code = (await A.textContent('.code')).trim();
    await B.fill('#joinCode', code); await B.click('#joinGo');
    ok(await until(async () => /Ben/.test(await A.textContent('#room'))), 'Ben joins Ana\'s room ' + code);
    await A.click('#startBtn');
    ok(await until(async () => { const s = await S(B); return s && s.seats.length === 2 }), 'the game starts on both tabs');
    return [A, B];
  };

  /* 1. Ben goes quiet for 8 s (like a phone in the background: nothing he sends gets out): his seat is kept, then he plays on */
  let [A, B] = await room();
  await B.evaluate(() => { window.__send = BroadcastChannel.prototype.postMessage; BroadcastChannel.prototype.postMessage = function () {} });
  ok(await until(async () => /Ben lost connection/.test(await chat(A)), 9000), 'Ana is told Ben lost connection');
  await wait(4000);
  ok((await S(A)).seats.length === 2 && !(await S(A)).over, 'Ben keeps his seat while he is away (the game is not over)');
  await B.evaluate(() => { BroadcastChannel.prototype.postMessage = window.__send });
  ok(await until(async () => /Ben is back/.test(await chat(A)), 9000), 'Ana is told Ben is back');
  // Ben can still play his turn
  // Ana plays her turns (a Skip, a Reverse or a draw can keep the turn with her) until it is Ben's
  for (let k = 0; k < 12 && (await S(A)).turn !== 1 && !(await S(A)).over; k++) {
    await A.evaluate(() => { const s = __lc.G.s; if (s.turn !== 0) return; const m = __lc.AI.choose(s, 0); __lc.act(m.t === 'play' ? { act: 'play', card: m.card, color: m.color } : { act: m.t }) });
    await wait(400) }
  ok(await until(async () => (await S(A)).turn === 1, 8000), 'it is Ben\'s turn');
  const n0 = (await S(A)).n;
  await B.evaluate(() => { const s = __lc.G.s, m = __lc.AI.choose(s, 1); __lc.act(m.t === 'play' ? { act: 'play', card: m.card, color: m.color } : { act: m.t }) });
  ok(await until(async () => (await S(A)).n > n0, 5000), 'Ben\'s move reaches the host after he comes back');
  await A.close(); await B.close();

  /* 2. Ben presses Leave: he is out at once, with no waiting */
  [A, B] = await room();
  await B.click('#tLeave'); await B.click('#modal #lv');
  ok(await until(async () => { const s = await S(A); return s.seats.length === 1 || !!s.over }, 4000), 'Ben pressed Leave: his seat goes at once');
  ok(!/Ben lost connection/.test(await chat(A)), 'leaving on purpose isn\'t called a lost connection');
  await A.close(); await B.close();

  /* 3. Ben closes his tab: the same */
  [A, B] = await room();
  await B.close();
  ok(await until(async () => { const s = await S(A); return s.seats.length === 1 || !!s.over }, 4000), 'Ben closed his tab: his seat goes at once');

  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close();
  console.log(fail ? `${fail} FAILED, ${pass} passed` : `ALL ${pass} PASS`); process.exit(fail ? 1 : 0);
})();
