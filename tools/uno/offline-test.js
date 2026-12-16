// UNO with no internet: single player, pass and play on one device, and nearby play (host + 2 guests over nx/nearby.js).
// Run: python3 -m http.server 8765 (repo root), then NODE_PATH=$(npm root -g) node tools/uno/offline-test.js
// Uses the page's test hooks: uno.__state(), uno.__move(), uno.__hand(seat, cards), uno.__speed(f), uno.NB().__test.
const { chromium } = require('playwright');
const OUT = require('os').tmpdir() + '/uno-';
const U = 'http://127.0.0.1:8765/games/uno.html';
let ok = 0, bad = 0; const t = (c, m) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const wait = ms => new Promise(r => setTimeout(r, ms));
const PHONE = { width: 390, height: 844 }, DESK = { width: 1280, height: 860 };
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const errs = [];
  const mk = async (name, vp) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', permissions: ['camera'], viewport: vp, deviceScaleFactor: 1 });
    await ctx.route(u => !/^http:\/\/127\.0\.0\.1/.test(u.href), r => r.abort());   // no internet: only this computer and the local network
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false }));
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('dialog', d => d.accept());
    await p.goto(U); await p.waitForFunction(() => window.uno); return p };
  const st = p => p.evaluate(() => uno.__state());
  const overflow = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const faceUp = p => p.evaluate(() => [...document.querySelectorAll('#hand .card')].filter(c => !c.classList.contains('back')).length);

  /* ---------- 1. single player, phone size ---------- */
  {
    const P = await mk('solo', PHONE);
    t(await P.isVisible('#setup') && await P.isVisible('#hostBtn') && await P.isVisible('#joinBtn'), 'setup shows Start, Host nearby and Join nearby');
    t(/Pass and play/.test(await P.innerText('.howto')) && /Nearby/.test(await P.innerText('.howto')), 'how-to text mentions Pass and play and Nearby');
    t((await overflow(P)) <= 1, 'setup has no sideways scroll on a phone');
    await P.screenshot({ path: OUT + 'setup-phone.png', fullPage: true });
    t((await P.$$eval('#bots option', o => o.map(x => x.textContent).join(','))) === '1,2,3,4' && await P.inputValue('#bots') === '3', 'just you: 1 to 4 computer players, 3 by default');
    await P.selectOption('#timer', '0'); await P.click('#start');
    let s = await st(P);
    t(s.mode === 'solo' && s.players.map(p => p.name).join(',') === 'You,Nova,Pixel,Orbit', 'single player: You against Nova, Pixel and Orbit');
    t(await P.innerText('#turnLabel') === 'Your turn' && /Your turn\. Play a matching card or draw\./.test(await P.innerText('#notice')), 'single player starts the same as before');
    t(!(await P.isVisible('#passCover')) && (await faceUp(P)) === 7, 'your 7 cards show at once (no pass screen)');
    // a card that doesn't match is refused with the usual words
    await P.evaluate(() => uno.__hand(0, [{ c: 'wild', v: 'wild' }, ...uno.__state().players[0].hand.slice(1)]));
    const badIdx = await P.evaluate(() => { const s = uno.__state(); return s.players[0].hand.findIndex(c => c.c !== 'wild' && c.c !== s.color && c.v !== s.top.v) });
    if (badIdx >= 0) { await P.click(`#hand .card:nth-child(${badIdx + 1})`); t(/does not match/.test(await P.innerText('#notice')), 'a card that doesn’t match is refused') }
    await P.click('#hand .card:nth-child(1)'); await P.waitForSelector('#wildModal:not(.hidden)'); await P.screenshot({ path: OUT + 'solo-wild-phone.png' });
    await P.click('[data-color=green]'); await wait(50);
    t((await st(P)).color === 'green', 'playing a Wild asks for a colour, and it sticks');
    t((await overflow(P)) <= 1, 'the game has no sideways scroll on a phone');
    await P.evaluate(() => uno.__speed(0.02));
    for (let i = 0; i < 3000; i++) { s = await st(P); if (s.over) break; await P.evaluate(() => uno.__move()); await wait(15) }
    s = await st(P);
    t(s.over && s.winner >= 0 && await P.isVisible('#endModal'), 'single player game played to the end: ' + (s.winner === 0 ? 'You won' : s.players[s.winner].name + ' won'));
    t(await P.innerText('#endTitle') === (s.winner === 0 ? 'You won!' : 'Game over'), 'end screen title is the same as before');
    await P.screenshot({ path: OUT + 'solo-end-phone.png' });
    await P.context().close();
  }

  /* ---------- 2. pass and play: Ana and Ben share a phone, plus one computer player ---------- */
  {
    const P = await mk('pass', PHONE);
    await P.selectOption('#humans', '2');
    t(await P.isVisible('#name0') && await P.isVisible('#name1'), 'two people: a name box for each');
    t((await P.$$eval('#bots option', o => o.map(x => x.textContent).join(','))) === '0,1,2,3', 'with 2 people, 0 to 3 computer players (5 seats at most)');
    await P.selectOption('#humans', '4'); t((await P.$$eval('#bots option', o => o.map(x => x.textContent).join(','))) === '0,1', 'with 4 people, 0 or 1 computer player');
    await P.selectOption('#humans', '2'); await P.selectOption('#bots', '1');
    await P.fill('#name0', 'Ana'); await P.fill('#name1', 'Ben'); await P.selectOption('#timer', '0');
    await P.screenshot({ path: OUT + 'pass-setup-phone.png', fullPage: true });
    t(await P.innerText('#start') === 'Start pass and play', 'the start button says pass and play');
    await P.click('#start');
    let s = await st(P);
    t(s.mode === 'pass' && s.players.map(p => p.name + (p.human ? '' : '(cpu)')).join(',') === 'Ana,Ben,Nova(cpu)', 'seats: Ana, Ben and computer Nova');
    t(await P.isVisible('#passCover') && /Pass the device to Ana/.test(await P.innerText('#passCover')) && /I’m Ana — show my cards/.test(await P.innerText('#passGo')), 'cover: Pass the device to Ana / I’m Ana — show my cards');
    t((await faceUp(P)) === 0, 'no cards face up behind the cover');
    await P.screenshot({ path: OUT + 'pass-cover-phone.png' });
    await P.click('#passGo');
    t((await faceUp(P)) === 7 && await P.innerText('#turnLabel') === 'Your turn, Ana', 'Ana sees her own 7 cards: “Your turn, Ana”');
    const shownIsMine = () => P.evaluate(() => { const s = uno.__state(); const shown = [...document.querySelectorAll('#hand .card:not(.back)')].map(c => c.className.split(' ')[1] + c.textContent).join('|');
      const lab = v => v === 'skip' ? '⊘' : v === 'reverse' ? '⇄' : v === 'draw2' ? '+2' : v === 'wild' ? '✦' : v === 'wild4' ? '+4' : v;
      return shown === s.players[s.me].hand.map(c => c.c + lab(c.v)).join('|') && s.turn === s.me });
    t(await shownIsMine(), 'the cards on screen are Ana’s');
    // Ana forgets UNO: she plays down to one card without calling it, then Ben catches her
    const s0 = await st(P), col = s0.color;
    await P.evaluate(c => uno.__hand(0, [{ c, v: '5' }, { c: 'wild', v: 'wild' }]), col);
    await P.screenshot({ path: OUT + 'pass-ana-phone.png' });
    t(!(await P.isDisabled('#unoBtn')), 'Ana can call UNO with two cards on her turn');
    await P.click('#hand .card:nth-child(1)'); await wait(10);
    s = await st(P);
    t(s.players[0].forgot && /You have one card! Press UNO now\./.test(await P.innerText('#notice')), 'Ana played without calling UNO: "Press UNO now"');
    await P.waitForSelector('#passCover:not(.hidden)'); t(/Pass the device to Ben/.test(await P.innerText('#passCover')), 'then: Pass the device to Ben');
    t((await faceUp(P)) === 0, 'Ana’s cards are hidden while the device goes to Ben');
    await P.click('#passGo');
    t(await shownIsMine() && (await st(P)).me === 1, 'Ben sees his own cards (not Ana’s)');
    t(/No UNO call!/.test(await P.innerText('#opponents')) && !(await P.isDisabled('#catchBtn')), 'Ben can catch Ana');
    await P.click('#catchBtn'); s = await st(P);
    t(s.players[0].hand.length === 3 && /Caught! Ana draws two cards\./.test(await P.innerText('#notice')), 'Ben caught Ana: she draws two cards');
    // Ben calls UNO properly before playing his second-last card
    await P.evaluate(c => uno.__hand(1, [{ c, v: '7' }, { c, v: '8' }]), s.color);
    t(!(await P.isDisabled('#unoBtn')), 'Ben has two cards: his UNO button is ready');
    await P.click('#unoBtn'); await P.click('#hand .card:nth-child(1)'); await wait(5); s = await st(P);
    t(s.players[1].saidUno && !s.players[1].forgot && /UNO! One card left\./.test(await P.innerText('#notice')), 'Ben called UNO in time: no catching him');
    // play the game out, checking every pass screen and every hand on show
    const playOut = async () => {
      let coverChecks = 0, coverOk = true, revealOk = true, turns = 0, s;
      for (let i = 0; i < 4000; i++) {
        s = await st(P); if (s.over) break;
        if (s.cover) { coverChecks++; if ((await faceUp(P)) !== 0) coverOk = false }
        else if (s.revealed && s.turn === s.me && s.players[s.turn].human && !(await shownIsMine())) revealOk = false;
        const m = await P.evaluate(() => uno.__move()); if (m === 'play') turns++; await wait(12) }
      return { s, coverChecks, coverOk, revealOk, turns } };
    await P.evaluate(() => uno.__speed(0.02));
    let r = await playOut(); s = r.s;
    t(s.over && await P.isVisible('#endModal') && await P.innerText('#endTitle') === s.players[s.winner].name + ' wins!', `round 1 ends with a winner screen: ${await P.innerText('#endTitle')}`);
    await P.screenshot({ path: OUT + 'pass-end-phone.png' });
    await P.click('#again'); s = await st(P);
    t(s.round === 2 && s.cover && s.players.map(p => p.name).join(',') === 'Ana,Ben,Nova', 'Play again: round 2 with the same players, starting with the pass screen');
    r = await playOut(); s = r.s;
    t(r.coverOk && r.coverChecks > 3, `every "pass the device" screen hid all cards (${r.coverChecks} checks)`);
    t(r.revealOk, 'after each pass, only the player whose turn it is sees cards');
    t(s.over && await P.isVisible('#endModal'), `round 2 (Ana, Ben and Nova) played to a winner: ${s.over ? s.players[s.winner].name : '-'} after ${r.turns} plays by Ana and Ben`);
    const title = await P.innerText('#endTitle');
    t(title === s.players[s.winner].name + ' wins!', 'winner screen: ' + title);
    t(!(await P.isVisible('#passCover')), 'no pass screen over the winner screen');
    await P.context().close();
  }

  /* ---------- 3. nearby: Ana hosts, Ben and Cy join, no internet ---------- */
  {
    const H = await mk('host', DESK), G1 = await mk('guest1', PHONE), G2 = await mk('guest2', PHONE);
    await H.fill('#nbName', ''); await H.click('#hostBtn'); t(/Type your name/.test(await H.innerText('#nbHint')), 'Host nearby asks for a name first');
    await H.fill('#nbName', 'Ana'); await H.selectOption('#timer', '0'); await H.click('#hostBtn');
    await H.waitForFunction(() => uno.NB() && uno.NB().__test.code(), null, { timeout: 15000 });
    t(await H.isVisible('#lobby'), 'host: the nearby lobby is behind the pairing screen');
    for (const [G, n] of [[G1, 'Ben'], [G2, 'Cy']]) {
      const offer = await H.evaluate(() => uno.NB().__test.code());
      await G.fill('#nbName', n); await G.click('#joinBtn'); await G.waitForSelector('.nb-scanbox');
      await G.evaluate(c => uno.NB().__test.scan(c), offer);
      await G.waitForFunction(() => uno.NB().__test.code(), null, { timeout: 15000 });
      await H.evaluate(c => uno.NB().__test.scan(c), await G.evaluate(() => uno.NB().__test.code()));
      await G.waitForSelector('#lobby:not(.hidden)', { timeout: 20000 }).catch(() => {});
      t(await G.isVisible('#lobby'), n + ' joined with no internet and sees the lobby');
      await H.waitForFunction(c => uno.NB().__test.code() && uno.NB().__test.code() !== c, offer, { timeout: 15000 }).catch(() => {}) }
    await H.click('.nb-done'); await wait(300);
    t((await H.$$eval('#lbList b', l => l.map(x => x.textContent).join(','))) === 'Ana,Ben,Cy', 'host lobby lists Ana, Ben, Cy');
    t(/Waiting for Ana to start/.test(await G1.innerText('#lbSub')) && !(await G1.isVisible('#lbStart')), 'guests wait for Ana to press Start');
    t((await G1.$$eval('#lbList span:last-child', l => l.map(x => x.textContent).join(','))) === 'host,you,joined', 'guest lobby marks host and you');
    t((await H.$$eval('#lbBots option', o => o.map(x => x.textContent).join(','))) === '0,1,2', 'host can fill up to 2 empty seats with computer players');
    await H.screenshot({ path: OUT + 'nearby-lobby-host.png' }); await G1.screenshot({ path: OUT + 'nearby-lobby-guest-phone.png' });
    t((await overflow(G1)) <= 1, 'guest lobby has no sideways scroll on a phone');
    await H.selectOption('#lbBots', '1'); await H.click('#lbStart');
    await G1.waitForSelector('#game:not(.hidden)', { timeout: 5000 }).catch(() => {}); await G2.waitForSelector('#game:not(.hidden)', { timeout: 5000 }).catch(() => {});
    let s = await st(H);
    t(s.mode === 'host' && s.players.map(p => p.name + (p.human ? '' : '(cpu)')).join(',') === 'Ana,Ben,Cy,Nova(cpu)', 'game starts: Ana, Ben, Cy and computer Nova');
    let g = await st(G1);
    t(g.mode === 'guest' && g.view.me === 1 && g.view.hand.length === 7 && JSON.stringify(g.view.hand) === JSON.stringify(s.players[1].hand), 'Ben’s phone shows exactly Ben’s 7 cards');
    t(!('hand' in g.view.players[0]) && g.view.players.every(p => typeof p.n === 'number'), 'other players are shown only as card counts');
    t((await faceUp(G1)) === 7 && (await G1.$$eval('#opponents .player-name', l => l.map(x => x.textContent).join(','))) === 'Cy,Nova,Ana', 'Ben sees his cards and Cy, Nova, Ana around the table');
    t(await G1.innerText('#turnLabel') === "Ana's turn", 'Ben sees that it is Ana’s turn');
    t((await overflow(G1)) <= 1, 'guest game has no sideways scroll on a phone');
    // Ben tries to play out of turn: the host ignores it
    const before = JSON.stringify((await st(H)).players[1].hand);
    await G1.evaluate(() => { const c = uno.__state().view.hand[0]; uno.net().send('mv', { a: 'play', i: 0, c: c.c, v: c.v }) }); await wait(300);
    t(JSON.stringify((await st(H)).players[1].hand) === before && (await st(H)).turn === 0, 'a move out of turn is ignored by the host');
    // Ana (host) plays a card from her screen
    await H.evaluate(c => uno.__hand(0, [{ c, v: '3' }, ...uno.__state().players[0].hand.slice(1)]), s.color);
    await H.click('#hand .card:nth-child(1)'); await wait(300);
    s = await st(H); g = await st(G1);
    t(s.turn === 1 && g.view.turn === 1 && await G1.innerText('#turnLabel') === 'Your turn', 'Ana played; now it is Ben’s turn on his phone');
    t(g.view.top.v === '3' && /Ana played/.test(await G1.innerText('#notice')), 'Ben sees Ana’s card on the pile');
    // Ben sends moves that aren't allowed: a card that doesn't match, and a card he doesn't have
    const other = ['red', 'yellow', 'green', 'blue'].find(c => c !== s.color);
    await H.evaluate(([o]) => uno.__hand(1, [{ c: o, v: '8' }, { c: o, v: '9' }, { c: 'wild', v: 'wild4' }]), [other]); await wait(200);
    await G1.evaluate(() => uno.net().send('mv', { a: 'play', i: 0, c: uno.__state().view.hand[0].c, v: '8' }));
    await G1.evaluate(() => uno.net().send('mv', { a: 'play', i: 1, c: 'blue', v: 'skip' }));
    await G1.evaluate(() => uno.net().send('mv', { a: 'color', col: 'red' })); await wait(300);
    s = await st(H);
    t(s.turn === 1 && s.players[1].hand.length === 3 && s.top.v === '3', 'the host ignores a card that doesn’t match and a card Ben doesn’t have');
    await G1.click('#hand .card:nth-child(1)'); await wait(150);
    t(/does not match/.test(await G1.innerText('#notice')), 'Ben’s screen explains why a card can’t be played');
    // a real move from Ben's phone: Wild Draw Four, then he picks a colour
    await G1.click('#hand .card:nth-child(3)'); await G1.waitForSelector('#wildModal:not(.hidden)', { timeout: 3000 }).catch(() => {});
    t(await G1.isVisible('#wildModal'), 'Ben’s phone asks him for a colour');
    t(/Choosing a colour/.test(await H.innerText('#opponents')), 'Ana sees Ben choosing a colour');
    await G1.screenshot({ path: OUT + 'nearby-guest-wild-phone.png' });
    await G1.click('[data-color=blue]'); await wait(400);
    s = await st(H);
    t(s.top.v === 'wild4' && s.color === 'blue' && s.players[1].hand.length === 2 && s.players[2].hand.length === 11, 'host accepted Ben’s Wild Draw Four: blue, Cy draws four');
    t((await st(G2)).view.hand.length === 11 && /You draw 4 cards/.test(await G2.innerText('#notice')), 'Cy’s phone shows his four new cards');
    await G1.screenshot({ path: OUT + 'nearby-guest-phone.png' }); await H.screenshot({ path: OUT + 'nearby-host.png' });
    // play a few rounds of turns from all three devices
    await H.evaluate(() => uno.__hand(1, [{ c: 'red', v: '1' }, { c: 'green', v: '4' }, { c: 'blue', v: '6' }, { c: 'yellow', v: '2' }, { c: 'red', v: 'skip' }, { c: 'green', v: '7' }]));   // a full hand again, so the game lasts
    await H.evaluate(() => uno.__speed(0.05));
    const pages = [H, G1, G2]; let moves = 0;
    for (let i = 0; i < 400 && moves < 14; i++) { for (const p of pages) { const m = await p.evaluate(() => uno.__move()); if (m === 'play' || m === 'draw') moves++ } await wait(60); if ((await st(H)).over) break }
    t(moves >= 14 || (await st(H)).over, `the three devices took turns (${moves} moves)`);
    // Cy leaves mid-game: his seat becomes a computer player and the game goes on
    let cyLeft = false;
    if (!(await st(H)).over) {
      cyLeft = true;
      await G2.click('#settingsTop'); await wait(1200);
      s = await st(H);
      t(s.players[2].left && !s.players[2].human && s.players[2].name === 'Cy' || s.over, 'Cy left: he keeps his seat and the computer plays it');
      t(await G2.isVisible('#setup'), 'Cy is back at the start screen');
      t(/Computer plays now/.test(await G1.innerText('#opponents')), 'Ben sees that the computer plays for Cy');
      const n2 = s.players[2].hand.length; let cyMoved = false;
      for (let i = 0; i < 600; i++) { for (const p of [H, G1]) await p.evaluate(() => uno.__move()); await wait(40); s = await st(H); if (s.players[2].hand.length !== n2) cyMoved = true; if (s.over || (cyMoved && i > 20)) break }
      t(cyMoved || s.over, 'the computer took Cy’s turns');
    }
    for (let i = 0; i < 1500; i++) { s = await st(H); if (s.over) break; for (const p of [H, G1]) await p.evaluate(() => uno.__move()); await wait(30) }
    await wait(300); s = await st(H);
    t(s.over && await G1.isVisible('#endModal'), 'nearby game played to the end: ' + (s.over ? s.players[s.winner].name : '-') + ' won');
    t(!(await G1.isVisible('#again')) && /Waiting for Ana/.test(await G1.innerText('#endWait')), 'Ben waits for Ana to start the next round');
    await G1.screenshot({ path: OUT + 'nearby-end-guest-phone.png' });
    await H.click('#again'); await wait(500);
    g = await st(G1); s = await st(H);
    t(s.round === 2 && g.view.round === 2 && !(await G1.isVisible('#endModal')) && s.players.map(p => p.name).join(',') === (cyLeft ? 'Ana,Ben,Nova' : 'Ana,Ben,Cy,Nova'), 'Play again: round 2 starts on Ben’s phone too, without Cy ' + JSON.stringify([s.round, g.view && g.view.round, s.players.map(p => p.name)]));
    // the host leaves: Ben sees a friendly message and goes back to the start
    await H.click('#newGameTop'); await G1.waitForSelector('#infoModal:not(.hidden)', { timeout: 8000 }).catch(() => {});
    t(await G1.isVisible('#infoModal') && /Ana left the game/.test(await G1.innerText('#infoModal')) && await G1.isVisible('#setup'), 'host left: Ben sees "Ana left the game" and is back at the start');
    await G1.screenshot({ path: OUT + 'nearby-host-left-phone.png' });
    await G1.click('#infoOk'); t(!(await G1.isVisible('#infoModal')), 'the message closes');
    // after nearby play, single player still works the same
    await G1.selectOption('#timer', '0'); await G1.selectOption('#humans', '1'); await G1.click('#start'); s = await st(G1);
    t(s.mode === 'solo' && s.players[0].name === 'You' && (await faceUp(G1)) === 7, 'after nearby play, Start game is a normal single-player game again');
  }
  t(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(bad ? bad + ' FAILED' : 'ALL ' + ok + ' PASS'); console.log('screenshots: ' + OUT + '*.png'); await b.close(); process.exit(bad ? 1 : 0) })();
