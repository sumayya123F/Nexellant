// One ball for GRIDLOCK and VYRO (games/ball.js): what you bought in either game stays yours, and both games show the same ball.
// Run with a static server on the site folder:  python3 -m http.server 8765  then  node tools/ball-test.js [http://127.0.0.1:8765]
const { chromium } = require('playwright');
const BASE = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('FAIL', m) } };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [];
  const ctx = async init => {
    const c = await b.newContext({ viewport: { width: 1200, height: 860 } });
    await c.route(/supabase|cdnjs/, r => r.abort()); await c.addInitScript(init);
    return c;
  };
  const page = async (c, path) => { const p = await c.newPage(); p.on('pageerror', e => errs.push(path + ': ' + e.message)); await p.goto(BASE + path); await p.waitForTimeout(1500); return p };

  // 1. someone who bought things in both games before they shared a ball
  let c = await ctx(() => {
    if (localStorage.getItem('t1')) return; localStorage.setItem('t1', 1);
    localStorage.setItem('gridlock-ball', JSON.stringify({ col: '#e63946', col2: '#ffffff', pat: 'stripes', deco: 'none', fin: 'metal', owned: ['stripes', 'metal'] }));
    localStorage.setItem('vyro', JSON.stringify({ finish: 'coral', owned: ['pearl', 'coral'], ownPat: ['stars', 'dots', 'marble'], ownCol: ['galaxy'], ownDeco: ['heart'], col: 'auto', gems: 5, tut: true }));
  });
  let v = await page(c, '/games/vyro/index.html'); await v.waitForFunction(() => window.__vyro);
  const L = await v.evaluate(() => __vyro.LOOK);
  ok(L.col === '#e63946' && L.pat === 'stripes' && L.fin === 'metal', 'VYRO now wears the GRIDLOCK ball (red, Stripes, Metallic)');
  ok(['stripes', 'metal', 'pearl', 'coral', 'starlight', 'dots', 'marble', 'nebula', 'heart'].every(id => L.owned.includes(id)), 'everything bought in either game is still yours: ' + L.owned.join(','));
  ok(await v.evaluate(() => __vyro.S.gems) === 5, 'gems are kept');
  await v.evaluate(() => __vyro.openStudio()); await v.click('#sTabs [data-t=fin]');
  ok(/Coral\s*Owned/.test(await v.textContent('#sItems')) && /Mirror\s*🪙 300/.test(await v.textContent('#sItems')) && /Metallic\s*Using/.test(await v.textContent('#sItems')), 'VYRO’s finish shop: Coral owned, Mirror for sale, Metallic worn');
  await v.click('#sItems [data-id=coral]'); await v.evaluate(() => __vyro.closeStudio());
  await v.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/vyro-menu.png' : '/tmp/vyro-menu.png' });
  const g = await page(c, '/games/gridlock/');
  ok(/Stripes · Coral/.test(await g.textContent('#myBallInfo')), 'GRIDLOCK shows the Coral finish picked in VYRO: ' + await g.textContent('#myBallInfo'));
  await g.click('#myBall'); await g.waitForTimeout(600); await g.click('#ballTabs [data-tab=pat]'); await g.waitForTimeout(1200);
  ok(/Marble\s*Yours/.test(await g.textContent('#tabBody')) && /Starlight\s*Yours/.test(await g.textContent('#tabBody')) && /Petals\s*💎 7/.test(await g.textContent('#tabBody')), 'GRIDLOCK’s pattern shop: Marble and Starlight from VYRO are yours, Petals costs 7 gems');
  await g.click('#tabBody [data-it=ripple]');
  ok(/you have 💎 5/.test(await g.textContent('#tryBar')), 'GRIDLOCK knows your VYRO gems');
  await g.click('#buyBtn'); await g.waitForTimeout(300);
  ok(await g.evaluate(() => JSON.parse(localStorage.getItem('vyro')).gems) === 2 && await g.evaluate(() => JSON.parse(localStorage.getItem('gridlock-ball')).pat) === 'ripple', 'Ripples bought in GRIDLOCK with 3 gems');
  await g.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/gridlock-ball.png' : '/tmp/gridlock-ball.png' });
  await g.close(); await v.reload(); await v.waitForFunction(() => window.__vyro);
  ok(await v.evaluate(() => __vyro.LOOK.pat) === 'ripple' && await v.evaluate(() => __vyro.S.gems) === 2, 'back in VYRO: Ripples on, 2 gems left');
  await c.close();

  // 2. a new player: the ball doesn't change by itself after a VYRO run
  c = await ctx(() => { if (localStorage.getItem('t2')) return; localStorage.setItem('t2', 1); localStorage.setItem('vyro-prefs', '{}') });
  v = await page(c, '/games/vyro/index.html'); await v.waitForFunction(() => window.__vyro);
  const L0 = await v.evaluate(() => __vyro.LOOK);
  await v.evaluate(() => { __vyro.S.runs = 1; __vyro.S.tut = true; localStorage.setItem('vyro', JSON.stringify(__vyro.S)) });
  await v.reload(); await v.waitForFunction(() => window.__vyro);
  ok(JSON.stringify(await v.evaluate(() => __vyro.LOOK)) === JSON.stringify(L0) && L0.col === '#3a86ff', 'a new player starts with the blue GRIDLOCK ball, and it stays that way');
  await c.close();

  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(fails ? `${fails} FAILED, ${passes} passed` : `ALL ${passes} PASS`);
  await b.close(); process.exit(fails ? 1 : 0);
})();
