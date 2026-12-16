// Background music waits until the player turns it on, in every game with music (GRIDLOCK, VYRO, PetalPop).
// Sound effects keep their own setting. Run: python3 -m http.server 8765 (repo root), then node tools/music/off-test.js
const { chromium } = require('playwright');
const U = 'http://127.0.0.1:8765/games/';
let pass = 0, fail = 0; const t = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++ };
const J = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), k);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const fresh = async (seed) => { const c = await b.newContext({ serviceWorkers: 'block' }); if (seed) await c.addInitScript(s => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)) }, seed);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p };

  // ---------- GRIDLOCK ----------
  for (const [label, seed] of [['first visit', null], ['saved settings from before', { 'gridlock-settings': { sound: true, music: true } }]]) {
    const p = await fresh(seed); await p.goto(U + 'gridlock/index.html'); await p.waitForTimeout(1500);
    let s = await p.evaluate(() => gridlock.__sound()); t(!s.music && s.sound, `GRIDLOCK ${label}: music off, sound effects on`);
    await p.click('[data-lv="0"]'); await p.waitForTimeout(3000);
    s = await p.evaluate(() => gridlock.__sound()); t(!s.playing, `GRIDLOCK ${label}: no music in a level`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400); await p.check('#setMusic'); await p.click('#resumeBtn'); await p.waitForTimeout(2500);
    s = await p.evaluate(() => gridlock.__sound()); t(s.music && s.playing, 'GRIDLOCK: turning music on in the pause menu starts it when you play on');
    await p.reload(); await p.waitForTimeout(1200); s = await p.evaluate(() => gridlock.__sound()); t(s.music, 'GRIDLOCK: music the player turned on stays on after reload');
    t(!p.errs.length, 'GRIDLOCK: no page errors ' + p.errs.join(' | ')); await p.context().close() }

  // ---------- VYRO ----------
  for (const [label, seed] of [['first visit', null], ['saved settings from before', { 'vyro-prefs': { sound: true, music: true, sfxVol: .8, musVol: .45 } }]]) {
    const p = await fresh(seed); await p.goto(U + 'vyro/index.html'); await p.waitForTimeout(1800);
    await p.evaluate(() => document.getElementById('setBtn').click()); await p.waitForTimeout(300);
    t(!(await p.isChecked('#optMusic')) && await p.isChecked('#optSound'), `VYRO ${label}: music off, sound effects on`);
    await p.check('#optMusic'); await p.waitForTimeout(200); const pr = await J(p, 'vyro-prefs'); t(pr.music === true && pr.musicPick === 1, 'VYRO: turning music on is saved as the player\'s choice');
    await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('setBtn').click()); await p.waitForTimeout(300);
    t(await p.isChecked('#optMusic'), 'VYRO: music the player turned on stays on after reload');
    t(!p.errs.length, 'VYRO: no page errors ' + p.errs.join(' | ')); await p.context().close() }

  // ---------- PetalPop ----------
  for (const [label, seed] of [['first visit', null], ['saved settings from before', { 'petalpop-settings': { music: true, sfx: true, reduced: false } }]]) {
    const p = await fresh(seed); await p.goto(U + 'petalpop/index.html'); await p.waitForTimeout(1800);
    await p.evaluate(() => document.getElementById('setBtn').click()); await p.waitForTimeout(300);
    t(await p.getAttribute('#tMusic', 'aria-pressed') === 'false' && await p.getAttribute('#tSfx', 'aria-pressed') === 'true', `PetalPop ${label}: music off, sound effects on`);
    await p.evaluate(() => document.getElementById('tMusic').click()); await p.waitForTimeout(200);
    const st = await J(p, 'petalpop-settings'); t(st.music === true && st.musicPick === 1 && st.sfx === true, 'PetalPop: turning music on is saved, sound effects unchanged');
    await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('setBtn').click()); await p.waitForTimeout(300);
    t(await p.getAttribute('#tMusic', 'aria-pressed') === 'true', 'PetalPop: music the player turned on stays on after reload');
    t(!p.errs.length, 'PetalPop: no page errors ' + p.errs.join(' | ')); await p.context().close() }

  await b.close(); console.log(fail ? `${fail} FAILED, ${pass} passed` : `ALL ${pass} PASS`); process.exit(fail ? 1 : 0) })();
