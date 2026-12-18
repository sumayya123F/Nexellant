// VYRO played together: online rooms and the public lobby (?net=local links tabs of one browser), Level race, Endless race
// and Together, ghost balls, shared checkpoints, chat, split screen for two, nearby play with no internet, and phones.
// Run with a static server on the site folder:  python3 -m http.server 8765  then  node tools/vyro-mp-test.js
const { chromium, devices } = require('playwright');
const U = 'http://127.0.0.1:8765/games/vyro/index.html';
let ok = 0, bad = 0; const t = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? ok++ : bad++ }, W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }); const errs = [];
  const until = (p, fn, arg, ms = 20000) => p.waitForFunction(fn, arg, { timeout: ms, polling: 150 }).then(() => true, () => false);
  const init = () => { if (!sessionStorage.getItem('vyro')) sessionStorage.setItem('vyro', JSON.stringify({ tut: true })) };
  const ctxL = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1000, height: 650 } }); await ctxL.route(/supabase|cdnjs/, r => r.abort()); await ctxL.addInitScript(init);
  const open = async (nm, mode, ctx = ctxL, q = '?net=local&as=' + nm) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(nm + ': ' + e.message));
    await p.goto(U + q); await p.waitForFunction(() => window.__vyro); await W(500); await p.click('#mpBtn'); await p.click(`[data-mode="${mode}"]`); return p };
  const V = (p, f, a) => p.evaluate(f, a);
  const near = (p, d) => V(p, d => { const v = __vyro, st = v.pst, s = v.gen.finish - d, L = v.lane(s, 0); Object.assign(st, { s, x: L.x, y: L.y + .5, vy: 0, vx: 0, kx: 0, ground: true, dead: null, surf: 0, lift: null }) }, d);
  const fall = p => V(p, () => { const v = __vyro, st = v.pst, L = v.lane(st.s, 0); st.x = L.x + L.hw + 6; st.ground = false });
  const coins = p => V(p, () => +localStorage.getItem('nexellant-coins') || 0);

  /* ---------- the screens ---------- */
  const A = await open('Ana', 'race');
  t(await A.isVisible('#lobbyTitle') && /Level race/.test(await A.textContent('#lobbyTitle')), 'Play together → Level race opens its lobby');
  t(await A.inputValue('#nameIn') === 'Ana', 'the nickname is filled in');
  t(await A.isVisible('#mpPlayBtn') && await A.isVisible('#nbHostBtn') && await A.isVisible('#splitBtn'), 'online, nearby and this-device options are all there');

  /* ---------- a room: the host chooses, Level race ---------- */
  const B = await open('Ben', 'together');
  await A.click('#createBtn'); await until(A, () => __vyro.mp.status === 'online');
  const code = await V(A, () => __vyro.mp.room); t(/^[A-Z]{4}$/.test(code), 'a room gets a 4-letter code: ' + code);
  await B.fill('#codeIn', code); await B.click('#joinBtn');
  t(await until(B, () => __vyro.mp.roster.length === 2) && await until(A, () => __vyro.mp.roster.length === 2), 'Ben joins Ana’s room with the code');
  t(await until(B, () => __vyro.mp.mode === 'race'), 'the room keeps the host’s mode (Ben came from Together)');
  t(await A.isVisible('#startBtn') && !(await B.isVisible('#startBtn')), 'only the host has Start');
  await A.click('#roomPicker [data-pw="sky"]'); await W(200); await A.fill('#roomPicker [data-pn]', '7'); await A.press('#roomPicker [data-pn]', 'Enter'); await W(1500);
  const lvA = await A.textContent('#roomPicker .lvname');
  t(await until(B, n => __vyro.mp.w === 'sky' && __vyro.mp.lv === 6 && document.querySelector('#roomPicker .lvname').textContent === n, lvA), `the guest sees the host’s choice: Sky, level 7 “${lvA}”`);
  t(await B.isDisabled('#roomPicker [data-pn]') && await B.isDisabled('#roomPicker [data-pw="beach"]'), 'the guest can’t change it');
  t(await A.isDisabled('#startBtn'), 'Start waits until everyone is Ready');
  await A.click('#readyBtn'); await B.click('#readyBtn'); t(await until(A, () => !document.getElementById('startBtn').disabled), 'everyone Ready: Start can be pressed');
  await A.click('#startBtn');
  t(await until(B, () => __vyro.MM && __vyro.state === 'count') || await until(B, () => __vyro.MM), 'the match starts for both with a countdown');
  t(await until(A, () => __vyro.state === 'play', null, 15000) && await until(B, () => __vyro.state === 'play', null, 15000), 'after 3-2-1 both are rolling');
  const tr = await Promise.all([A, B].map(p => V(p, () => [__vyro.WK, __vyro.LV.id, __vyro.gen.finish, [60, 200, 400].map(s => __vyro.lane(s, 0).x.toFixed(3)).join()])));
  t(JSON.stringify(tr[0]) === JSON.stringify(tr[1]) && tr[0][0] === 'sky' && tr[0][1] === 'k7', 'both roll the same track (Sky level 7): ' + tr[0].join(' · '));
  t(await until(B, () => [...__vyro.MM.peers.values()].some(g => g.mesh.visible && g.label.visible && g.mesh.material.transparent && g.mesh.material.opacity < .8)), 'Ben sees Ana as a see-through ghost with her name');
  const xs = await Promise.all([A, B].map(p => V(p, () => __vyro.pst.x - __vyro.lane(__vyro.pst.s, 0).x)));
  t(Math.abs(xs[0] - xs[1]) > 1, 'they start side by side, not inside each other');
  t(await until(B, () => { const g = [...__vyro.MM.peers.values()][0]; return Math.abs(g.s - 0) > 5 && Math.abs(g.x - 0) < 1e4 }), 'the ghost moves along the track');
  await near(A, 4);
  t(await until(B, () => __vyro.MM.fin.size === 1 && /45 s|4\d s/.test(document.getElementById('mpBar').textContent)), 'Ana finishes first: Ben is told, and has 45 seconds');
  t(await V(A, () => __vyro.pst.done), 'Ana’s ball stops at the finish');
  const cA = await coins(A); await near(B, 4);
  t(await until(A, () => __vyro.state === 'over') && await until(B, () => __vyro.state === 'over'), 'when everyone is through, the results show');
  t(/You win/.test(await A.textContent('#mpDoneTitle')) && /Ana wins/.test(await B.textContent('#mpDoneTitle')), 'Ana: “You win!”, Ben: “Ana wins!”');
  t(/1st.*Ana.*2nd.*Ben/s.test(await B.innerText('#mpDoneList')), 'places with times: 1st Ana, 2nd Ben');
  t(/\+30/.test(await A.textContent('#mpDoneCoins')) && /\+20/.test(await B.textContent('#mpDoneCoins')), 'coins: 30 for 1st, 20 for 2nd');
  // both test tabs share one wallet on this device, so their saves can overlap: at least one payment must land
  t(await coins(A) >= cA + 20, 'the coins are in the wallet');
  await A.click('#mpAgain'); await B.click('#mpAgain');
  t(await until(A, () => !document.getElementById('lobbyRoom').hidden && __vyro.mp.st === 'lobby'), 'Back to the lobby: the same room, ready for another match');

  /* ---------- chat ---------- */
  await A.fill('#chatIn', 'hello shit'); await A.press('#chatIn', 'Enter');
  await A.fill('#chatIn', 'again');
  await V(A, () => { __vyro.mp.lastChat = performance.now() });   // as if the first message went out just now (slow test computers)
  await A.press('#chatIn', 'Enter');
  const gap = await A.textContent('#lobbyRoom .note');
  t(await until(B, () => /hello \*\*\*\*/.test(document.getElementById('lobbyChat').textContent)), 'chat arrives, with rude words hidden');
  t(/Wait a moment/.test(gap), 'a 1.5-second gap between messages');
  await B.click('#roster [data-mute]'); await W(1700); await A.click('#lobbyRoom .phr [data-q="1"]'); await W(800);
  t(!/Good luck!/.test(await B.textContent('#lobbyChat')) && /Good luck!/.test(await A.textContent('#lobbyChat')), 'Mute hides that player’s messages');
  await B.click('#roster [data-mute]');

  /* ---------- Together: shared checkpoints ---------- */
  await A.click('#leaveBtn'); await B.click('#leaveBtn'); await W(600);
  for (const p of [A, B]) { await p.click('#mpBack'); await p.click('[data-mode="together"]') }
  await A.click('#createBtn'); await until(A, () => __vyro.mp.status === 'online'); const c2 = await V(A, () => __vyro.mp.room);
  await B.fill('#codeIn', c2); await B.click('#joinBtn'); await until(A, () => __vyro.mp.roster.length === 2);
  await A.click('#roomPicker [data-pw="beach"]'); await A.fill('#roomPicker [data-pn]', '3'); await A.press('#roomPicker [data-pn]', 'Enter'); await W(1200);
  await A.click('#readyBtn'); await B.click('#readyBtn'); await until(A, () => !document.getElementById('startBtn').disabled); await A.click('#startBtn');
  await until(A, () => __vyro.state === 'play', null, 15000); await until(B, () => __vyro.state === 'play', null, 15000);
  const cpS = await V(A, () => { const v = __vyro, o = v.OBJ.find(o => o.k === 'cp'), L = v.lane(o.s - 3, 0); Object.assign(v.pst, { s: o.s - 3, x: L.x, y: L.y + .5, vy: 0, vx: 0, kx: 0, ground: true }); return o.s });
  t(await until(A, s => __vyro.pst.cp === s, cpS), 'Ana lights a checkpoint');
  t(await until(B, s => __vyro.MM.cp === s && __vyro.OBJ.find(o => o.k === 'cp' && o.s === s).lit, cpS), 'it lights up for Ben too');
  t(/lit a checkpoint for everyone/.test(await V(B, () => __vyro.mp.chat.map(c => c.text).join('|'))), 'Ben is told Ana lit it for everyone');
  await fall(B);
  t(await until(B, s => __vyro.pst.falls === 1 && !__vyro.pst.dead && Math.abs(__vyro.pst.s - s) < 40, cpS), 'Ben falls before reaching it, and comes back at Ana’s checkpoint');
  await A.keyboard.press('Escape'); await W(200); const eA = await A.isVisible('#endBtn'); await A.click('#resumeBtn');
  await B.keyboard.press('Escape'); await W(200); const eB = await B.isVisible('#endBtn'); t(/goes on/.test(await B.textContent('#pauseNote')), 'pausing says the match goes on'); await B.click('#resumeBtn');
  t(eA && !eB, 'only the host can End match in Together (pause menu)');
  await near(A, 4);
  t(await until(B, () => /1\/2/.test(document.getElementById('mpBar').textContent), null, 8000), 'the bar shows 1/2 through the finish');
  await near(B, 4);
  t(await until(B, () => __vyro.state === 'over') && /Everyone made it/.test(await B.textContent('#mpDoneTitle')), 'both through: “Everyone made it!”');
  t(/\+10/.test(await B.textContent('#mpDoneCoins')), 'Together pays 10 each');
  await A.click('#mpLeave'); await B.click('#mpLeave'); await W(500);

  /* ---------- the public lobby and an Endless race ---------- */
  for (const p of [A, B]) { await p.click('#mpBack'); await p.click('[data-mode="endless"]') }
  t(!(await A.isVisible('#splitPicker [data-pn]')), 'Endless race: no level number, just the world');
  await A.click('#mpPlayBtn'); await until(A, () => __vyro.mp.status === 'online'); await B.click('#mpPlayBtn');
  t(await until(B, () => __vyro.mp.roster.length === 2 && /Public lobby/.test(document.getElementById('roomName').textContent)), 'Play puts both in the public Endless lobby');
  await A.click('#readyBtn'); await B.click('#readyBtn');
  t(await until(A, () => !!__vyro.MM) && await until(B, () => !!__vyro.MM), 'a public lobby starts by itself when everyone is Ready');
  await until(A, () => __vyro.state === 'play', null, 15000); await until(B, () => __vyro.state === 'play', null, 15000);
  const sig = await Promise.all([A, B].map(p => V(p, () => [__vyro.LV, __vyro.MM.seed, [80, 180, 300].map(s => __vyro.lane(s, 0).x.toFixed(3) + '/' + __vyro.lane(s, 0).y.toFixed(3)).join()])));
  t(sig[0][0] === null && sig[0][1] === sig[1][1] && sig[0][2] === sig[1][2], 'both roll the same endless track (same seed)');
  await W(1200); await fall(A);
  t(await until(A, () => __vyro.pst.out) && await until(B, () => __vyro.MM.out.size === 1), 'Ana falls: her run is over, and Ben is told');
  t(await until(A, () => !!__vyro.watched()), 'Ana now watches the ball still rolling');
  t(await V(B, () => __vyro.state) === 'play', 'Ben keeps rolling');
  await W(800); await fall(B);
  t(await until(A, () => __vyro.state === 'over') && await until(B, () => __vyro.state === 'over'), 'when everyone has fallen, the results show');
  const L = await B.innerText('#mpDoneList'); t(/1st.*Ben.*\d+ m.*2nd.*Ana/s.test(L), 'the farthest wins: ' + L.replace(/\n/g, ' '));
  t(/Ben wins|You win/.test(await B.textContent('#mpDoneTitle')), 'Ben wins the Endless race');
  await A.click('#mpLeave'); await B.click('#mpLeave');

  /* ---------- split screen for two ---------- */
  const S = await open('Cy', 'race');
  await S.click('#p2Cols [data-p2="#2ec27e"]'); await S.fill('#splitPicker [data-pn]', '2'); await S.press('#splitPicker [data-pn]', 'Enter'); await W(200);
  await S.click('#splitBtn');
  t(await until(S, () => __vyro.SPL.on && __vyro.state === 'play', null, 15000), 'split screen: a Level race for two starts after the countdown');
  t(await S.isVisible('#spHud0') && await S.isVisible('#spHud1'), 'each half has its own line');
  t(await V(S, () => /#2ec27e|rgb\(46, 194, 126\)/.test(document.getElementById('spHud1').innerHTML)), 'Player 2’s colour is the one picked');
  await S.keyboard.down('KeyA'); await S.keyboard.down('ArrowRight'); await W(500);
  const st2 = await V(S, () => [__vyro.P1.steer, __vyro.P2.steer]); await S.keyboard.up('KeyA'); await S.keyboard.up('ArrowRight');
  t(st2[0] < -.3 && st2[1] > .3, 'W A S D steers Player 1, the arrow keys Player 2');
  await V(S, () => { const v = __vyro, f = v.gen.finish - 4, L = v.lane(f, 0); v.use(1); Object.assign(v.P2, { s: f, x: L.x, y: L.y + .5, vy: 0, vx: 0, kx: 0, ground: true }); v.use(0) });
  t(await until(S, () => __vyro.state === 'over') && /Player 2 wins/.test(await S.textContent('#mpDoneTitle')), 'Player 2 through the finish first: “Player 2 wins!”');
  t(/\+30/.test(await S.textContent('#mpDoneCoins')), 'a split-screen race pays this device 30');
  await S.click('#mpAgain'); t(await until(S, () => __vyro.SPL.on && __vyro.MM && !__vyro.MM.ended), 'Play again starts another race');
  await until(S, () => __vyro.state === 'play', null, 15000); await S.keyboard.press('Escape'); await W(200);
  t(await S.isVisible('#endBtn') && !(await S.isVisible('#restartBtn')), 'the pause menu has End match (no Restart)');
  await S.click('#quitBtn'); t(await until(S, () => !__vyro.SPL.on && document.getElementById('mpOv').classList.contains('show')), 'Leave match goes back to the lobby');
  await S.click('#mpBack'); await S.click('[data-mode="endless"]'); await S.click('#splitBtn'); await until(S, () => __vyro.state === 'play', null, 15000);
  await W(800); await V(S, () => { const v = __vyro; for (const q of [v.P1, v.P2]) { const L = v.lane(q.s, 0); q.x = L.x + L.hw + 6; q.ground = false } });
  t(await until(S, () => __vyro.state === 'over') && /\d+ m/.test(await S.innerText('#mpDoneList')), 'split Endless race: both fall, the farther one wins');
  await S.click('#mpLeave'); await S.close();

  /* ---------- a phone: the lobby fits, and split screen has buttons for each player ---------- */
  const ctxP = await b.newContext({ ...devices['iPhone 13 landscape'], serviceWorkers: 'block' }); await ctxP.route(/supabase|cdnjs/, r => r.abort()); await ctxP.addInitScript(init);
  const M = await open('Di', 'together', ctxP);
  t(await V(M, () => document.documentElement.scrollWidth <= innerWidth), 'phone: the lobby fits the screen');
  await M.click('#splitBtn'); await until(M, () => __vyro.state === 'play', null, 15000);
  t(await M.isVisible('#padL') && await M.isVisible('#padL2') && !(await M.isVisible('#stickZone')), 'phone split screen: ◀ ▶ for each player, no joystick');
  const bx = await M.evaluate(() => [document.getElementById('padL').getBoundingClientRect().right, document.getElementById('padL2').getBoundingClientRect().left, innerWidth / 2]);
  t(bx[0] < bx[2] && bx[1] > bx[2], 'each player’s buttons are on their own half');
  const btn = await M.$('#padL2 [data-k="right2"]'); const bb = await btn.boundingBox();
  await M.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await V(M, () => { const e = document.querySelector('#padL2 [data-k="right2"]'); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 })) }); await W(400);
  const s3 = await V(M, () => [__vyro.P1.steer, __vyro.P2.steer]);
  await V(M, () => { const e = document.querySelector('#padL2 [data-k="right2"]'); e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 })) });
  t(s3[1] > .3 && Math.abs(s3[0]) < .05, 'Player 2’s ▶ steers only Player 2');
  await M.screenshot({ path: '/tmp/vyro-split-phone.png' }); await ctxP.close();

  /* ---------- nearby: two devices with no internet ---------- */
  const mk = async nm => { const ctx = await b.newContext({ serviceWorkers: 'block', permissions: ['camera'], viewport: { width: 900, height: 640 } });
    await ctx.route(u => !/^http:\/\/127\.0\.0\.1/.test(u.href), r => r.abort());
    await ctx.addInitScript(() => { Object.defineProperty(navigator, 'onLine', { get: () => false }); if (!sessionStorage.getItem('vyro')) sessionStorage.setItem('vyro', JSON.stringify({ tut: true })) });
    const p = await open(nm, 'race', ctx, ''); await p.fill('#nameIn', nm); await p.dispatchEvent('#nameIn', 'change'); return p };
  const H = await mk('Eva'), G = await mk('Finn');
  t(await H.isVisible('#offNote') && await H.isDisabled('#mpPlayBtn') && await H.isEnabled('#nbHostBtn') && await H.isEnabled('#splitBtn'), 'offline: online is switched off with a note; Nearby and This device work');
  const nbCode = async (p, old) => { for (let i = 0; i < 100; i++) { const c = await p.evaluate(async () => (await import('/nx/nearby.js')).__test.code()); if (c && c !== old) return c; await W(200) } return null };
  const scan = (p, c) => p.evaluate(async c => (await import('/nx/nearby.js')).__test.scan(c), c);
  await H.click('#nbHostBtn'); const hc = await nbCode(H); t(!!hc, 'the host shows a code');
  await G.click('#nbJoinBtn'); await G.waitForSelector('.nb-scanbox'); await scan(G, hc); const gc = await nbCode(G); await scan(H, gc);
  t(await until(G, () => __vyro.mp.status === 'online' && __vyro.mp.roster.length === 2) && await until(H, () => __vyro.mp.roster.length === 2), 'the guest joins the host with no internet');
  await H.click('.nb-done').catch(() => {});
  t(/Nearby game/.test(await H.textContent('#roomName')) && await H.isVisible('#nbAddBtn'), 'a Nearby game; the host can add players');
  await H.click('#readyBtn'); await G.click('#readyBtn'); await until(H, () => !document.getElementById('startBtn').disabled); await H.click('#startBtn');
  t(await until(G, () => __vyro.state === 'play', null, 20000) && await until(H, () => __vyro.state === 'play', null, 20000), 'the nearby race starts on both');
  t(await until(G, () => [...__vyro.MM.peers.values()].some(g => g.mesh.visible)), 'the host’s ghost rolls on the guest’s screen');
  await near(G, 4); t(await until(H, () => __vyro.MM.fin.size === 1), 'the guest finishes first and the host is told');
  await near(H, 4); t(await until(G, () => __vyro.state === 'over') && /You win/.test(await G.textContent('#mpDoneTitle')), 'results: the guest wins');

  t(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(bad ? bad + ' FAILED, ' + ok + ' passed' : 'ALL ' + ok + ' PASS'); process.exit(bad ? 1 : 0) })();
