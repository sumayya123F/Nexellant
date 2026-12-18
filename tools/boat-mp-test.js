// Boat Simulation multiplayer: public list, room codes, the host's settings, names and stickers on boats,
// chat with the word filter, mute, 6 players at most, host handover. Tabs talk over BroadcastChannel (?net=local).
// Run with a static server on the site folder:  python3 -m http.server 8765  then  node tools/boat-mp-test.js
const { chromium, devices } = require('playwright');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'ok   ' : 'FAIL ') + m) };
const until = async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise(r => setTimeout(r, 150)) } return false };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1100, height: 760 } });
  const errs = [];
  const open = async name => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ' PAGEERR ' + e.message)); await p.route(/supabase|cdnjs|peerjs/, r => r.abort());
    await p.goto('http://127.0.0.1:8765/games/boat-simulation/index.html?net=local&as=' + name); await p.locator('#mp').scrollIntoViewIfNeeded(); await p.waitForTimeout(900); return p };
  const V = (p, f, a) => p.evaluate(f, a);
  const A = await open('Ana'), Bp = await open('Ben');
  // Ana makes a public room
  await A.click('#mp-pub');
  ok(await until(async () => !(await A.isHidden('#mp-in'))), 'Ana makes a public room');
  const code = await V(A, () => __dbg.NET.code);
  ok(/^[A-Z0-9]{4}$/.test(code), 'the room has a 4-letter code ' + code);
  ok(await until(async () => (await Bp.textContent('#mp-list')).includes("Ana's room")), 'Ben sees Ana\'s room in the public list');
  await Bp.click('#mp-list [data-code]');
  ok(await until(async () => (await Bp.textContent('#mp-count')) === '2/6 players'), 'Ben joins from the list: 2/6 players');
  ok(await until(async () => (await A.textContent('#mp-roster')).includes('Ben')), 'Ana sees Ben in the room');
  ok((await A.textContent('#mp-roster')).includes('host'), 'Ana is the host');
  // host picks the world
  await A.click('#s-weather button:has-text("Snow")'); await A.fill('#s-seed', 'harbour'); await A.dispatchEvent('#s-seed', 'change');
  ok(await until(async () => (await V(Bp, () => __dbg.S.weather)) === 'snow' && (await V(Bp, () => __dbg.S.seed)) === 'harbour'), 'Ben gets the host\'s weather and world seed');
  await Bp.click('#s-weather button:has-text("Fog")');
  ok(await V(Bp, () => __dbg.S.weather) === 'snow', 'only the host can change the weather');
  // Ben picks his boat and sticker
  await Bp.click('#s-style button:has-text("Sailboat")'); await Bp.click('#mp-stickers button[aria-label="Sticker 🐬"]');
  // both sail
  await A.click('#play'); await Bp.click('#play');
  await V(Bp, () => { const D = __dbg; D.B.x += 0 });
  ok(await until(async () => V(A, () => { const p = [...__dbg.NET.pl.values()][0]; return !!(p && p.has && p.g && p.g.visible) })), 'Ana sees Ben\'s boat on the water');
  ok(await V(A, () => { const p = [...__dbg.NET.pl.values()][0]; return p.style === 'sailboat' && p.sticker === '🐬' && p.name === 'Ben' }), 'Ben\'s boat has his style, sticker and name');
  ok(await V(A, () => { const p = [...__dbg.NET.pl.values()][0]; return p.g.userData.decals.length === 4 }), 'his name and sticker are on both sides of his hull');
  ok(await V(A, () => { for (const o of __dbg.traffic.values()) if (o.g.userData.decals && o.g.userData.decals.length) return false; return true }), 'AI boats have no stickers or names');
  // move Ben next to Ana and look
  await V(Bp, ([x, z, h]) => { const D = __dbg; D.B.x = x + 12; D.B.z = z - 4; D.B.h = h }, await V(A, () => [__dbg.B.x, __dbg.B.z, __dbg.B.h]));
  ok(await until(async () => V(A, () => { const p = [...__dbg.NET.pl.values()][0], B = __dbg.B; return Math.hypot(p.x - B.x, p.z - B.z) < 20 })), 'Ben\'s moves reach Ana');
  await A.waitForTimeout(1500);
  ok(await V(A, () => { const p = [...__dbg.NET.pl.values()][0]; return p.tag.style.display === 'block' && p.tag.textContent.includes('Ben') }), 'a name tag floats over Ben\'s boat');
  // chat
  await A.click('#chatbtn'); await A.fill('#chatin', 'hello shit sailor'); await A.press('#chatin', 'Enter');
  ok(await until(async () => (await Bp.textContent('#chatpop')).includes('hello **** sailor')), 'chat arrives with the rude word hidden');
  ok(await V(Bp, () => +document.getElementById('chatbadge').textContent) === 1, 'Ben gets an unread badge');
  await A.fill('#chatin', 'again'); await A.press('#chatin', 'Enter');
  ok((await A.textContent('#chatnote')).includes('Wait a moment'), 'one message every 1.5 seconds');
  await A.waitForTimeout(1600); await A.click('#chatphrases [data-q="3"]');
  ok(await until(async () => (await V(Bp, () => __dbg.NET.chat.map(c => c.text).join('|'))).includes('Look, a whale!')), 'quick phrases work');
  // a catch is announced
  await V(A, () => { __dbg.B.v = 0 }); await A.keyboard.press('Escape'); await A.keyboard.press('f');
  await until(async () => (await V(A, () => __dbg.FG.state)) === 'wait'); await V(A, () => { __dbg.FG.wait = 0 });
  await A.waitForFunction(() => __dbg.FG.state === 'bite', null, { polling: 50 }); await V(A, () => __dbg.fishPress());
  ok(await until(async () => (await V(Bp, () => __dbg.NET.chat.map(c => c.text).join('|'))).includes('Ana caught')), 'Ben hears what Ana caught');
  await A.keyboard.press('Escape');
  // war in the room: the host picks War, the host's fleet is the fleet everyone sees, shells and hits are shared
  await A.keyboard.press('Tab'); await A.click('#p-tabs button:has-text("Weather")'); await A.click('#p-weather button:has-text("War")'); await A.keyboard.press('Tab');
  ok(await until(async () => (await V(Bp, () => __dbg.S.weather)) === 'war'), 'the host picks War and Ben is in the war too');
  ok(await until(async () => V(Bp, () => __dbg.fleet.length === 6 && __dbg.fleet.every(f => f.nx !== undefined))), 'Ben gets the host\'s fleet');
  await A.waitForTimeout(600);
  ok(await until(async () => { const a = await V(A, () => __dbg.fleet.map(f => [f.x, f.z])), b = await V(Bp, () => __dbg.fleet.map(f => [f.x, f.z])); return a.every((q, i) => Math.hypot(q[0] - b[i][0], q[1] - b[i][1]) < 25) }), 'the fleet ships are in the same place for both players');
  await V(A, () => { __dbg.B.v = 0 }); const shellsB = await V(Bp, () => __dbg.war().shells); await A.keyboard.press('f');
  ok(await until(async () => (await V(Bp, () => __dbg.war().shells)) > shellsB, 3000), 'Ben sees the shell from Ana\'s cannon');
  const tgt = await V(A, () => __dbg.fleet.findIndex(f => f.def.team === 'enemy' && f.sink === -1)), hp0 = await V(A, i => __dbg.fleet[i].hp, tgt);
  await V(Bp, i => { const f = __dbg.fleet[i]; __dbg.explode(f.x, f.z, 12) }, tgt);
  ok(await until(async () => (await V(A, i => __dbg.fleet[i].hp, tgt)) < hp0), 'Ben hits an enemy ship and the host\'s ship takes the damage');
  ok(await until(async () => (await V(Bp, i => __dbg.fleet[i].hp, tgt)) < hp0), 'the damage comes back to Ben');
  await A.keyboard.press('Tab'); await A.click('#p-tabs button:has-text("Weather")'); await A.click('#p-weather button:has-text("Clear")'); await A.keyboard.press('Tab');
  ok(await until(async () => V(Bp, () => __dbg.S.weather === 'clear' && __dbg.fleet.length === 0)), 'the host picks Clear and the fleets leave for everyone');
  // mute
  await Bp.keyboard.press('Tab'); await Bp.click('#p-back');
  await Bp.click('#mp-roster [data-mute]');
  await A.waitForTimeout(1600); await V(A, () => __dbg.sendChat({ t: 'can you hear me' }));
  await Bp.waitForTimeout(800);
  ok(!(await V(Bp, () => __dbg.NET.chat.map(c => c.text).join('|'))).includes('can you hear'), 'muting a player hides their chat');
  ok(await until(async () => V(A, () => { const p = [...__dbg.NET.pl.values()][0]; return !p.g.visible })), 'Ben back on the start screen: his boat leaves the water');
  // private room by code, 6 players max
  const C = await open('Cat');
  await C.fill('#mp-code', code); await C.click('#mp-join');
  ok(await until(async () => (await C.textContent('#mp-count')) === '3/6 players'), 'Cat joins with the code');
  const more = [];
  for (const n of ['Dan', 'Eve', 'Fay', 'Gus']) { const p = await open(n); more.push(p); await p.fill('#mp-code', code); await p.click('#mp-join'); await p.waitForTimeout(400) }
  await A.waitForTimeout(2500);
  const G = more[3];
  ok(await until(async () => (await G.textContent('#mp-status')).includes('full')), 'the 7th player is told the room is full');
  ok(await V(A, () => __dbg.NET.ch.roster().length) === 6, 'the room holds 6 players');
  // wrong code
  await G.fill('#mp-code', 'ZZZZ'); await G.click('#mp-join');
  ok(await until(async () => (await G.textContent('#mp-status')).includes('No room')), 'a wrong code says no room');
  // host leaves: Ben becomes host
  await A.keyboard.press('Tab'); await A.click('#p-back'); await A.click('#mp-leave');
  ok(await until(async () => (await V(Bp, () => __dbg.hostKey() === __dbg.N.ME))), 'when the host leaves, the next player becomes host');
  ok(await until(async () => (await Bp.textContent('#mp-roster')).includes('host')), 'Ben\'s list shows he is the host');
  // rude names
  const H = more[2]; await H.click('#mp-leave').catch(() => {}); await H.fill('#mp-name', 'shit'); await H.dispatchEvent('#mp-name', 'input'); await H.click('#mp-pub');
  ok((await H.textContent('#mp-status')).includes('different name'), 'a rude name is not allowed');
  console.log(errs.join('\n') || 'no errors'); console.log(pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail || errs.length ? 1 : 0);
})();
