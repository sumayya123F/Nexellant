// Things that go across all of Nexellant's games (DESIGN §47):
//  - 🌱 Kind Streak (E4): a plant that grows one step on each day you play. Miss a day and it waits for you: it never wilts.
//  - 🔗 Chain Quest (X2): one quest a week that hops across 4 games, one step after another.
//  - 🛂 Ball Passport (X1): a stamp from each game, worn on the shared ball (games/ball.js) as decorations.
// The games tell this file what happened with NX.did('level') and the like (nx/nx.js knows which game is asking).
// Everything is kept on this device under 'nexellant-across'. Coins go into the one Nexellant wallet.
export const KEY = 'nexellant-across', COIN_KEY = 'nexellant-coins';

export const GAMES = {
  gridlock: { name: 'GRIDLOCK', url: 'games/gridlock/index.html' },
  vyro: { name: 'VYRO', url: 'games/vyro/index.html' },
  petalpop: { name: 'PetalPop', url: 'games/petalpop/index.html' },
  'mind-vault': { name: 'Mind Vault', url: 'games/mind-vault/index.html' },
  lastcard: { name: 'Last Card', url: 'games/lastcard/index.html' },
  boat: { name: 'Boat Simulation', url: 'games/boat-simulation/index.html' } };

// the stamps: id, game, name, how you get it, does this event earn it, its ink colour and its picture
// (an SVG path in a 24 × 24 box, drawn as a line: the home page uses it, and games/ball.js paints it on the ball)
export const STAMPS = [
  { id: 'maze', game: 'gridlock', name: 'Maze stamp', how: 'Finish a GRIDLOCK maze', ok: (e, n) => e === 'level', col: '#2f6fe0',
    icon: 'M4 4h16v16H4zM9 4v7h4M16 8v8H9v-2' },
  { id: 'wing', game: 'vyro', name: 'Wing stamp', how: 'Finish a VYRO level, or roll 300 m in Endless', ok: (e, n) => e === 'level' || (e === 'run' && n >= 300), col: '#7c4ddb',
    icon: 'M11 12a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M3 8.5h6M2 12h6M3 15.5h6' },
  { id: 'petal', game: 'petalpop', name: 'Petal stamp', how: 'Finish a PetalPop level', ok: (e, n) => e === 'level', col: '#e0457f',
    icon: 'M12 10c-2-4 0-7 0-7s2 3 0 7M14 12c4-2 7 0 7 0s-3 2-7 0M12 14c2 4 0 7 0 7s-2-3 0-7M10 12c-4 2-7 0-7 0s3-2 7 0M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
  { id: 'key', game: 'mind-vault', name: 'Key stamp', how: 'Solve a riddle in Mind Vault', ok: (e, n) => e === 'riddle', col: '#c48a12',
    icon: 'M3.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M10.5 12H21M17.5 12v3.5M20.5 12v3' },
  { id: 'card', game: 'lastcard', name: 'Card stamp', how: 'Play a round of Last Card to the end', ok: (e, n) => e === 'round', col: '#d62f3f',
    icon: 'M7.5 3.5h9a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1.5-1.5zM9.5 9h5l-3.5 7' },
  { id: 'anchor', game: 'boat', name: 'Anchor stamp', how: 'Catch a fish in Boat Simulation', ok: (e, n) => e === 'fish', col: '#0f9488',
    icon: 'M10.2 5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0M12 7v13M8 10.5h8M4.5 14c.8 3.8 3.8 6 7.5 6s6.7-2.2 7.5-6' },
  { id: 'chain', game: '', name: 'Gold Chain stamp', how: 'Finish a Chain Quest', ok: () => false, col: '#b8860b',
    icon: 'M10 15H7a3 3 0 0 1 0-6h4a3 3 0 0 1 2.6 1.5M14 9h3a3 3 0 0 1 0 6h-4a3 3 0 0 1-2.6-1.5' }];
export const STAMP = Object.fromEntries(STAMPS.map(t => [t.id, t]));
// one stamp as a small SVG: an ink ring with a dotted edge and the picture inside (greyed out until you have it)
export function stampSvg(id, size = 48, have = true) { const t = STAMP[id]; if (!t) return '';
  const c = have ? t.col : '#8d99ae';
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" style="${have ? '' : 'opacity:.45'}"><circle cx="24" cy="24" r="21" fill="${have ? t.col + '1f' : 'none'}" stroke="${c}" stroke-width="2.4" stroke-dasharray="${have ? '3 2.2' : '2 3'}"/>` +
    `<circle cx="24" cy="24" r="16.5" fill="none" stroke="${c}" stroke-width="1.3"/><path d="${t.icon}" transform="translate(13.2 13.2) scale(.9)" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>` }

// the steps a Chain Quest can ask for: [event, how many, words]. 'best' steps count your best single go, not a total.
export const STEPS = {
  gridlock: [['level', 1, 'Finish a GRIDLOCK maze'], ['chest', 2, 'Open 2 treasure chests in GRIDLOCK']],
  vyro: [['level', 1, 'Finish a VYRO level'], ['run', 500, 'Roll 500 m in one VYRO Endless run', 'best']],
  petalpop: [['level', 1, 'Finish a PetalPop level'], ['level', 2, 'Finish 2 PetalPop levels']],
  'mind-vault': [['riddle', 2, 'Solve 2 riddles in Mind Vault'], ['riddle', 3, 'Solve 3 riddles in Mind Vault']],
  lastcard: [['round', 2, 'Play 2 rounds of Last Card'], ['win', 1, 'Win a round of Last Card']],
  boat: [['fish', 3, 'Catch 3 fish in Boat Simulation'], ['fish', 1, 'Catch a fish in Boat Simulation']] };
export const STEP_COINS = 10, CHAIN_COINS = 40, BLOOM_COINS = 20, BLOOM_DAYS = 7;

/* ---------- days and weeks (this device's own calendar) ---------- */
const pad = n => String(n).padStart(2, '0');
export const dayOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
let fakeNow = null;   // tests only: setNow('2026-12-21')
export const setNow = s => { fakeNow = s ? new Date(s + 'T12:00:00') : null };
const now = () => fakeNow ? new Date(fakeNow) : new Date();
export const today = () => dayOf(now());
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
// a week starts on Monday
export function weekOf(day) { const d = new Date((day || today()) + 'T12:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dayOf(d) }

/* ---------- saving ---------- */
const blank = () => ({ v: 1, stamps: {}, plant: { days: 0, last: '', flowers: 0 }, quest: null });
export function load() { let s = null; try { s = JSON.parse(localStorage.getItem(KEY)) } catch (_) {}
  const o = blank(); if (!s || typeof s !== 'object') return o;
  if (s.stamps && typeof s.stamps === 'object') for (const t of STAMPS) if (s.stamps[t.id]) o.stamps[t.id] = +s.stamps[t.id] || 1;
  if (s.plant && typeof s.plant === 'object') o.plant = { days: Math.max(0, s.plant.days | 0), last: /^\d{4}-\d\d-\d\d$/.test(s.plant.last) ? s.plant.last : '', flowers: Math.max(0, s.plant.flowers | 0) };
  if (s.quest && typeof s.quest === 'object' && /^\d{4}-\d\d-\d\d$/.test(s.quest.wk)) o.quest = { wk: s.quest.wk, step: Math.min(4, Math.max(0, s.quest.step | 0)), have: Math.max(0, +s.quest.have || 0), done: !!s.quest.done };
  return o }
function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch (_) {} try { dispatchEvent(new Event('nx-across')) } catch (_) {} }
function addCoins(n) { let c = 0; try { c = Math.max(0, Math.floor(+localStorage.getItem(COIN_KEY)) || 0); localStorage.setItem(COIN_KEY, String(c + n)) } catch (_) {}
  try { dispatchEvent(new CustomEvent('nx-coins', { detail: { add: n } })) } catch (_) {} }

/* ---------- 🔗 this week's Chain Quest ---------- */
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
// the same 4 steps for everyone in a week: 4 different games, one step each
export function questOf(wk) { const r = seeded([...wk].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7)), g = Object.keys(STEPS);
  for (let i = g.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [g[i], g[j]] = [g[j], g[i]] }
  return g.slice(0, 4).map(id => { const l = STEPS[id], [ev, n, text, kind] = l[Math.floor(r() * l.length)]; return { game: id, ev, n, text, best: kind === 'best' } }) }
function questNow(s) { const wk = weekOf(); if (!s.quest || s.quest.wk !== wk) s.quest = { wk, step: 0, have: 0, done: false }; return s.quest }

/* ---------- something happened in a game ---------- */
// game: a key of GAMES; ev: what happened ('level', 'fish'…); n: how many (or how far, for 'run')
// Returns what changed, as lines for the player: [{kind, text}]
export function did(game, ev, n = 1) {
  if (!GAMES[game] || typeof ev !== 'string') return [];
  n = Math.max(0, +n || 0); const s = load(), out = [], d = today();
  // 🌱 the plant grows once a day, the first time you play
  const P = s.plant;
  if (P.last !== d) { const gap = P.last ? daysBetween(P.last, d) : 1; P.days++; P.last = d;
    if (P.days % BLOOM_DAYS === 0) { P.flowers++; addCoins(BLOOM_COINS); out.push({ kind: 'bloom', text: `🌸 Your Kind Streak plant bloomed! Flower number ${P.flowers}. +${BLOOM_COINS} 🪙` }) }
    else out.push({ kind: 'grow', text: (gap > 1 ? '🌱 Welcome back! Your plant waited for you, and it grew today.' : `🌱 Your plant grew today: day ${P.days}.`) + ` ${BLOOM_DAYS - P.days % BLOOM_DAYS} more day${BLOOM_DAYS - P.days % BLOOM_DAYS > 1 ? 's' : ''} of play to the next flower.` }) }
  // 🛂 a stamp for the passport
  for (const t of STAMPS) if (t.game === game && !s.stamps[t.id] && t.ok(ev, n)) { s.stamps[t.id] = Date.now(); out.push({ kind: 'stamp', id: t.id, text: `🛂 New passport stamp: the ${t.name}! Put it on your ball in GRIDLOCK or VYRO (Ball Studio → Decoration).` }) }
  // 🔗 the Chain Quest: only the step you're on counts
  const Q = questNow(s), steps = questOf(Q.wk);
  if (!Q.done) { const st = steps[Q.step];
    if (st && st.game === game && st.ev === ev && n > 0) {
      Q.have = st.best ? Math.max(Q.have, n) : Q.have + n;
      if (Q.have >= st.n) { Q.step++; Q.have = 0; addCoins(STEP_COINS);
        if (Q.step >= steps.length) { Q.done = true; addCoins(CHAIN_COINS); const first = !s.stamps.chain; if (first) s.stamps.chain = Date.now();
          out.push({ kind: 'chain', text: `🔗 Chain Quest finished! +${STEP_COINS + CHAIN_COINS} 🪙` + (first ? ' and the Gold Chain stamp for your ball.' : '. A new quest starts on Monday.') }) }
        else out.push({ kind: 'step', text: `🔗 Chain Quest step ${Q.step} of 4 done! +${STEP_COINS} 🪙 Next: ${steps[Q.step].text}.` }) }
      else if (!st.best) out.push({ kind: 'progress', quiet: true, text: `🔗 Chain Quest: ${Math.floor(Q.have)} of ${st.n}` }) } }
  store(s); return out }

/* ---------- what the home page and the Ball Studio show ---------- */
export function stamps() { return load().stamps }
export function view() { const s = load(), Q = questNow(s), steps = questOf(Q.wk), d = today(), P = s.plant;
  const end = new Date(Q.wk + 'T12:00:00'); end.setDate(end.getDate() + 7);
  return {
    plant: { ...P, stage: P.days % BLOOM_DAYS, toBloom: BLOOM_DAYS - P.days % BLOOM_DAYS, today: P.last === d, waiting: !!P.last && P.last !== d && daysBetween(P.last, d) > 1 },
    quest: { wk: Q.wk, step: Q.step, have: Q.have, done: Q.done, days: Math.max(1, daysBetween(d, dayOf(end))), steps: steps.map((t, i) => ({ ...t, name: GAMES[t.game].name, url: GAMES[t.game].url, state: i < Q.step || Q.done ? 'done' : i === Q.step ? 'now' : 'later' })) },
    stamps: STAMPS.map(t => ({ id: t.id, name: t.name, how: t.how, col: t.col, game: t.game && GAMES[t.game].name, url: t.game && GAMES[t.game].url, at: s.stamps[t.id] || 0 })) } }

/* ---------- pictures ---------- */
// the plant, as a small SVG: stage 0–6 (a seed to a bud), and the flowers it has already grown
export function plantSvg(stage, flowers, size = 120) {
  const h = [0, 18, 30, 42, 52, 60, 64][stage] || 0, top = 92 - h, leaf = (y, s, f) => `<path d="M60 ${y} q${s * 16} -10 ${s * 22} -2 q-${s * 10} 10 -${s * 22} 2z" fill="${f}"/>`;
  let g = `<ellipse cx="60" cy="112" rx="34" ry="4" fill="#0002"/><path d="M34 92h52l-6 20H40z" fill="#c8673f"/><rect x="31" y="88" width="58" height="8" rx="3" fill="#dd7a4e"/><ellipse cx="60" cy="91" rx="24" ry="2.5" fill="#5b3a26"/>`;
  if (stage === 0) g += `<ellipse cx="60" cy="88" rx="5" ry="3.5" fill="#8a5a2b"/><path d="M60 85v-4" stroke="#6fbf4a" stroke-width="2" stroke-linecap="round"/>`;
  else { g += `<path d="M60 91 C58 ${91 - h / 2} 62 ${top + 10} 60 ${top}" stroke="#4e9a35" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    const ls = [[1, 1], [2, -1], [3, 1], [4, -1], [5, 1]].filter(([k]) => k <= stage);
    for (const [k, sd] of ls) g += leaf(91 - k * 10, sd, k % 2 ? '#6fbf4a' : '#58a83c');
    if (stage >= 5) g += `<ellipse cx="60" cy="${top - 3}" rx="${stage === 6 ? 7 : 5}" ry="${stage === 6 ? 9 : 7}" fill="#ff8fb1"/><path d="M54 ${top + 1}q6 -6 12 0" fill="#6fbf4a"/>`;
    else g += `<circle cx="60" cy="${top}" r="3" fill="#8fd16a"/>` }
  // the flowers already grown sit round the pot's rim
  const cols = ['#ff8fb1', '#ffd23f', '#c4a7ff', '#7ee8c7', '#ff9f1c', '#4cc9f0'];
  for (let i = 0; i < Math.min(flowers, 6); i++) { const x = 38 + i * 9 + (i % 2) * 2, y = 86 - (i % 2) * 3, c = cols[i % cols.length];
    g += `<path d="M${x} 91v-${5 + (i % 2) * 3}" stroke="#4e9a35" stroke-width="1.6"/>` + [0, 72, 144, 216, 288].map(a => `<circle cx="${(x + Math.cos(a * Math.PI / 180) * 2.6).toFixed(1)}" cy="${(y - (i % 2) * 2 + Math.sin(a * Math.PI / 180) * 2.6).toFixed(1)}" r="2" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y - (i % 2) * 2}" r="1.4" fill="#fff6"/>` }
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Your plant: ${stage === 0 ? 'a seed' : stage >= 5 ? 'a bud' : 'growing'}${flowers ? `, with ${flowers} flower${flowers > 1 ? 's' : ''}` : ''}">${g}</svg>` }
