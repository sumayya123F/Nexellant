// GRIDLOCK: on a locked level the racing computer ball (Nova) gets a key before it goes to the gate, and the key stays
// for you. Needs the site on 8765 (python3 -m http.server 8765). Run: NODE_PATH=$(npm root -g) node tools/gridlock/ai-key-test.js
const { chromium } = require('playwright');
let ok = 0, bad = 0; const t = (c, m) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1100, height: 700 } }); await ctx.route(/supabase|cdnjs/, r => r.abort());
  const ids = ['easy-1','easy-2','easy-3','easy-4','easy-5','medium-1','medium-2','medium-3','medium-4','medium-5','hard-1','hard-2','hard-3','hard-4','hard-5'];
  await ctx.addInitScript(ids => { localStorage.setItem('gridlock-progress', JSON.stringify({ done: ids, best: {} })); localStorage.setItem('gridlock-met', '["friendly","curious","explorer","competitive","careful"]');
    localStorage.setItem('gridlock-settings', JSON.stringify({ sound: false, music: false, ai: true, chat: true })) }, ids);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/games/gridlock/index.html'); await p.waitForSelector('[data-lv]'); await W(800);
  const S = () => p.evaluate(() => gridlock.state), K = () => p.evaluate(() => gridlock.__key()), nova = async () => (await S()).ai.find(a => a.name === 'Nova');
  const start = async () => { await p.evaluate(() => document.querySelector('[data-lv="14"]').click()); await W(1500);
    await p.evaluate(() => { const s = gridlock.state; gridlock.__set({ x: s.x, z: s.z }) });
    // you set off (so Nova starts too), then stay out of the way
    await p.keyboard.down('w'); await W(900); await p.keyboard.up('w'); await setOff() };
  const setOff = async () => { for (let i = 0; i < 40; i++) { const n = await nova(); if (n && n.live && n.mode !== 'waiting' && n.mode !== '') return; await W(500) } };
  await start(); let n = await nova(), k = await K();
  t((await S()).level === 14 && k && k.locked, 'Hard 5 has a locked gate');
  t(!!n && n.live, 'Nova, the racing ball, sets off');
  t(n && n.mode === 'key' && !n.hasKey, `Nova heads for the key first (mode: ${n && n.mode})`);
  // put Nova right on the gate without a key: it doesn't count
  await p.evaluate(() => { const i = gridlock.state.ai.findIndex(a => a.name === 'Nova'), e = gridlock.state.exit; gridlock.__ai(i, { x: e.x, z: e.z, y: e.y, speed: 0, path: null, timer: 5 }) }); await W(600);
  n = await nova(); t(n.live && !(await S()).raced, 'Nova on the gate with no key: the gate doesn\'t let it finish');
  // put Nova on the key
  await p.evaluate(() => { const i = gridlock.state.ai.findIndex(a => a.name === 'Nova'), k = gridlock.__key(); gridlock.__ai(i, { x: k.x, z: k.z, y: k.y, speed: 0, path: null, timer: 0 }) }); await W(800);
  n = await nova(); k = await K();
  t(n.hasKey, 'Nova picks up a key');
  t(/Nova found a key/.test(await p.innerText('#hint')) && /still there for you/.test(await p.innerText('#hint')), 'a note says the key is still there for you');
  t(k.locked && !k.got, 'your gate is still locked and the key is still there');
  t(await p.isVisible('#keyPill') && /Find the key/.test(await p.innerText('#keyPill')), 'the top still says Find the key');
  await W(1500); n = await nova(); t(n.mode === 'race' || n.mode === 'switch', `then Nova heads for the gate, pressing the switches on the way if needed (mode: ${n.mode})`);
  // Nova reaches the gate with its key
  await p.evaluate(() => { const i = gridlock.state.ai.findIndex(a => a.name === 'Nova'), e = gridlock.state.exit; gridlock.__ai(i, { x: e.x, z: e.z, y: e.y, speed: 0, path: null, timer: 5 }) }); await W(600);
  t((await S()).raced && !(await nova()).live, 'with its key, Nova finishes at the gate');
  // you take the same key afterwards
  await p.evaluate(() => { const k = gridlock.__key(); gridlock.__set({ x: k.x, z: k.z, y: k.y, vy: 0, air: false, speed: 0 }) }); await W(600);
  k = await K(); t(k.got && !k.locked, 'you can still collect the key after Nova');
  await p.evaluate(() => { const e = gridlock.state.exit; gridlock.__set({ x: e.x, z: e.z, y: e.y, vy: 0, air: false, speed: 0 }) }); await W(900);
  t((await S()).screen === 'done', 'and then you finish the level');
  // the other way round: you take the key first, Nova still needs its own
  await p.evaluate(() => document.querySelector('#levelsBtn').click()); await W(600); await start();
  await p.evaluate(() => { const k = gridlock.__key(); gridlock.__set({ x: k.x, z: k.z, y: k.y, vy: 0, air: false, speed: 0 }) }); await W(600);
  t((await K()).got, 'a new try: you take the key first');
  await p.evaluate(() => { const i = gridlock.state.ai.findIndex(a => a.name === 'Nova'); gridlock.__ai(i, { path: null, timer: 0 }) }); await W(800);
  n = await nova(); t(n.mode === 'key' && !n.hasKey, `Nova still goes for a key of its own (mode: ${n.mode})`);
  // a level without a key: Nova races straight to the gate
  await p.evaluate(() => document.querySelector('#levelsBtn').click()); await W(600);
  await p.evaluate(() => document.querySelector('[data-lv="5"]').click()); await W(1500);
  await p.keyboard.down('w'); await W(900); await p.keyboard.up('w'); await setOff();
  n = await nova(); t(!(await K()) && n && n.mode === 'race', `Medium 1 (no key): Nova races straight to the gate (mode: ${n && n.mode})`);
  t(!errs.length, 'no page errors ' + errs.join(' | ').slice(0, 200));
  console.log(bad ? bad + ' FAILED, ' + ok + ' passed' : 'ALL ' + ok + ' PASS'); await b.close(); process.exit(bad ? 1 : 0) })();
