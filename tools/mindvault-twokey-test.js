// Mind Vault Two-Key Vaults: two players in one browser (?net=local), each sees half of every clue, both turn their key.
// NODE_PATH=$(npm root -g) node tools/mindvault-twokey-test.js   (static server on :8765)
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL', name, extra) } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 420, height: 860 }, serviceWorkers: 'block' });
  await ctx.route(u => !u.hostname.includes('127.0.0.1'), r => r.abort());
  const errs = [];
  const page = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://127.0.0.1:8765/games/mind-vault/index.html?net=local'); await p.waitForFunction(() => window.MindVault); return p };
  const A = await page(), B = await page();
  await A.evaluate(() => localStorage.setItem('nexellant-coins', '0'));
  // lobby
  await A.click('#twoBtn');
  ok(await A.isVisible('#tkCreate') && await A.isVisible('#tkHostNb') && /half/.test(await A.textContent('#twoLobby')), 'the Two-Key screen explains halves and offers online and nearby');
  await A.click('#tkCreate');
  await A.waitForSelector('#twoRoom:not([hidden])');
  const code = await A.evaluate(() => MindVault.TK.code);
  ok(/^[A-Z2-9]{4}$/.test(code) && (await A.textContent('.roomCode')) === code, 'Key A gets a 4-letter room code', code);
  ok(/You are Key A/.test(await A.textContent('#twoWho')), 'the maker of the room holds Key A');
  await B.click('#twoBtn'); await B.fill('#tkCode', 'ab'); await B.click('#tkJoin');
  ok(/4-letter/.test(await B.textContent('#tkStatus')), 'a short code is refused kindly');
  await B.fill('#tkCode', code.toLowerCase()); await B.click('#tkJoin');
  await B.waitForSelector('#twoRoom:not([hidden])');
  await A.waitForFunction(() => MindVault.TK.partner); await B.waitForFunction(() => MindVault.TK.partner);
  ok(/You are Key B/.test(await B.textContent('#twoWho')) && /Key A is here/.test(await B.textContent('#tkWait')), 'the friend who joins holds Key B and sees Key A');
  ok(/choosing a vault/.test(await B.textContent('#tkWait')), 'Key B waits while Key A chooses');
  // a third player can't squeeze in
  const C = await page(); await C.click('#twoBtn'); await C.fill('#tkCode', code); await C.click('#tkJoin');
  await C.waitForFunction(() => document.getElementById('tkStatus').textContent && !/Opening/.test(document.getElementById('tkStatus').textContent));
  ok(/already has two/.test(await C.textContent('#tkStatus')), 'a room holds only two explorers', await C.textContent('#tkStatus'));
  await C.close();
  // chat
  await A.fill('#tkMsg', 'Hi partner'); await A.press('#tkMsg', 'Enter');
  await B.waitForFunction(() => /Key A: Hi partner/.test(document.getElementById('tkLog').textContent));
  ok(true, 'chat messages reach the partner');
  await B.click('#tkPhr button'); await A.waitForFunction(() => /Key B: What does your card say/.test(document.getElementById('tkLog').textContent));
  ok(true, 'quick phrases work');
  // Key A chooses the vault; both see it
  await A.click('[data-tv="t1"]');
  await B.waitForFunction(() => MindVault.TK.v === 't1' && !document.getElementById('tkPlay').hidden);
  const qa = await A.textContent('#tkQ'), qb = await B.textContent('#tkQ');
  ok(/spider/.test(qa) && !/tricycle/.test(qa), 'Key A sees only its half', qa.slice(0, 160));
  ok(/tricycle/.test(qb) && !/spider/.test(qb), 'Key B sees only the other half');
  ok(/Key B’s half is on your partner’s screen/.test(qa) && /Key A’s half is on your partner’s screen/.test(qb), 'each player is told the other half is on the partner’s screen');
  // wrong key, right key, waiting, opening
  const code2 = async (p, v) => { const ins = await p.$$('#tkQ .codes input'); for (let i = 0; i < v.length; i++) await ins[i].fill(v[i]); };
  await code2(A, '16'); await A.click('#tkTurn');
  ok(/doesn’t fit/.test(await A.textContent('#tkFb')), 'a wrong answer doesn’t turn the key');
  await B.waitForFunction(() => /didn’t fit lock 1/.test(document.getElementById('tkLog').textContent));
  ok(true, 'the partner hears that the key didn’t fit');
  await code2(A, '24'); await A.click('#tkTurn');
  ok(/Your key is in/.test(await A.textContent('#tkQ')) && /Key A: turned ✓/.test(await A.textContent('#tkQ')), 'a right answer turns your key and waits for the partner');
  await B.waitForFunction(() => /Key A: turned ✓/.test(document.getElementById('tkQ').textContent));
  ok(await A.evaluate(() => !document.querySelector('#tkSteps [data-tk="0"]').classList.contains('ok')), 'one key alone doesn’t open the lock');
  await code2(B, '24'); await B.click('#tkTurn');
  await A.waitForFunction(() => document.querySelector('#tkSteps [data-tk="0"]').classList.contains('ok'));
  const opened = await B.textContent('#tkQ');
  ok(/spider/.test(opened) && /tricycle/.test(opened) && /8 × 3 = 24/.test(opened), 'when both keys turn, the lock opens and both halves show');
  // the rest of the vault
  const turn = async (p, k, kind, ans) => {
    await p.evaluate(k => { MindVault.TK.cur = k; document.querySelector(`#tkSteps [data-tk="${k}"]`).click() }, k);
    if (kind === 'text') await p.fill('#tkIn', ans); else if (kind === 'choice') await p.click(`#tkQ [data-c="${ans}"]`); else await code2(p, ans);
    await p.click('#tkTurn') };
  await turn(A, 1, 'text', 'Planet'); await turn(B, 1, 'text', 'planet ');
  await turn(A, 2, 'choice', 'Sam'); await turn(B, 2, 'choice', 'Sam');
  await A.waitForFunction(() => !document.querySelector('#tkSteps [data-tk="3"]').disabled);
  ok(true, 'after three locks the final lock wakes up');
  const fa = await A.evaluate(() => { document.querySelector('#tkSteps [data-tk="3"]').click(); return document.getElementById('tkQ').textContent });
  ok(/Box 1/.test(fa) && /Box 3/.test(fa) && !/Box 2/.test(fa), 'the final lock is split too');
  await turn(A, 3, 'code', '436'); await turn(B, 3, 'code', '436');
  await A.waitForFunction(() => MindVault.TK.done); await B.waitForFunction(() => MindVault.TK.done);
  ok(/Vault opened together/.test(await A.textContent('#tkQ')) && /\+30 🪙/.test(await A.textContent('#tkQ')), 'the vault opens together and pays 30 coins the first time');
  ok(await A.evaluate(() => JSON.parse(localStorage.getItem('mindvault-progress')).two.includes('t1')), 'the opened vault is remembered');
  await A.click('[data-tkback]');
  await B.waitForFunction(() => MindVault.TK.v === null);
  ok(/Opened ✓/.test(await A.textContent('#tkWait')), 'Key A goes back to the vault list, and Key B follows');
  await A.click('[data-tv="t2"]'); await B.waitForFunction(() => MindVault.TK.v === 't2');
  ok(/BLUE/.test(await A.textContent('#tkQ')) && /YELLOW/.test(await B.textContent('#tkQ')), 'the second vault splits its clues too');
  await A.screenshot({ path: process.env.SHOT || '/tmp/mv-a.png', fullPage: true });
  // leaving
  await B.click('#twoBack');
  await A.waitForFunction(() => !MindVault.TK.partner, null, { timeout: 8000 });
  ok(/Key B left/.test(await A.textContent('#tkLog')), 'Key A is told when Key B leaves');
  ok(errs.length === 0, 'no page errors', errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
