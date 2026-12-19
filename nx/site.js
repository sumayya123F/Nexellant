// Nexellant's website: the logo intro, the header (☰ · logo · search · favorites · theme · coins), the sidebar, the
// homepage with its catalogue, a page for every game, Favorites, Settings, Update and Help with its assistant.
// Profile, Friends, Invite Friends and My Rooms are drawn by nx/social.js (loaded when one of them opens).
(() => {
'use strict';
const NX = window.NX, $ = id => document.getElementById(id), html = document.documentElement;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} } };

/* ---------- the catalogue: every Nexellant game, in its category ---------- */
const CATS = [
  { id: 'cards', name: 'Card games', glyph: '🂡', c: ['#3e6fd6', '#16285e'] },
  { id: 'fights', name: 'Fights', glyph: '⚔️', c: ['#a34d78', '#3a1631'] },
  { id: 'puzzle', name: 'Puzzle', glyph: '🧩', c: ['#c48a2c', '#4a2a12'] },
  { id: 'arcade', name: 'Arcade', glyph: '🕹️', c: ['#6b54d6', '#231a59'] },
  { id: 'strategy', name: 'Strategy', glyph: '♟', c: ['#2f938c', '#0f3740'] },
  { id: 'adventures', name: 'Adventures', glyph: '🗺️', c: ['#3e7fb0', '#122c4a'] },
  { id: 'escape', name: 'Escape Room', glyph: '🗝️', c: ['#a8673f', '#3a1f14'] },
  { id: 'simulation', name: 'Simulation', glyph: '⚓', c: ['#3f9a63', '#123a24'] },
];
// url: playable now. Without one, the game is in development and has a preview page instead.
const GAMES = [
  { name: 'Last Card', cat: 'cards', glyph: '🃏', url: 'games/lastcard/index.html', img: { sm: 'games/art/lastcard/logo-sm.webp', big: 'games/art/lastcard/logo.webp' }, c: ['#7c3aed', '#1e1b4b'], line: 'Our own colourful card game: match colours and numbers, and call “Last card!” before you go out.',
    about: 'Play Classic (2 to 5 players) or Team (2 to 5 teams, up to 10 players, where friends who are out coach their team). Play against computer players, pass one device around, play nearby, or make an online room: public or private with a code. A tutorial teaches you as you play.', facts: ['Classic and Team', 'Online rooms', 'Tutorial'] },
  { name: 'Solitaire', cat: 'cards', glyph: '♠', c: ['#2f6d4f', '#0f2a20'], line: 'The patience classic: build the four suits from Ace to King.' },
  { name: 'Spider', cat: 'cards', glyph: '♣', c: ['#33415f', '#0f1529'], line: 'Spider solitaire: build runs from King to Ace in one suit to clear them.' },
  { name: 'Pyramid', cat: 'cards', glyph: '♦', c: ['#b07a2a', '#3d2410'], line: 'Pyramid solitaire: pair cards that add up to 13 and clear the pyramid.' },
  { name: 'The Kingdom of Shadows', cat: 'fights', glyph: '⚔️', c: ['#55327a', '#130a24'], line: 'A fighting game set in a kingdom of shadows.' },
  { name: 'Tic Tac Toe', cat: 'puzzle', glyph: '✕', c: ['#c2557a', '#3d1426'], line: 'Three in a row: the quick classic.' },
  { name: 'Memorix', cat: 'puzzle', glyph: '🧠', c: ['#7b5cd6', '#25174f'], line: 'A memory matching game: one single, complete game.' },
  { name: 'Mind Vault', cat: 'puzzle', glyph: '🔐', url: 'games/mind-vault/index.html', img: { sm: 'games/mind-vault/logo-sm.webp', big: 'games/mind-vault/logo.webp' }, c: ['#21c7b6', '#3b2f9e'], line: 'Solve riddles, crack codes and open the vaults.',
    about: 'Enter a series of locked vaults, each holding a mystery: number patterns, logic, riddles and detective puzzles. Hints help when you\'re stuck.', facts: ['Riddles and logic', 'Hints', 'Three difficulties'] },
  { name: 'PetalPop', cat: 'puzzle', glyph: '🌸', url: 'games/petalpop/index.html', img: { sm: 'games/petalpop/logo-sm.webp', big: 'games/petalpop/logo.webp' }, c: ['#ffd1e3', '#c4a8ff'], line: 'Match glossy flowers on boards of five shapes.',
    about: 'An original flower-matching puzzle. Swap neighbouring flowers to make matches on square, hexagon, diamond, circle and cross boards, grow special flowers, collect water and soil, and free spaces from Twistvine across 30 levels.', facts: ['30 levels', 'Five board shapes', 'Special flowers'] },
  { name: 'Ping Pong', cat: 'arcade', glyph: '🏓', c: ['#e0703a', '#4a1d0c'], line: 'Table tennis: quick rallies and fast reflexes.' },
  { name: 'GRIDLOCK', cat: 'arcade', glyph: '🔵', url: 'games/gridlock/index.html', img: { sm: 'games/gridlock/logo-sm.webp', big: 'games/gridlock/logo.webp' }, c: ['#38bdf8', '#3730a3'], line: 'Roll a glossy ball through 3D mazes, or race up to 8 friends.',
    about: 'Find the glowing exit in mazes across 16 worlds, from meadows to a library. Collect coins, open treasure chests, find the hidden gem, and keep going in the endless levels.', facts: ['3D mazes', 'Endless levels', 'Multiplayer'] },
  { name: 'VYRO', cat: 'arcade', glyph: '🌊', url: 'games/vyro/index.html', img: { sm: 'games/vyro/logo-sm.webp', big: 'games/vyro/logo.webp' }, c: ['#ff8a5b', '#0e7490'], line: 'Roll through beach, mountain and sky worlds: surf waves, dodge avalanches, ride the wind.',
    about: 'Roll a glossy ball through three worlds: surf the waves on the Beach, dodge avalanches in the Mountains and ride the wind in the Sky. Light checkpoints, find gems and style your ball in the Ball Studio (the same ball as in GRIDLOCK).', facts: ['Three worlds', 'Endless mode', 'Levels that keep coming', 'Ball Studio'] },
  { name: 'Chess', cat: 'strategy', glyph: '♟', c: ['#4b5563', '#111827'], line: 'The game of kings.' },
  { name: 'Checkers', cat: 'strategy', glyph: '◉', c: ['#b4342f', '#3b0f0d'], line: 'Jump, crown and clear the board.' },
  { name: 'Battle Tower', cat: 'adventures', glyph: '🛡️', c: ['#4f7fc0', '#16264a'], line: 'A tower defense adventure: hold the tower, wave after wave.' },
  { name: 'The Library', cat: 'escape', glyph: '📚', c: ['#9a6a3d', '#2c1b10'], line: 'An escape room among the shelves.' },
  { name: 'Boat Simulation', cat: 'simulation', glyph: '⛵', url: 'games/boat-simulation/index.html', img: { sm: 'games/art/boat-simulation/logo-sm.webp', big: 'games/art/boat-simulation/logo.webp' }, c: ['#22c55e', '#0e5c74'], line: 'Take the wheel, sail the open water, fish and explore.',
    about: 'Sail a speedboat, sailboat, fishing boat or submarine around endless islands. Watch dolphins, whales and the island ferries, fish for the fish book, and sail with up to 6 friends.', facts: ['Open water', 'Fishing', 'Up to 6 players'] },
];
const catOf = g => CATS.find(c => c.id === g.cat);
const gameBy = n => GAMES.find(g => g.name === (RENAMED[n] || n));
const RENAMED = { 'Memory Match': 'Memorix', 'Tower Defense': 'Battle Tower', UNO: 'Last Card' };

/* ---------- preferences: theme, motion, notes (kept on the device, used by every page) ---------- */
const isLight = () => html.classList.contains('light');
const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
function setTheme(light) { html.classList.toggle('light', light); document.body.classList.toggle('light', light); store.set('nexellant-theme', light ? 'light' : 'dark');
  document.querySelector('meta[name=theme-color]').content = light ? '#f7f6f9' : '#071028'; paintThemeBtn(); if (route.name === 'settings') drawSettings() }
function paintThemeBtn() { const l = isLight(); $('themeBtn').setAttribute('aria-label', l ? 'Switch to the dark theme' : 'Switch to the light theme');
  $('themeIco').innerHTML = l ? '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>' : '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>' }
document.body.classList.toggle('light', isLight());          // the game pages read the same saved theme
addEventListener('storage', e => { if (e.key === 'nexellant-theme') { html.classList.toggle('light', e.newValue === 'light'); document.body.classList.toggle('light', e.newValue === 'light'); paintThemeBtn() }
  if (e.key === 'nexellant-coins') paintCoins(); if (e.key === 'nexellant-favorites') { favs = loadFavs(); paintFavs() } });

/* ---------- the intro: always the logo first, then the homepage (only skipped when you come back from a game) ---------- */
(function intro() {
  const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  const fromGame = nav.type === 'back_forward' || (document.referrer && new URL(document.referrer, location.href).origin === location.origin && /\/games\//.test(document.referrer) && nav.type !== 'reload');
  const el = $('intro'), word = $('introWord');
  word.innerHTML = [...'NEXELLANT'].map((ch, i) => `<span style="animation-delay:${.25 + i * .055}s">${ch}</span>`).join('');
  const done = () => { document.body.classList.add('ready'); };
  if (fromGame) { el.classList.add('skip'); done(); return }
  const t = calm() ? 700 : 1650;
  setTimeout(() => { el.classList.add('out'); done(); setTimeout(() => el.classList.add('skip'), 700) }, t);
})();

/* ---------- header ---------- */
addEventListener('scroll', () => $('top').classList.toggle('lined', scrollY > 8), { passive: true });
paintThemeBtn(); $('themeBtn').onclick = () => setTheme(!isLight());
const coins = () => Math.max(0, parseInt(store.get('nexellant-coins', '0'), 10) || 0);
function paintCoins() { $('coinN').textContent = coins().toLocaleString(); if ($('coinPop').classList.contains('open')) drawCoinPop() }
function drawCoinPop() { $('coinPop').innerHTML = `<h3 style="display:flex;align-items:center;gap:8px"><i class="coinbig" style="width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#f6b51e 55%,#c47d06);display:inline-block"></i>${coins().toLocaleString()} coins</h3>
  <p class="muted" style="margin:6px 0 10px;font-size:14px">One wallet for every Nexellant game. Earn coins in GRIDLOCK, VYRO and Mind Vault, and spend them in their shops.</p>
  <p class="muted" style="margin:0;font-size:13px">Coins are kept on this device.</p>` }
$('coinBtn').onclick = e => { e.stopPropagation(); const p = $('coinPop'), on = !p.classList.contains('open'); closeAll(); if (on) { drawCoinPop(); p.classList.add('open'); $('coinBtn').setAttribute('aria-expanded', 'true') } };
paintCoins(); addEventListener('focus', paintCoins);
$('favBtn').onclick = () => { closeAll(); go('favorites') };

/* ---------- favorites ---------- */
const loadFavs = () => { try { return [...new Set(JSON.parse(store.get('nexellant-favorites', '[]')).map(n => RENAMED[n] || n))].filter(gameBy) } catch (e) { return [] } };
let favs = loadFavs();
function toggleFav(n) { favs = favs.includes(n) ? favs.filter(x => x !== n) : [...favs, n]; store.set('nexellant-favorites', JSON.stringify(favs)); paintFavs() }
function paintFavs() { $('favN').textContent = favs.length; $('favN').classList.toggle('on', favs.length > 0);
  document.querySelectorAll('[data-fav]').forEach(b => { const on = favs.includes(b.dataset.fav); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${b.dataset.fav} ${on ? 'from' : 'to'} favorites`) });
  if (route.name === 'favorites') drawFavorites() }

/* ---------- game cards ---------- */
const HEART = '<svg class="i" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10.1A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/></svg>';
const art = (g, big) => `<div class="art" style="--c1:${g.c[0]};--c2:${g.c[1]}">${g.img ? `<span class="logo"><img src="${big ? g.img.big : g.img.sm}" alt="" loading="lazy"></span>` : `<span>${g.glyph}</span>`}</div>`;   // a game's own logo when it has one
function card(g) { const cat = catOf(g), on = favs.includes(g.name);
  return `<article class="game" data-open="${esc(g.name)}" tabindex="0" aria-label="${esc(g.name)}, ${esc(cat.name)}${g.url ? '' : ', in development'}">${art(g)}
    <button class="heart" data-fav="${esc(g.name)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(g.name)} ${on ? 'from' : 'to'} favorites">${HEART}</button>
    <div class="meta"><div style="min-width:0"><strong>${esc(g.name)}</strong><small>${esc(cat.name)}</small></div>
    ${g.url ? `<button class="go" data-play="${esc(g.name)}">Play</button>` : `<button class="go pv" data-open="${esc(g.name)}">Preview</button>`}</div></article>` }
function play(n) { const g = gameBy(n); if (g && g.url) { sessionStorage.setItem('nx-from-home', '1'); location.href = g.url } }

/* ---------- the homepage ---------- */
let cat = 'all';
function drawHome() {
  const lc = gameBy('Last Card');
  $('featured').innerHTML = `${art(lc)}<div class="txt"><span class="pill live">Playable now</span><h2>Last Card</h2><p class="muted" style="margin:0">${esc(lc.line)} ${esc(lc.about)}</p>
    <div class="acts" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px"><button class="btn p" data-play="Last Card">Play Last Card</button><button class="btn" data-open="Last Card">About the game</button>
    <button class="btn g" data-fav="Last Card" aria-pressed="${favs.includes('Last Card')}" style="padding:0 12px">${HEART}<span class="sr">Favorite</span></button></div></div>`;
  $('featured').querySelector('[data-fav]').classList.add('heartb');
  $('chips').innerHTML = [`<button class="chip" data-cat="all" aria-pressed="${cat === 'all'}">All</button>`, ...CATS.map(c => `<button class="chip" data-cat="${c.id}" aria-pressed="${cat === c.id}"><span aria-hidden="true">${c.glyph}</span>${esc(c.name)}</button>`)].join('');
  drawGrid(); drawJourney() }
/* ---------- Your journey: the Kind Streak plant, this week's Chain Quest and the Ball Passport (nx/across.js) ---------- */
function drawJourney() { import(NX.root + 'nx/across.js').then(m => { const v = m.view(), P = v.plant, Q = v.quest, have = v.stamps.filter(t => t.at).length;
  const plant = `<div class="card" id="jPlant"><h3>🌱 Kind Streak</h3><div class="plantbox">${m.plantSvg(P.stage, P.flowers, 104)}<div><b>${P.days ? `Day ${P.days}` : 'A seed'}</b>
    <p class="sub">${P.flowers ? `${P.flowers} flower${P.flowers > 1 ? 's' : ''} grown · ` : ''}${P.toBloom} more day${P.toBloom > 1 ? 's' : ''} of play to the next flower (+${m.BLOOM_COINS} 🪙).</p></div></div>
    <p class="sub">${P.today ? '✅ It grew today. Come back tomorrow!' : P.waiting ? '💤 Your plant is waiting for you. Missed days never hurt it: play any game to help it grow.' : 'Play any game today and your plant grows. Miss a day and it just waits for you.'}</p></div>`;
  const step = (t, i) => { const cur = t.state === 'now' && !Q.done;
    return `<li class="${t.state}"><i>${t.state === 'done' ? '✓' : i + 1}</i><span>${esc(t.text)}${cur && t.n > 1 ? `<small>${t.best ? `best so far ${Math.floor(Q.have)} of ${t.n}` : `${Math.floor(Q.have)} of ${t.n}`}</small><div class="qbar"><b style="width:${Math.min(100, Q.have / t.n * 100)}%"></b></div>` : ''}</span>${cur ? `<button class="btn p" data-play="${esc(t.name)}">Play</button>` : ''}</li>` };
  const quest = `<div class="card" id="jQuest"><h3>🔗 Chain Quest</h3><p class="sub">${Q.done ? '🎉 Done! You finished this week\'s chain.' : `This week, hop from game to game: one step, then the next. Each step +${m.STEP_COINS} 🪙, the whole chain +${m.CHAIN_COINS} more.`}</p>
    <ol class="qsteps">${Q.steps.map(step).join('')}</ol><p class="sub">A new quest in ${Q.days} day${Q.days > 1 ? 's' : ''} (every Monday).</p></div>`;
  const pass = `<div class="card" id="jPass"><h3>🛂 Ball Passport</h3><p class="sub">${have} of ${v.stamps.length} stamps. Wear them on your ball in GRIDLOCK or VYRO: Ball Studio → Decoration.</p>
    <div class="stampgrid">${v.stamps.map(t => `<div class="${t.at ? 'have' : ''}" title="${esc(t.at ? t.name : 'How to get it: ' + t.how)}">${m.stampSvg(t.id, 46, !!t.at)}<span>${esc(t.at ? t.name.replace(' stamp', '') : t.how)}</span></div>`).join('')}</div></div>`;
  $('journey').innerHTML = plant + quest + pass }, () => {}) }
addEventListener('storage', e => { if (e.key === 'nexellant-across' && route.name === 'home') drawJourney() });
addEventListener('pageshow', e => { if (e.persisted && route.name === 'home') drawJourney() });
function drawGrid() { const list = GAMES.filter(g => cat === 'all' || g.cat === cat), live = list.filter(g => g.url).length;
  $('grid').innerHTML = list.map(card).join('');
  $('gameCount').textContent = cat === 'all' ? `${GAMES.length} games in ${CATS.length} categories · ${GAMES.filter(g => g.url).length} playable now, the rest in development with a preview` : `${list.length} game${list.length > 1 ? 's' : ''} · ${live} playable now` }
function pickCat(c, scroll) { cat = c; document.querySelectorAll('#chips .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === c)); drawGrid();
  if (scroll) $('catalogue').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }) }
$('browseBtn').onclick = () => $('catalogue').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
$('cue').onclick = () => $('homeBody').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });

/* the slow waves behind the welcome: they only move while the welcome is on screen */
const waves = (() => { const cv = $('waves'), cx = cv.getContext('2d'); let w = 0, h = 0, raf = 0, seen = true, t0 = performance.now();
  function size() { const d = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cx.setTransform(d, 0, 0, d, 0, 0); draw(performance.now()) }
  function draw(now) { if (!w) return; const t = (now - t0) / 1000, L = isLight();
    const g = cx.createLinearGradient(0, 0, w, h), s = Math.sin(t * .05) * .5 + .5;
    if (L) { g.addColorStop(0, '#fffafa'); g.addColorStop(.55 + s * .1, '#fde9ec'); g.addColorStop(1, '#f7f6f9') }
    else { g.addColorStop(0, '#050c25'); g.addColorStop(.5 + s * .12, '#0b1d4d'); g.addColorStop(1, '#071028') }
    cx.fillStyle = g; cx.fillRect(0, 0, w, h);
    // two soft lights drifting
    for (const [x, y, r, a] of [[.78 + Math.sin(t * .07) * .05, .22 + Math.cos(t * .05) * .05, .55, L ? .16 : .28], [.15 + Math.cos(t * .06) * .05, .7, .45, L ? .1 : .18]]) {
      const rg = cx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * Math.max(w, h)); rg.addColorStop(0, L ? `rgba(224,65,79,${a})` : `rgba(140,184,255,${a})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = rg; cx.fillRect(0, 0, w, h) }
    // the waves: layered, slow, each a little faster than the one behind it
    const layers = 4; for (let i = 0; i < layers; i++) { const base = h * (.6 + i * .085), amp = h * (.035 - i * .004), k = (Math.PI * 2) / (w * (1.25 - i * .14)), sp = .16 + i * .07;
      cx.beginPath(); cx.moveTo(0, h);
      for (let x = 0; x <= w + 8; x += 8) cx.lineTo(x, base + Math.sin(x * k + t * sp + i * 1.7) * amp + Math.sin(x * k * 2.3 - t * sp * .7 + i) * amp * .35);
      cx.lineTo(w, h); cx.closePath();
      const wg = cx.createLinearGradient(0, base - amp, 0, h);
      if (L) { wg.addColorStop(0, `rgba(224,65,79,${.07 + i * .035})`); wg.addColorStop(1, `rgba(255,255,255,${.25 + i * .12})`) }
      else { wg.addColorStop(0, `rgba(170,205,255,${.06 + i * .03})`); wg.addColorStop(1, `rgba(5,12,37,${.3 + i * .15})`) }
      cx.fillStyle = wg; cx.fill();
      cx.strokeStyle = L ? `rgba(224,65,79,${.12 + i * .03})` : `rgba(220,235,255,${.1 + i * .05})`; cx.lineWidth = 1; cx.stroke() } }
  function loop(now) { draw(now); raf = seen && !calm() && !document.hidden && route.name === 'home' ? requestAnimationFrame(loop) : 0 }
  const kick = () => { if (!raf && seen && !calm() && !document.hidden && route.name === 'home') raf = requestAnimationFrame(loop); else if (!raf) draw(performance.now()) };
  new IntersectionObserver(es => { seen = es[0].intersectionRatio > .15; kick() }, { threshold: [0, .15, .5] }).observe($('hero'));
  addEventListener('resize', size); document.addEventListener('visibilitychange', kick); new ResizeObserver(size).observe(cv);
  return { kick, draw: () => draw(performance.now()) } })();

/* ---------- a game's own page (playable, or a preview while it's being made) ---------- */
function drawGame(n) { const g = gameBy(n); if (!g) return go(''); const c = catOf(g), on = favs.includes(g.name);
  document.title = `${g.name} — Nexellant`;
  const others = GAMES.filter(x => x.cat === g.cat && x !== g);
  $('gameView').innerHTML = `<button class="btn s g back" data-back>← Back</button>
    <div class="top2"><div>${art(g, 1)}</div><div>
      <span class="pill ${g.url ? 'live' : ''}">${g.url ? 'Playable now' : 'In development · preview'}</span>
      <h1 style="margin-top:12px">${esc(g.name)}</h1><div class="muted" style="font-weight:700">${c.glyph} ${esc(c.name)}</div>
      <p style="font-size:17px;margin:14px 0 4px">${esc(g.line)}</p>${g.about ? `<p class="muted" style="margin:0">${esc(g.about)}</p>` : ''}
      ${g.facts ? `<div class="facts">${g.facts.map(f => `<span class="pill">${esc(f)}</span>`).join('')}</div>` : '<div style="height:16px"></div>'}
      <div style="display:flex;gap:10px;flex-wrap:wrap">${g.url ? `<button class="btn p" data-play="${esc(g.name)}">Play ${esc(g.name)}</button>` : ''}
        <button class="btn" data-fav="${esc(g.name)}" aria-pressed="${on}">${HEART}<span data-favtxt>${on ? 'In favorites' : 'Add to favorites'}</span></button></div>
    </div></div>
    ${g.url ? '' : `<div class="card preview"><h3>Being made for Nexellant</h3><p class="muted" style="margin:0">${esc(g.name)} has its place in ${esc(c.name)} and is being designed and built. Add it to your favorites and it'll be one tap away from the top-right the moment it's playable. Until then, here's what else ${esc(c.name)} has${others.some(o => o.url) ? ' to play now' : ''}.</p></div>`}
    <div id="gameComments" style="margin-top:22px"></div>
    ${others.length ? `<div class="head"><h2>More in ${esc(c.name)}</h2></div><div class="grid">${others.map(card).join('')}</div>` : ''}`;
  NX.social().then(() => import(NX.root + 'nx/gamecomments.js')).then(m => { if (route.name === 'game' && route.arg === n) m.render($('gameComments'), g.name) }, () => {}) }

/* ---------- Favorites ---------- */
function drawFavorites() { const list = favs.map(gameBy).filter(Boolean); $('favGrid').innerHTML = list.map(card).join(''); $('favEmpty').style.display = list.length ? 'none' : '' }

/* ---------- clicks everywhere ---------- */
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fav]'); if (f) { e.stopPropagation(); toggleFav(f.dataset.fav); const t = f.querySelector('[data-favtxt]'); if (t) t.textContent = favs.includes(f.dataset.fav) ? 'In favorites' : 'Add to favorites'; return }
  const p = e.target.closest('[data-play]'); if (p) { e.stopPropagation(); return play(p.dataset.play) }
  const c = e.target.closest('[data-cat]'); if (c) return pickCat(c.dataset.cat);
  const o = e.target.closest('[data-open]'); if (o) return go('game/' + encodeURIComponent(o.dataset.open));
  const b = e.target.closest('[data-back]'); if (b) return history.length > 1 ? history.back() : go('');
  const g = e.target.closest('[data-go]'); if (g && !g.closest('#nav')) return go(g.dataset.go);
  if (!e.target.closest('#search,#searchBtn,#coinPop,#coinBtn')) closeAll(true) });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.game[data-open]')) { e.preventDefault(); go('game/' + encodeURIComponent(e.target.dataset.open)) }
  if (e.key === 'Escape') { if ($('side').classList.contains('open')) closeSide(); closeAll() } });

/* ---------- the sidebar ---------- */
function openSide() { closeAll(); $('side').classList.add('open'); $('scrim').classList.add('on'); $('side').setAttribute('aria-hidden', 'false'); $('menuBtn').setAttribute('aria-expanded', 'true'); setTimeout(() => $('nav').querySelector('button').focus(), 50) }
function closeSide() { $('side').classList.remove('open'); $('scrim').classList.remove('on'); $('side').setAttribute('aria-hidden', 'true'); $('menuBtn').setAttribute('aria-expanded', 'false') }
$('menuBtn').onclick = () => $('side').classList.contains('open') ? closeSide() : openSide(); $('sideX').onclick = closeSide; $('scrim').onclick = closeSide;
$('nav').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; closeSide(); go(b.dataset.go) });

/* ---------- search: a chat bubble that grows out of the search icon ---------- */
const PAGES = [
  { t: 'Home', go: '', k: 'home start welcome main' }, { t: 'Favorites', go: 'favorites', k: 'favorites saved heart liked' },
  { t: 'My Rooms', go: 'rooms', k: 'rooms my room list group' },
  { t: 'Meeting Rooms', go: 'meet', k: 'meeting rooms public private join create code chairman boss play check chat meet' },
  { t: 'Friends', go: 'friends', k: 'friends follow following followers online friend code' }, { t: 'Invite Friends', go: 'invite', k: 'invite share friends link code' },
  { t: 'Settings', go: 'settings', k: 'settings theme dark light motion animation notifications privacy install offline preferences' },
  { t: 'Update', go: 'update', k: 'update check for updates version new what\'s new' },
  { t: 'Profile', go: 'profile', k: 'profile account sign in sign up email name avatar sign out' }, { t: 'Help', go: 'help', k: 'help how to use assistant questions support' } ];
let sHits = [], sOn = -1;
function placeSearch() { const b = $('searchBtn').getBoundingClientRect(), bw = Math.min(400, innerWidth - 20), left = Math.max(10, Math.min(innerWidth - bw - 10, b.left + b.width / 2 - bw + 40));
  const s = $('search'); s.style.left = left + 'px'; s.style.top = (b.bottom + 12) + 'px'; s.style.setProperty('--tx', (b.left + b.width / 2 - left) + 'px') }
function openSearch() { closeAll(); placeSearch(); $('search').classList.add('open'); $('searchBtn').setAttribute('aria-expanded', 'true'); $('q').value = ''; doSearch(''); setTimeout(() => $('q').focus(), 60) }
function closeSearch() { $('search').classList.remove('open'); $('searchBtn').setAttribute('aria-expanded', 'false') }
$('searchBtn').onclick = e => { e.stopPropagation(); $('search').classList.contains('open') ? closeSearch() : openSearch() };
addEventListener('resize', () => { if ($('search').classList.contains('open')) placeSearch() });
function closeAll(keepFocus) { closeSearch(); $('coinPop').classList.remove('open'); $('coinBtn').setAttribute('aria-expanded', 'false') }
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function doSearch(q) { const n = norm(q).trim(), words = n.split(/\s+/).filter(Boolean), score = hay => { hay = norm(hay); let s = 0; for (const w of words) { if (hay.includes(w)) s += hay.startsWith(w) || hay.includes(' ' + w) ? 3 : 1; else return 0 } return s };
  let out = [];
  if (!n) { out = [{ k: 'Popular' }, ...['Last Card', 'GRIDLOCK', 'VYRO', 'PetalPop'].map(gameBy).map(g => ({ g })), { k: 'Pages' }, ...PAGES.slice(1, 5).map(p => ({ p }))] }
  else {
    const gs = GAMES.map(g => ({ g, s: score(g.name) * 3 + score(`${g.name} ${catOf(g).name} ${g.line}`) })).filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 6);
    const cs = CATS.map(c => ({ c, s: score(c.name) })).filter(x => x.s);
    const ps = PAGES.map(p => ({ p, s: score(p.t) * 3 + score(p.t + ' ' + p.k) })).filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 4);
    const hs = HELP.map(h => ({ h, s: score(h.t) * 2 + score(h.t + ' ' + h.k) })).filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 3);
    if (gs.length) out.push({ k: 'Games' }, ...gs); if (cs.length) out.push({ k: 'Categories' }, ...cs); if (ps.length) out.push({ k: 'Pages' }, ...ps); if (hs.length) out.push({ k: 'Help' }, ...hs) }
  sHits = out.filter(x => !x.k); sOn = -1;
  $('sres').innerHTML = out.length ? out.map(x => x.k ? `<div class="k">${x.k.toUpperCase()}</div>` : x.g ? `<button role="option" data-i="${sHits.indexOf(x)}"><span style="font-size:22px;width:30px;text-align:center">${x.g.glyph}</span><span><b>${esc(x.g.name)}</b><small>${esc(catOf(x.g).name)} · ${x.g.url ? 'Play now' : 'Preview'}</small></span></button>`
    : x.c ? `<button role="option" data-i="${sHits.indexOf(x)}"><span style="font-size:22px;width:30px;text-align:center">${x.c.glyph}</span><span><b>${esc(x.c.name)}</b><small>${GAMES.filter(g => g.cat === x.c.id).length} games</small></span></button>`
    : x.p ? `<button role="option" data-i="${sHits.indexOf(x)}"><span style="width:30px;text-align:center;color:var(--muted)">→</span><span><b>${esc(x.p.t)}</b><small>Page</small></span></button>`
    : `<button role="option" data-i="${sHits.indexOf(x)}"><span style="width:30px;text-align:center;color:var(--muted)">?</span><span><b>${esc(x.h.t)}</b><small>Help</small></span></button>`).join('')
    : `<div class="none">Nothing found for “${esc(q)}”. Try a game name, like GRIDLOCK, or a word like “rooms” or “theme”.</div>` }
function pickHit(x) { closeSearch(); if (x.g) go('game/' + encodeURIComponent(x.g.name)); else if (x.c) { go(''); setTimeout(() => pickCat(x.c.id, true), 60) } else if (x.p) go(x.p.go); else go('help/' + x.h.id) }
$('q').addEventListener('input', e => doSearch(e.target.value));
$('q').addEventListener('keydown', e => { const bs = [...$('sres').querySelectorAll('button')];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sOn = (sOn + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs.forEach((b, i) => b.classList.toggle('on', i === sOn)); bs[sOn] && bs[sOn].scrollIntoView({ block: 'nearest' }) }
  if (e.key === 'Enter' && sHits.length) pickHit(sHits[Math.max(0, sOn)]); if (e.key === 'Escape') { closeSearch(); $('searchBtn').focus() } });
$('sres').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) pickHit(sHits[+b.dataset.i]) });

/* ---------- Settings ---------- */
const NOTE_PREF = () => store.get('nexellant-notes', 'on');
function drawSettings() { const v = $('settingsView'), inst = NX.installed && NX.installed();
  v.innerHTML = `<h1>Settings</h1><p class="lead">Your preferences are saved on this device and used on every page and game of Nexellant.</p>
  <div class="cols">
    <div class="card"><h3>Appearance</h3><div class="list">
      <div class="row"><div class="t"><b>Theme</b><small>Dark blue with soft glow, or light with red accents.</small></div><div class="seg" role="group" aria-label="Theme"><button data-set="theme:dark" aria-pressed="${!isLight()}">Dark</button><button data-set="theme:light" aria-pressed="${isLight()}">Light</button></div></div>
      <div class="row"><div class="t"><b>Motion</b><small>Calm turns off the moving waves and slows nothing down.</small></div><div class="seg" role="group" aria-label="Motion"><button data-set="motion:full" aria-pressed="${!html.classList.contains('calm')}">Full</button><button data-set="motion:reduced" aria-pressed="${html.classList.contains('calm')}">Calm</button></div></div>
    </div></div>
    <div class="card"><h3>Notifications</h3><div class="list">
      <div class="row"><div class="t"><b>Little notes</b><small>Short notes at the bottom, like "Friend code copied" or "Back online". Questions that need an answer, like invites, always show.</small></div><div class="seg" role="group" aria-label="Little notes"><button data-set="notes:on" aria-pressed="${NOTE_PREF() === 'on'}">On</button><button data-set="notes:off" aria-pressed="${NOTE_PREF() === 'off'}">Off</button></div></div>
    </div></div>
    <div class="card"><h3>Privacy and invites</h3><div class="list" id="socialSettings"><div class="row"><div class="t"><small>Loading…</small></div></div></div></div>
    <div class="card"><h3>App and offline</h3><div class="list">
      <div class="row"><div class="t"><b>${inst ? 'Installed on this device' : 'Install Nexellant'}</b><small>${inst ? 'You\'re using the installed app. Every game works with no internet.' : 'Add Nexellant to your home screen. It opens like an app and every game works with no internet.'}</small></div>${inst ? '' : '<button class="btn s p" data-act="install">Install</button>'}</div>
      <div class="row"><div class="t"><b>Updates</b><small>New versions download by themselves while you're online.</small></div><button class="btn s" data-go="update">Check for updates</button></div>
    </div></div>
    <div class="card"><h3>Your data on this device</h3><div class="list">
      <div class="row"><div class="t"><b>Favorites</b><small>${favs.length} saved game${favs.length === 1 ? '' : 's'}.</small></div><button class="btn s" data-act="clearfav" ${favs.length ? '' : 'disabled'}>Clear</button></div>
      <div class="row"><div class="t"><b>Reset preferences</b><small>Theme, motion and notes go back to how they started. Games, coins and your profile are kept.</small></div><button class="btn s" data-act="resetprefs">Reset</button></div>
    </div></div>
  </div>`;
  NX.social().then(m => m.view($('socialSettings'), 'settings')) }
$('settingsView').addEventListener('click', e => { const b = e.target.closest('[data-set],[data-act]'); if (!b) return;
  if (b.dataset.set) { const [k, val] = b.dataset.set.split(':');
    if (k === 'theme') return setTheme(val === 'light');
    if (k === 'motion') { html.classList.toggle('calm', val === 'reduced'); store.set('nexellant-motion', val); waves.kick(); return drawSettings() }
    if (k === 'notes') { store.set('nexellant-notes', val); return drawSettings() } }
  const a = b.dataset.act;
  if (a === 'install') return install();
  if (a === 'clearfav' && confirm('Remove all your favorites?')) { favs = []; store.set('nexellant-favorites', '[]'); paintFavs(); drawSettings() }
  if (a === 'resetprefs' && confirm('Reset theme, motion and notes?')) { ['nexellant-motion', 'nexellant-notes'].forEach(k => { try { localStorage.removeItem(k) } catch (e) {} }); html.classList.remove('calm'); setTheme(false); drawSettings() } });

/* ---------- install (add to home screen) ---------- */
function install() { if (NX.installEvt) { const ev = NX.installEvt; ev.prompt(); ev.userChoice.then(c => { if (c.outcome === 'accepted') NX.note('📲 Nexellant is being installed.'); NX.installEvt = null; if (route.name === 'settings') drawSettings() }); return }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  showSheet('Install Nexellant', ios ? '<ol style="margin:0;padding-left:20px;line-height:1.9"><li>Tap the <b>Share</b> button (the square with an arrow) at the bottom of Safari.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>. Nexellant appears on your home screen and works offline.</li></ol>'
    : '<ol style="margin:0;padding-left:20px;line-height:1.9"><li>Open your browser\'s menu (⋮ or ⋯).</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Confirm. Nexellant opens like an app and works offline.</li></ol><p class="muted" style="margin:10px 0 0;font-size:13px">If you don\'t see the option, your browser may not support installing; Nexellant still works offline in the browser after your first visit.</p>') }
function showSheet(title, body) { const d = document.createElement('div'); d.className = 'sheetov';
  d.style.cssText = 'position:fixed;inset:0;z-index:150;background:#00030c80;display:grid;place-items:center;padding:16px';
  d.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="${esc(title)}" style="max-width:420px;width:100%;background:var(--panel-s)"><h2 style="margin-bottom:12px">${esc(title)}</h2>${body}<div style="margin-top:16px;text-align:right"><button class="btn p" data-x>OK</button></div></div>`;
  d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) d.remove() }; document.body.appendChild(d); d.querySelector('[data-x]').focus() }
NX.installSheet = install;

/* ---------- Update and Check for Updates ---------- */
const NEWS = [
  ['December 2026 · Boat Simulation ideas', ['🍾 Bottle Post: put a friendly message in a bottle and throw it. It floats to another player\'s sea, they can write back, and you find their bottles too.', '🌊 Real tides that follow your clock: at low tide islands show sandbars, rock pools and sea caves with 12 new fish.', '🗼 Lighthouse Night: keep the light and guide lost boats home with the beam before the fog rolls in.', '🕒 Time of day: Day, Night, or My time, where the sky follows your clock.']],
  ['December 2026 · Last Card table twists', ['🌦️ Weather: each round a weather card changes one rule. Heatwave makes 7s swap hands, Fog hides the top card, and Wind turns the table round every 3 turns.', '↻ Echo cards copy the last action card someone else played: a Skip, a Reverse, a Draw Two, even a Wild Draw Four.', '🂠 The Blind card: one card face down that even you can\'t see. Play it last: if it fits you score double.', 'Turn them on under Table twists before a game, or in your room\'s settings.']],
  ['December 2026 · PetalPop and Mind Vault ideas', ['🌸 PetalPop Four Seasons: after level 30 the board changes season every 10 moves. Spring buds open into Breeze Blooms, summer sun dries water drops, autumn leaves cover flowers and winter freezes a row. Settings can add seasons to levels 1 to 30 too.', '🔑🔑 Mind Vault Two-Key Vaults: play with a friend online (room code and chat) or nearby. Each of you sees only half of every clue, and a lock opens only when both of you turn your key. Two new vaults: The Twin Gates and The Mirror Tower.']],
  ['December 2026 · VYRO ideas', ['🪞 Twin runs: a mirror ball copies you the other way round, and what it collects counts double.', '🎀 Ribbon bridges: hit a ramp at top speed and your trail becomes a bridge over the gap.', '⛵ Sail in Sky World: hold Space or ⛵ and the updraft carries you over long cloud gaps.', '🌍 World Swap: Endless changes world about every 1,000 m, without stopping.', '🕒 Match my time of day, in Settings.']],
  ['December 2026 · GRIDLOCK ideas', ['🌀 Upside-down tiles: roll onto a purple swirl and you roll on the ceiling through a second maze (Medium 3, Medium 5 and some Endless levels).', '🎧 Listen mode (in the pause menu): with headphones, follow the hum of the gate. You can even play with the screen dark.', '💡 Glowing arrows: get stuck in the same spot twice and the maze leaves you an arrow pointing the way.', '🕒 Match my time of day (an option in the pause menu): sunrise, sunset, and stars at night.']],
  ['December 2026 · GRIDLOCK', ['The exit is now a glowing golden gate. Roll up to it and its doors swing open; a locked gate stays shut until you find its key.', 'When you finish a level, the results box rises from the bottom of the screen to the middle.', 'On a phone, the joystick appears wherever you put your thumb (Pause → Touch style → Buttons brings back the old buttons).', 'Glass mazes: in the old mirror levels every wall is now clear glass, and only a few levels have a few short mirrors.']],
  ['December 2026 · Boat Simulation', ['Fishing: stop your boat and cast. Each part of the sea has its own fish, and every catch goes in your fish book and pays coins.', 'A harbour shop with a kayak, a jet ski, a ferry and better fishing rods.', 'Ferries sail between the islands, with kayaks, jet skis and fishing boats around them, and whales in the deep ocean.', 'Touch controls for phones and tablets, and sailing together with up to 6 players: public rooms, private codes, chat and nearby. Your name is on the side of your boat.', 'War is still there: pick the War weather for the warship, the fleets, the bombers, the cannon and the machine gun (on phones too).']],
  ['December 2026 · One ball for two games', ['GRIDLOCK and VYRO now share one ball. Change it in either game’s Ball Studio and it changes in both, and everything you bought in one is yours in the other. Both shops now sell everything: VYRO’s gem colours and patterns are in GRIDLOCK too, and GRIDLOCK’s Belt, Stripes and Number 8 are in VYRO.']],
  ['December 2026 · Playing together', ['VYRO: 👥 Play together. Level race, Endless race or Together, online, nearby with no internet, or split screen for two. The others roll as see-through balls with their names.', 'GRIDLOCK: a room’s host can pick any Endless level (1 to 999) in multiplayer.']],
  ['December 2026 · Last Card', ['UNO is now Last Card, our own card game with our own logo and cards: Classic and Team modes, online rooms (public or private), room against room, chat, a timer, coaches, How to Play and a Tutorial.']],
  ['December 2026', ['A new Nexellant: the logo intro, a full-screen welcome, the menu on the left, search and favorites at the top, and a page for every game.', 'Settings, Update and Help with an assistant.', 'My Rooms for you and your friends: up to 10 members, a walkie-talkie, and calls that share game screens (never cameras).', 'Calmer ads: one at a time, never over a game, and free hints in Mind Vault instead of bonus coins.', 'GRIDLOCK: all six coin designs, the approved gems and chest, endless levels.']],
  ['Earlier', ['GRIDLOCK, VYRO, Mind Vault and Boat Simulation joined the card game (now Last Card).', 'Profiles, friends, invites and calls in game rooms.', 'Nexellant works offline and installs like an app.']] ];
let upState = 'idle', upMsg = '';
async function myVersion() { try { const k = (await caches.keys()).filter(x => x.startsWith('nexellant-')); return k.length ? k[k.length - 1].replace('nexellant-', '') : '' } catch (e) { return '' } }
async function drawUpdate() { const v = await myVersion();
  $('updateView').innerHTML = `<h1>Update</h1><p class="lead">Nexellant keeps itself up to date: while you're online, new versions download by themselves and are used straight away.</p>
  <div class="card"><div class="row" style="border:0"><div class="t"><b>${upState === 'new' ? 'A new version is ready' : upState === 'ok' ? 'You\'re up to date' : 'This version'}</b><small>${v ? 'Version ' + esc(v) : 'The offline copy starts after your first visit.'}${upMsg ? ' · ' + esc(upMsg) : ''}</small></div>
    ${upState === 'new' ? '<button class="btn p" data-up="reload">Use it now</button>' : `<button class="btn p" data-up="check" ${upState === 'checking' ? 'disabled' : ''}>${upState === 'checking' ? 'Checking…' : 'Check for updates'}</button>`}</div></div>
  <div class="head"><h2>What's new</h2></div>
  ${NEWS.map(([when, items]) => `<div class="card" style="margin-bottom:14px"><h3>${esc(when)}</h3><ul style="margin:6px 0 0;padding-left:20px;color:var(--muted);line-height:1.8">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}` }
$('updateView').addEventListener('click', async e => { const b = e.target.closest('[data-up]'); if (!b) return;
  if (b.dataset.up === 'reload') return location.reload();
  if (!navigator.onLine) { upMsg = 'You\'re offline. Connect to the internet and check again.'; return drawUpdate() }
  upState = 'checking'; upMsg = ''; drawUpdate();
  try { const now = await myVersion(), txt = await (await fetch('sw.js', { cache: 'no-store' })).text(), m = txt.match(/nexellant-([0-9a-f]{6,})/), latest = m ? m[1] : '';
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) await reg.update().catch(() => {});
    if (latest && now && latest !== now) { upState = 'new'; upMsg = 'Downloaded. It starts the next time you open Nexellant, or now.' } else { upState = 'ok'; upMsg = 'checked just now' } }
  catch (err) { upState = 'idle'; upMsg = 'Couldn\'t check right now. Try again in a moment.' }
  drawUpdate(); paintUpDot() });
function paintUpDot() { $('upDot').classList.toggle('on', upState === 'new') }
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('controllerchange', () => { if (upState === 'checking' || upState === 'ok') { upState = 'new'; upMsg = 'Downloaded.'; paintUpDot(); if (route.name === 'update') drawUpdate() } });

/* ---------- Help, with the Help Assistant ---------- */
// Every answer here is about Nexellant itself. The assistant reads the question, looks at what it can already see
// (are you online, signed in, installed, in a room…) and answers with the right steps and a button to get there.
const HELP = [
  { id: 'start', t: 'Getting started', k: 'start begin new play game how first open choose',
    a: () => `Pick any game on the homepage and tap <b>Play</b>. Games marked <b>Preview</b> are still being made: open them to see what's coming. You don't need an account for anything you play.`, go: [['Browse games', '']] },
  { id: 'account', t: 'Do I need an account?', k: 'account sign up register guest need required login without free',
    a: () => `No. Every game is free to play as a guest. A profile is optional: it gives you a friend code, lets you follow friends, join rooms and receive invites. ${NX.hasProfile() ? 'You already have one.' : 'You\'re playing as a guest right now, so nobody can find you by name.'}`, go: [['Profile', 'profile']] },
  { id: 'profile', t: 'Profile and signing in', k: 'profile sign up signup sign in signin log in email password forgot name change friend code move device sign out account',
    a: () => NX.hasProfile() ? `You have a profile. Open <b>Profile</b> to change your name or password, copy your friend code or sign out.` : `Open <b>Profile</b> and tap <b>Sign up</b>: type your name, any email (it doesn't have to be real, Nexellant never emails you) and a password you make up. Then you can <b>Sign in</b> with them on any device. Remember your password: Nexellant can't send it to you. You get a friend code like NX-7Q4K-M2.`, go: [['Open Profile', 'profile']] },
  { id: 'follow', t: 'Following friends', k: 'follow friend add unfollow following followers stats online status',
    a: () => NX.hasProfile() ? `Go to <b>Friends</b>, type your friend's code (like NX-7Q4K-M2) and tap <b>Follow</b>. You'll see when they're online, what they're playing, and their stats: how many people they follow and how many follow them.` : `First create a profile (it's free and takes a few seconds). Then in <b>Friends</b>, type your friend's code and tap <b>Follow</b>.`, go: [['Friends', 'friends']] },
  { id: 'invite', t: 'Inviting friends', k: 'invite share link code friend join room permission accept decline',
    a: () => `<b>Invite Friends</b> lets you share your friend code or a link to Nexellant. To invite a friend into a room, open the room and tap <b>Invite</b> next to a friend who is online. Invites always ask first: your friend chooses Accept or Decline. If a friend only takes invites from people they follow, or has invites turned off, the Invite button tells you so and nothing is sent.`, go: [['Invite Friends', 'invite']] },
  { id: 'invited', t: 'Who can invite me', k: 'stop invites block invites who can invite me spam turn off',
    a: () => `In <b>Settings → Privacy and invites</b>, choose who can invite you: anyone with your friend code, only people you follow, or nobody.`, go: [['Settings', 'settings']] },
  { id: 'rooms', t: 'Meeting Rooms and My Rooms', k: 'room rooms meeting meet party create join code boss chairman members icon name rename leave public private chat',
    a: () => `A <b>Meeting Room</b> is a group's place on Nexellant: up to 10 members (offline ones count), and you can be in up to 4 rooms. In <b>Meeting Rooms</b> you create one (public or private), join a public one, or join a private one with its code. <b>My Rooms</b> lists the rooms you're in. Each room has a chat, with the room code at the top. The <b>Chairman</b> 👑 renames the room, chooses public or private and starts calls; anyone can change the room's icon, and the room is told. If the Chairman leaves, the longest-standing member takes over, and a room is deleted when its last member leaves.`, go: [['Meeting Rooms', 'meet'], ['My Rooms', 'rooms']] },
  { id: 'playcheck', t: 'Play Check: choosing the Chairman', k: 'play check chairman boss leader choose vote rock paper scissors dice tap tie',
    a: () => `Type <b>Play Check</b> in a room's chat, or tap 🎲 <b>Play Check</b>. Nexellant picks a quick game at random (Rock Paper Scissors, Dice Duel or Quick Tap) and every member who is online plays, even from inside a game. A tie replays the same game between the tied players. The winner becomes the Chairman.`, go: [['Meeting Rooms', 'meet']] },
  { id: 'walkie', t: 'Calls while you play', k: 'walkie talkie voice talk push hold call video screen share microphone mic camera hear voice ai elevenlabs decline accept',
    a: () => `Calls happen while you play. Open a game from your room; the <b>Chairman</b> starts a voice or video call from the room button in the game, and everyone gets Accept or Decline (declining doesn't affect the chat or your game). Talking is <b>push-to-talk</b>: hold the button, speak, let go; one person at a time, and the speaker's avatar glows. You speak in the AI voice you choose in <b>Profile</b>. Video calls show the other players' <b>game screens</b> in small screens at the side, never cameras, while you keep playing your own game.`, go: [['Profile', 'profile'], ['Meeting Rooms', 'meet']] },
  { id: 'voice', t: 'Choosing your call voice', k: 'voice voices choose choosing pick select change ai elevenlabs robotic robot speak speaking talk talking hear sing singer singing vocals',
    a: () => (NX.hasProfile() ? `Open <b>Profile</b> and scroll to <b>My call voice</b>. Pick a voice from the list, tap <b>▶ Hear it</b> to try it, then <b>Save</b>.`
        : `Voices are for calls with friends, so they belong to a profile. You're a guest right now: open <b>Profile</b> and <b>Sign up</b> with your name, any email and a password you make up (free, a few seconds). <b>My call voice</b> then appears on the same page: pick a voice and tap <b>Save</b>.`)
      + ' ' + voiceStatus(), go: [['Open Profile', 'profile']],
    fix: () => `Let's try these, one at a time:<ol>${NX.hasProfile() ? '' : '<li>Make sure you signed up: the voice list only shows on your Profile page once you have one.</li>'}<li>Reload the page, then open <b>Profile</b> again and wait a moment for <b>Loading the voices…</b> to finish.</li><li>If the list says the voices couldn't load, check that you're online.</li><li>Choose a voice, then tap <b>Save</b> (not only ▶ Hear it). The name of your voice shows in bold above the list.</li><li>If the voice still sounds like a robot or like your own voice, the natural AI voices aren't switched on yet on Nexellant. ${voiceStatus(true)}</li></ol>`, more: ['How do calls work?', 'Make a profile'] },
  { id: 'favorites', t: 'Favorites', k: 'favorite favourites heart save saved like quick access',
    a: () => `Tap the ♡ on any game to save it. Your favorites are always at the top-right of every page (the heart). You have ${favs.length} right now.`, go: [['Favorites', 'favorites']] },
  { id: 'search', t: 'Searching', k: 'search find look for where',
    a: () => `Tap the magnifying glass at the top-right and type: a game, a category, or a word like "rooms" or "theme". Tap it again to close.` },
  { id: 'theme', t: 'Dark and light theme', k: 'theme dark light mode colours colors night bright appearance',
    a: () => `Tap the ${isLight() ? 'moon' : 'sun'} at the top-right, or choose in <b>Settings → Appearance</b>. Your choice is saved and every page and game follows it.`, go: [['Settings', 'settings']] },
  { id: 'motion', t: 'Calmer animations', k: 'animation motion waves moving dizzy reduce calm battery',
    a: () => `In <b>Settings → Appearance</b>, choose <b>Calm</b> under Motion. The waves stop and transitions become instant.`, go: [['Settings', 'settings']] },
  { id: 'coins', t: 'Coins', k: 'coins money wallet earn spend shop buy',
    a: () => `You have <b>${coins().toLocaleString()}</b> coins. One wallet works in every game: earn them in GRIDLOCK, VYRO and Mind Vault, and spend them in their shops. They're kept on this device.` },
  { id: 'install', t: 'Install and offline', k: 'install app home screen offline internet no wifi download phone add',
    a: () => (NX.installed && NX.installed()) ? `You're already using the installed app, and every game works offline.` : `Nexellant can be installed like an app: in <b>Settings → App and offline</b> tap <b>Install</b>. After your first visit, every game also works with no internet. Playing with friends needs the internet.`, act: [['Install', 'install']] },
  { id: 'update', t: 'Updates', k: 'update version new old check refresh latest',
    a: () => `Updates download by themselves while you're online. To check yourself, open <b>Update</b> and tap <b>Check for updates</b>.`, go: [['Update', 'update']] },
  { id: 'notes', t: 'Notifications', k: 'notifications notes popups messages annoying turn off',
    a: () => `Nexellant only shows a few short notes. You can turn them off in <b>Settings → Notifications</b>. Invites are questions, so they always ask; choose who can invite you in Settings too.`, go: [['Settings', 'settings']] },
  { id: 'ads', t: 'About the ads', k: 'ads ad advert advertisement hint reward skip',
    a: () => `Nexellant only shows its own short ads, about its own games, never other companies. They're always labelled "Ad · Nexellant", never cover a game you're playing, and close by themselves. In Mind Vault you can choose to see one for a free hint, 3 times a day.` },
  { id: 'start3d', t: 'A game doesn\'t start', k: 'black screen start starting load loading stuck error blank 3d crash freeze frozen slow lag',
    fix: () => `If it still doesn't start:<ol><li>Close the game and open it again from its page.</li><li>Open <b>Update</b> and tap <b>Check for updates</b>, then reload.</li><li>Close other tabs and apps, especially on older phones.</li><li>For GRIDLOCK, VYRO and Boat Simulation, try another browser (Chrome, Edge, Safari or Firefox): they need 3D graphics, which some browsers turn off.</li></ol>`,
    a: () => `${navigator.onLine ? '' : 'You\'re offline right now, which is fine for games you\'ve opened before. '}GRIDLOCK, VYRO and Boat Simulation need 3D graphics: if your browser has it turned off, they show a message on their start screen. Try reloading the page; if it still doesn't start, open <b>Update</b> and check for updates.`, go: [['Update', 'update']] },
  { id: 'sound', t: 'No sound', k: 'sound sounds audio mute muted music silent volume quiet loud',
    fix: () => `Still no sound? Try this:<ol><li>Tap inside the game once (browsers wait for a tap before playing sound).</li><li>Turn your device's volume up and switch off silent mode.</li><li>Open the game's menu or pause menu and check its <b>Music</b> and <b>Sound</b> switches.</li><li>Reload the page.</li></ol>`,
    a: () => `Browsers only allow sound after you tap or press a key, so tap the game once. Check your device's volume, and the game's own sound switch in its menu.` },
  { id: 'progress', t: 'Saved progress', k: 'progress save saved lost levels data delete clear browser reset',
    a: () => `Your games, levels and coins are saved on this device. Clearing your browser's data for this site removes them. Your profile can be moved to another device from <b>Profile</b>.`, go: [['Profile', 'profile']] },
  { id: 'privacy', t: 'Privacy for guests', k: 'privacy discoverable find me name hidden guest visible online status',
    a: () => `Guests can't be found by name and don't see follow, invite or share buttons. With a profile, only people who know your friend code can see you, and in <b>Settings</b> you choose who sees when you're online.`, go: [['Settings', 'settings']] },
];
const GAME_HELP = { 'Last Card': 'Match the top card by colour or number, or play a wild. Tap “Last card!” when you have 2 cards and are about to play one, and tap Catch! when someone forgets. Choose Classic or Team, then who you play with. How to Play and the Tutorial are on its home screen. Table twists (in setup): Weather changes one rule each round, Echo cards copy the last action card, and the Blind card can only be played last for double points.',
  'GRIDLOCK': 'On a phone, put your thumb down anywhere low on the screen and drag: up rolls, down backs up, sideways turns (Pause → Touch style → Buttons for ▲ ▼ ⟲ ⟳). On a keyboard, W to roll, A / D to turn, Space to jump, and swipe or drag to look around. Find the glowing golden gate: its doors swing open when you roll up to it. Tap the mini-map for the full map. A purple swirl flips you onto the ceiling maze; the next swirl brings you down. Pause → 🎧 Listen mode lets you follow the gate by sound.',
  'VYRO': 'Pick Beach, Mountain or Sky. Steer with the joystick, WASD or the arrow keys, and roll through checkpoint arches to light them. Watch for cracks before avalanches and for wind streaks in the sky. How to Play on the home screen has a practice run. 👥 Play together has Level race, Endless race and Together: online, nearby or split screen for two. New: twin runs, ribbon bridges, ⛵ hold Space to sail in the Sky, and portals between worlds in Endless.',
  'PetalPop': 'Tap a flower, then tap a neighbour to swap them. Line up three or more of a kind; four, L or T shapes and five in a line grow special flowers. Each level has a goal and a number of moves. After level 30 the board changes season every 10 moves: spring buds, summer drying, autumn leaves and winter ice (Settings can add seasons to levels 1 to 30).',
  'Mind Vault': 'Read each challenge, type your answer and open the lock. Hints help but lower your points. Two-Key Vaults (on its home screen) are for two players: online with a room code and chat, or nearby. Each of you sees half of every clue, and the lock opens only when you both enter the answer.',
  'Boat Simulation': 'Steer with WASD or the arrow keys (on a phone, the joystick). Stop the boat and press 🎣 (or F) to fish: tap again when the float dips. Q / E dive and surface in the submarine, C changes the camera, M opens the map. In War weather, F fires the warship\'s cannon and G (or the Gun button) fires the machine gun. Menu → Scene → Time of day: Day, Night or My time (your clock). Tides follow your clock: at low tide fish in rock pools and sea caves, and watch for sandbars. At night, sail up to a lighthouse and press 🗼 (or L) to guide lost boats home with the beam. 🍾 (or B) is Bottle Post: send a friendly message in a bottle and reply to the ones you find.' };
const TROUBLE = /\b(still|cant|cannot|can not|doesnt|doesn t|didnt|didn t|wont|isnt|not working|dont work|broken|problem|issue|wrong|fix|nothing|same|again|help)\b/;
const VAGUE = new Set('game games work works working worked still cant cannot doesnt didnt wont isnt dont broken problem problems issue issues wrong fix nothing same again help happen happens happening try tried trying use using way thing things know'.split(' '));
function answer(q, last) { const n = norm(q), flat = n.replace(/['’`]/g, ''), words = flat.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w) && !VAGUE.has(w)),
    trouble = TROUBLE.test(flat.replace(/[^a-z0-9 ]/g, ' '));
  const scored = HELP.map(h => { const hay = norm(h.t + ' ' + h.k), tt = norm(h.t); let s = 0; for (const w of words) { if (hay.includes(w)) s += tt.includes(w) ? 3 : 2; else if (w.length > 4 && hay.includes(w.slice(0, -1))) s += 1 } return { h, s } }).filter(x => x.s).sort((a, b) => b.s - a.s);
  const game = GAMES.find(g => n.includes(norm(g.name)));
  const topic = (h, deeper) => ({ topic: h.id + (deeper || trouble && h.fix ? '+' : ''), html: deeper && h.fix ? h.fix() : h.a() + (trouble && h.fix ? `<div class="hfix">${h.fix()}</div>` : ''), go: h.go, act: h.act, sugg: h.more || scored.slice(1, 3).map(x => x.h.t) });
  // a game's name together with a real problem word (voice, sound, start…) answers the problem
  const GAME_PROBLEMS = ['voice', 'sound', 'start3d', 'progress', 'coins'];
  if (game && !(scored.length && scored[0].s >= 2 && GAME_PROBLEMS.includes(scored[0].h.id))) { const g = game, h = GAME_HELP[g.name];
    return { html: g.url ? `<b>${esc(g.name)}</b> is playable now. ${h ? esc(h) : esc(g.line)}` : `<b>${esc(g.name)}</b> (${esc(catOf(g).name)}) is being made. Its page shows a preview, and if you add it to your favorites it's one tap away when it's ready.`,
      go: [[g.url ? 'Play ' + g.name : 'See the preview', 'game/' + encodeURIComponent(g.name)]] } }
  if (scored.length) { const best = scored[0].h; if (last === best.id + '+') return lastResort(best); return topic(best, last === best.id) }
  // "I still can't", "it doesn't work": carry on with what we were talking about, one step further
  const prev = last && HELP.find(h => h.id === last.replace(/\+$/, ''));
  if (prev && (trouble || !words.length)) { if (last.endsWith('+') || !prev.fix) return lastResort(prev); return { ...topic(prev, true), topic: prev.id + '+' } }
  return { html: trouble ? `Sorry it isn't working. Tell me which game or page you're on and what happens when you try, and I'll walk you through it. These fix most problems:<ol><li>Reload the page.</li><li>Open <b>Update</b> and tap <b>Check for updates</b>.</li><li>Make sure you're online if you're playing with friends.</li></ol>`
      : `Tell me a little more: which game or page is it about, and what would you like to do? For example "choose my call voice", "invite a friend" or "GRIDLOCK controls".`,
    go: trouble ? [['Update', 'update']] : null, sugg: ['Choose my call voice', 'A game doesn\'t start', 'How do rooms work?', 'A game has no sound'] } }
// after the steps: what's left, without repeating them
function lastResort(h) { return { topic: h.id + '+', html: (h.id === 'voice' ? `<p>${voiceStatus(true)}</p>` : '')
    + `<p>If it still isn't right, add a screenshot with the picture button next to the question box, or tell me exactly what you see on the screen when you try, and I'll look at it with you.</p>`, go: h.go, sugg: h.more } }
// is the natural AI voice service switched on? (api/voice says so; asked once)
let voiceOn = null;
function voiceStatus(short) { if (voiceOn === null && navigator.onLine) { voiceOn = 'asking'; fetch('api/voice', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { voiceOn = !!(j && j.ok) }).catch(() => { voiceOn = false }) }
  if (voiceOn === true) return short ? 'The AI voices are switched on, so reload the page and try again.' : '';
  return short ? 'That part is switched on by the Nexellant team, not on your device, so there is nothing more to change on your side: your saved voice starts working as soon as it is on. Until then, calls send your own voice.'
    : 'Right now the natural AI voices may not be switched on yet. You can still choose and save one: until they are on, the room hears your own voice.' }
const STOP = new Set('the and for how can what does why where who are you your with this that from have has into about when will there their them then than want need get got its not but was were his her she him our out all any one two some more most just like make made also very much many lot lots please hello thanks thank'.split(' '));
/* ---------- the Help Assistant: Claude answers (api/help.js), with the built-in answers above when it can't ---------- */
// One conversation, shown on the Help page and in the small panel the ? button opens on every other website page.
// It is sent to /api/help only when the player asks; nothing is kept after the page closes.
let chat = [], busy = false, pending = null, aiOK = null;   // pending: a screenshot waiting for the next question
const chatViews = new Set();
const ICON_IMG = '<svg class="i" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M20 16l-4.5-4.5L7 19"/></svg>';
function checkAI() { if (aiOK !== null || !navigator.onLine) return Promise.resolve(!!aiOK && navigator.onLine);
  return fetch('api/help', { cache: 'no-store' }).then(r => r.ok ? r.json() : { ok: false }).then(j => (aiOK = !!j.ok)).catch(() => false) }
function greet() { voiceStatus(); if (!chat.length) chat.push({ bot: true, html: `Hi! I'm Nexellant's Help Assistant. Ask me anything about the website or a game, or add a screenshot and ask what you're looking at.${NX.hasProfile() ? '' : ' You\'re playing as a guest, which is fine for every game.'}`, sugg: ['How do rooms work?', 'How do I play PetalPop?', 'A game has no sound', 'Install the app'] }) }
// Claude's answer, made safe: escaped first, then **bold**, `code`, lists, and links only to Nexellant's own pages
function md(t) {   // players should never see markup symbols: anything that isn't bold, a list or a page link becomes plain words
  const links = [], clean = s => s.replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>]/g, '').replace(/`+/g, '').replace(/(^|\s)[*_]+(?=\s|$)/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '\u0001$1\u0002').replace(/__(.+?)__/g, '\u0001$1\u0002').replace(/\*([^*]+)\*/g, '$1').replace(/(^|\W)_([^_]+)_(?=\W|$)/g, '$1$2').replace(/[*]/g, '')
    .replace(/~~(.+?)~~/g, '$1').replace(/\[([^\]]+)\]\((#\/[A-Za-z0-9%._~\/-]*)\)/g, (m, x, h) => '\u0003' + (links.push([x, h]) - 1) + '\u0004')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\(?#\/[A-Za-z0-9%._~\/-]*\)?/g, '').replace(/\[([^\]]+)\]/g, '$1').replace(/\s{2,}/g, ' ').trim();
  const inl = s => esc(clean(s)).replace(/\u0001(.+?)\u0002/g, '<b>$1</b>').replace(/[\u0001\u0002]/g, '')
    .replace(/\u0003(\d+)\u0004/g, (m, i) => { const [x, h] = links[+i]; return `<a class="hlink" href="${h}">${esc(x.replace(/[*_`]/g, ''))}</a>` });
  const out = []; let list = null;
  for (const raw of String(t).replace(/\r/g, '').split('\n')) { const l = raw.trim().replace(/^>+\s*/, '').replace(/^#+\s*/, ''), o = /^\d+[.)]\s+(.*)/.exec(l), u = /^[-*•+]\s+(.*)/.exec(l);
    if (/^([-*_=]\s*){3,}$/.test(l) || /^\|.*\|$/.test(l) && /^[|:\-\s]+$/.test(l)) continue;
    if (o || u) { const k = o ? 'ol' : 'ul'; if (!list || list.k !== k) { if (list) out.push(`<${list.k}>${list.i.join('')}</${list.k}>`); list = { k, i: [] } } list.i.push(`<li>${inl((o || u)[1])}</li>`); continue }
    if (list) { out.push(`<${list.k}>${list.i.join('')}</${list.k}>`); list = null }
    const p = inl(l.replace(/^\|\s*|\s*\|$/g, '').replace(/\s*\|\s*/g, ' · ')); if (p) out.push(`<p>${p}</p>`) }
  if (list) out.push(`<${list.k}>${list.i.join('')}</${list.k}>`);
  return out.join('') }
// what this device can honestly report about itself (Claude can't see accounts, rooms or saved games)
function helpContext() { const sm = matchMedia('(max-width: 700px)').matches, touch = matchMedia('(pointer: coarse)').matches;
  return { page: location.hash || '#/', theme: isLight() ? 'light' : 'dark', motion: calm() ? 'calm' : 'full', profile: NX.hasProfile() ? 'has a profile' : 'guest (no profile)',
    online: navigator.onLine ? 'online' : 'offline', installed: NX.installed && NX.installed() ? 'yes' : 'no', device: `${touch ? 'touch screen' : 'mouse and keyboard'}, ${sm ? 'phone-sized' : 'large'} screen (${innerWidth}×${innerHeight})`,
    favorites: favs.length, coins: coins(), notes: NOTE_PREF(), lang: navigator.language || '' } }
// a screenshot, made small enough to send quickly (longest side 1568 px, JPEG)
function readShot(file) { return new Promise((ok, no) => { if (!file || !/^image\//.test(file.type)) return no(new Error('type'));
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => { const s = Math.min(1, 1568 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    const d = c.toDataURL('image/jpeg', 0.85); ok({ type: 'image/jpeg', data: d.split(',')[1], url: d }) };
  im.onerror = () => { URL.revokeObjectURL(url); no(new Error('read')) }; im.src = url }) }
function attach(file) { readShot(file).then(s => { pending = s; paintChat(); chatViews.forEach(v => v.q.focus()) }).catch(() => NX.note('That file isn\'t a picture I can read. Try a PNG or JPEG screenshot.', true)) }
async function ask(q) { q = String(q || '').trim(); const shot = pending; if ((!q && !shot) || busy) return; pending = null;
  chat.push({ me: true, text: q, html: (shot ? `<img class="shot" src="${shot.url}" alt="Your screenshot">` : '') + esc(q), image: shot && { type: shot.type, data: shot.data } });
  busy = true; paintChat();
  let a = null, why = '';
  if (await checkAI()) {
    const msgs = chat.filter(m => !m.typing && (m.me || m.ai)).map(m => m.me ? { role: 'user', text: m.text, image: m.image } : { role: 'assistant', text: m.text });
    try { const r = await fetch('api/help', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: msgs, context: helpContext() }) }),
        j = await r.json().catch(() => ({}));
      if (j.ok && j.text) a = { bot: true, ai: true, text: j.text, html: md(j.text) }; else why = j.error || '' } catch (e) { why = navigator.onLine ? 'The assistant didn\'t answer.' : '' } }
  else if (!navigator.onLine) why = 'You\'re offline, so here\'s the built-in help.';
  if (!a) { const lastTopic = (chat.slice(0, -1).reverse().find(m => m.bot && !m.typing && (m.topic || m.ai)) || {}).topic, l = q ? answer(q, lastTopic) : { html: `I can't read screenshots right now. Tell me in a few words what you're trying to do, and I'll show you the way.`, sugg: ['A game doesn\'t start', 'How do rooms work?'] };
    a = { bot: true, ...l, html: (why ? `<small class="aiwhy">${esc(why)}</small>` : '') + (shot && q ? '<small class="aiwhy">I can\'t read the screenshot right now, so this answer is from your words only.</small>' : '') + l.html } }
  busy = false; chat.push(a); paintChat() }
// one chat box: the Help page's (ids chat, askForm, askQ, sugg) or the panel's
function chatBox(el, page) {
  el.innerHTML = `<div class="chat"${page ? ' id="chat"' : ''} aria-live="polite"></div><div class="shotbar" hidden></div>
    <form class="ask"${page ? ' id="askForm"' : ''}><button type="button" class="ic shotbtn" aria-label="Add a screenshot" title="Add a screenshot">${ICON_IMG}</button>
    <input type="file" accept="image/*" hidden><input class="f" ${page ? 'id="askQ" ' : ''}placeholder="Ask a question…" autocomplete="off" aria-label="Your question" enterkeyhint="send"><button class="btn p">Ask</button></form>
    <div class="sugg"${page ? ' id="sugg"' : ''}></div>`;
  const v = { el, page, c: el.querySelector('.chat'), q: el.querySelector('input.f'), bar: el.querySelector('.shotbar'), s: el.querySelector('.sugg') }, file = el.querySelector('input[type=file]');
  el.querySelector('form').onsubmit = e => { e.preventDefault(); const q = v.q.value; if (!q.trim() && !pending) return; v.q.value = ''; ask(q) };
  el.querySelector('.shotbtn').onclick = () => file.click(); file.onchange = () => { attach(file.files[0]); file.value = '' };
  v.q.addEventListener('paste', e => { const f = [...(e.clipboardData || {}).files || []].find(x => /^image\//.test(x.type)); if (f) { e.preventDefault(); attach(f) } });
  el.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); el.classList.add('drop') } });
  el.addEventListener('dragleave', () => el.classList.remove('drop'));
  el.addEventListener('drop', e => { el.classList.remove('drop'); const f = [...e.dataTransfer.files].find(x => /^image\//.test(x.type)); if (f) { e.preventDefault(); attach(f) } });
  el.addEventListener('click', e => { const s = e.target.closest('[data-q]'); if (s) return ask(s.dataset.q); const a = e.target.closest('[data-hact]'); if (a && a.dataset.hact === 'install') return install();
    if (e.target.closest('[data-unshot]')) { pending = null; paintChat() }
    if (e.target.closest('.hlink, [data-go]') && !page && matchMedia('(max-width: 700px)').matches) closeHelpPanel() });
  for (const x of chatViews) if (x.page === page) chatViews.delete(x);
  chatViews.add(v); greet(); checkAI(); paintChat(); return v }
function paintChat() { const last = chat[chat.length - 1];
  const body = chat.map(m => `<div class="msg ${m.me ? 'me' : 'bot'}">${m.html}${m.go ? `<div>${m.go.map(([t, g]) => `<button class="btn s" data-go="${g}">${esc(t)}</button>`).join('')}</div>` : ''}${m.act ? `<div>${m.act.map(([t, a]) => `<button class="btn s p" data-hact="${a}">${esc(t)}</button>`).join('')}</div>` : ''}</div>`).join('')
    + (busy ? '<div class="msg bot typing" aria-label="The assistant is writing"><i></i><i></i><i></i></div>' : '');
  for (const v of chatViews) { if (!v.el.isConnected) { chatViews.delete(v); continue }
    v.c.innerHTML = body; v.c.scrollTop = v.c.scrollHeight;
    v.s.innerHTML = busy ? '' : (last && last.sugg || []).map(s => `<button data-q="${esc(s)}">${esc(s)}</button>`).join('');
    v.bar.hidden = !pending; v.bar.innerHTML = pending ? `<img src="${pending.url}" alt="Screenshot to send"><span>Screenshot added. Ask about it, or just tap Ask.</span><button type="button" class="ic" data-unshot aria-label="Remove the screenshot">✕</button>` : '';
    v.el.querySelector('form .btn').disabled = busy } }
function drawHelp(topic) { const v = $('helpView');
  v.innerHTML = `<h1>Help</h1><p class="lead">How to use Nexellant. Ask the assistant, or open a topic below.</p>
  <div class="cols"><div class="card"><h3>Help Assistant</h3><p class="note-in" style="margin:0 0 10px">Ask about anything on Nexellant: games and their controls, rooms, friends, settings, problems. Add a screenshot and ask what you're looking at.</p>
    <div id="helpChat"></div></div>
  <div class="card"><h3>Topics</h3>${HELP.map(h => `<details class="topic" id="h-${h.id}"${topic === h.id ? ' open' : ''}><summary>${esc(h.t)}</summary><div>${h.a()}${h.go ? `<div style="margin-top:8px">${h.go.map(([t, g]) => `<button class="btn s" data-go="${g}">${esc(t)}</button>`).join(' ')}</div>` : ''}${h.act ? h.act.map(([t, a]) => `<button class="btn s" data-hact="${a}">${esc(t)}</button>`).join(' ') : ''}</div></details>`).join('')}</div></div>`;
  chatBox($('helpChat'), true);
  if (topic) setTimeout(() => { const d = $('h-' + topic); if (d) d.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }) }, 80) }
$('helpView').addEventListener('click', e => { const a = e.target.closest('details [data-hact]'); if (a && a.dataset.hact === 'install') install() });
// the ? button and its panel, on every website page except Help itself (games never show it)
const fab = document.createElement('button'), panel = document.createElement('div');
fab.id = 'helpFab'; fab.className = 'helpfab'; fab.setAttribute('aria-label', 'Help Assistant'); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'helpPanel'); fab.textContent = '?';
panel.id = 'helpPanel'; panel.className = 'helppanel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Help Assistant');
panel.innerHTML = `<div class="hph"><b>Help Assistant</b><button class="btn s" data-go="help">All help</button><button class="ic" id="helpX" aria-label="Close the Help Assistant"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="hpb"></div>`;
document.body.append(fab, panel);
let panelBox = null;
function openHelpPanel() { if (!panelBox) panelBox = chatBox(panel.querySelector('.hpb'), false); else paintChat();
  panel.classList.add('open'); fab.setAttribute('aria-expanded', 'true'); fab.textContent = '✕'; setTimeout(() => panelBox.q.focus(), 60) }
function closeHelpPanel(back) { if (!panel.classList.contains('open')) return; panel.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); fab.textContent = '?'; if (back) fab.focus() }
fab.onclick = () => panel.classList.contains('open') ? closeHelpPanel(true) : openHelpPanel();
$('helpX').onclick = () => closeHelpPanel(true);
panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeHelpPanel(true) } });
panel.querySelector('[data-go="help"]').addEventListener('click', () => closeHelpPanel());
function paintFab(page) { const hide = page === 'help' || page === 'room'; fab.hidden = hide; if (hide) closeHelpPanel() }

/* ---------- the router: #/ home, #/game/Last Card, #/settings… (the back button works everywhere) ---------- */
const route = { name: '' };
function go(path) { const h = '#/' + path; if (location.hash === h) render(); else location.hash = h }
function render() { const raw = decodeURIComponent((location.hash.match(/^#\/(.*)$/) || [, ''])[1]), [name0, ...rest] = raw.split('/'), arg = rest.join('/');
  const name = name0 || 'home', known = ['home', 'game', 'favorites', 'rooms', 'room', 'meet', 'friends', 'invite', 'settings', 'update', 'profile', 'help'];
  const page = known.includes(name) ? name : 'home'; route.name = page; route.arg = arg;
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-' + page));
  document.querySelectorAll('#nav [data-go]').forEach(b => { const on = (b.dataset.go || 'home') === (page === 'room' ? 'rooms' : page); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current') });
  const pg = $('p-' + page); if (pg.dataset.title) document.title = pg.dataset.title;
  if (page === 'home') { drawHome(); waves.kick() } else if (page === 'game') drawGame(arg); else if (page === 'favorites') drawFavorites();
  else if (page === 'settings') drawSettings(); else if (page === 'update') drawUpdate(); else if (page === 'help') drawHelp(arg);
  else { const el = $(page + 'View'); el.innerHTML = '<div class="empty">Loading…</div>'; NX.social().then(m => { if (route.name === page) m.view(el, page, arg) }) }
  paintFab(page); if (!(page === 'home' && !raw)) window.scrollTo(0, 0); closeAll() }
addEventListener('hashchange', render);
// sign-in links from emails come back with their own #access_token…: leave those to the profile code, show home
if (!/^#\//.test(location.hash) && location.hash && !/access_token|type=recovery|error_description/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
NX.go = go; NX.site = { coins, paintCoins, games: GAMES, play };
NX.friendsChanged = n => { $('frDot').textContent = n || ''; $('frDot').classList.toggle('on', n > 0) };
// the small number on Profile: new comments on your profile (no pop-ups)
NX.profileUnread = n => { $('pfDot').textContent = n > 99 ? '99+' : n || ''; $('pfDot').classList.toggle('on', n > 0); $('pfDot').setAttribute('aria-label', n ? n + ' new comments' : '') };
let unreadOn = false;
const watchUnread = () => { if (unreadOn || !NX.hasProfile()) return; unreadOn = true; NX.social().then(() => import(NX.root + 'nx/db.js')).then(m => m.watchUnread(NX.profileUnread), () => { unreadOn = false }) };
const pc0 = NX.profileChanged; NX.profileChanged = p => { if (pc0) pc0(p); if (p) watchUnread(); else NX.profileUnread(0) };
paintFavs(); render(); setTimeout(watchUnread, 1500);
if (NX.ads) NX.ads.banner($('adBanner'));
})();
