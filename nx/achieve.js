// Your gaming identity on your profile: the games you've played, statistics and achievements.
// Everything is worked out from what the games already keep on this device, so nothing new is asked of the games,
// and it's copied to your profile (nx/db.js) so the people who follow you can see it.
const J = k => { try { const s = sessionStorage.getItem(k) ?? localStorage.getItem(k); return s ? JSON.parse(s) : null } catch (_) { return null } };
const len = a => Array.isArray(a) ? a.length : 0;
const vals = o => o && typeof o === 'object' ? Object.values(o) : [];

// the games with saves; `url` takes you to the game
export const GAMES = {
  GRIDLOCK: { icon: 'games/gridlock/icon.png', url: 'games/gridlock/index.html' },
  VYRO: { icon: 'games/vyro/icon.png', url: 'games/vyro/index.html' },
  NONOTUNE: { icon: 'games/nonotune/icon.png', url: 'games/nonotune/index.html' },
  'Mind Vault': { icon: 'games/mind-vault/icon.png', url: 'games/mind-vault/index.html' },
  PetalPop: { icon: 'games/petalpop/icon.png', url: 'games/petalpop/index.html' },
  JAMBOX: { icon: 'games/jambox/icon.png', url: 'games/jambox/index.html' },
  UNO: { icon: 'games/art/uno/icon.png', url: 'games/uno.html' },
  'Boat Simulation': { icon: 'games/art/boat-simulation/icon.png', url: 'games/boat-simulation/index.html' } };

// what each game's saves say
function facts() {
  const gl = J('gridlock-progress') || {}, gt = J('gridlock-treasure') || {}, vy = J('vyro') || {}, nn = J('nonotune-progress') || {},
    mv = J('mindvault-progress') || {}, pp = J('petalpop-progress') || {}, js = J('jambox-songs') || [], jp = J('jambox') || {}, played = J('nexellant-played') || {};
  const vlv = vy.lv && typeof vy.lv === 'object' ? vy.lv : {}, vdone = Object.keys(vlv).filter(k => vlv[k] && vlv[k].stars > 0);
  return {
    played,
    gridLevels: len(gl.done), gridChests: vals(gt).reduce((n, t) => n + len(t && t.c), 0),
    vyroLevels: vdone.length, vyroWorlds: new Set(vdone.map(k => k[0])).size, vyroBest: Math.max(0, ...vals(vy.dist).map(Number).filter(isFinite)),
    vyroGems: vy.gems | 0, vyroStars: vdone.reduce((n, k) => n + (vlv[k].stars | 0), 0),
    nonoSolved: len(nn.solved), vaults: len(mv.done),
    petalLevels: Object.keys(pp.stars || {}).length, petalStars: vals(pp.stars).reduce((n, s) => n + (s | 0), 0),
    songs: len(js), missions: len(jp.missions) };
}

// the achievements: [id, game, title, how you get it, test]
export const LIST = [
  ['nx-first', 'Nexellant', 'First Steps', 'Play a game on Nexellant', f => Object.keys(f.played).length >= 1],
  ['nx-four', 'Nexellant', 'Explorer', 'Play 4 different games', f => Object.keys(f.played).length >= 4],
  ['nx-all', 'Nexellant', 'Globetrotter', 'Play 7 different games', f => Object.keys(f.played).length >= 7],
  ['gl-1', 'GRIDLOCK', 'First Exit', 'Finish a GRIDLOCK maze', f => f.gridLevels >= 1],
  ['gl-10', 'GRIDLOCK', 'Maze Runner', 'Finish 10 GRIDLOCK mazes', f => f.gridLevels >= 10],
  ['gl-30', 'GRIDLOCK', 'Labyrinth Master', 'Finish 30 GRIDLOCK mazes', f => f.gridLevels >= 30],
  ['gl-chest', 'GRIDLOCK', 'Treasure Hunter', 'Open 5 treasure chests in GRIDLOCK', f => f.gridChests >= 5],
  ['vy-1', 'VYRO', 'Rolling', 'Finish a VYRO level', f => f.vyroLevels >= 1],
  ['vy-3', 'VYRO', 'World Traveller', 'Finish a level in all three VYRO worlds', f => f.vyroWorlds >= 3],
  ['vy-1000', 'VYRO', 'Long Ride', 'Roll 1,000 m in VYRO Endless', f => f.vyroBest >= 1000],
  ['vy-gems', 'VYRO', 'Gem Collector', 'Find 5 gems in VYRO', f => f.vyroGems >= 5],
  ['nn-1', 'NONOTUNE', 'First Tune', 'Solve a NONOTUNE puzzle', f => f.nonoSolved >= 1],
  ['nn-10', 'NONOTUNE', 'Melody Maker', 'Solve 10 NONOTUNE puzzles', f => f.nonoSolved >= 10],
  ['mv-1', 'Mind Vault', 'Safecracker', 'Open a vault in Mind Vault', f => f.vaults >= 1],
  ['mv-4', 'Mind Vault', 'Vault Master', 'Open all 4 vaults', f => f.vaults >= 4],
  ['pp-1', 'PetalPop', 'First Bloom', 'Finish a PetalPop level', f => f.petalLevels >= 1],
  ['pp-30', 'PetalPop', 'Blooming Garden', 'Earn 30 stars in PetalPop', f => f.petalStars >= 30],
  ['jb-1', 'JAMBOX', 'First Song', 'Make a song in JAMBOX', f => f.songs >= 1],
  ['jb-5', 'JAMBOX', 'Songwriter', 'Make 5 songs in JAMBOX', f => f.songs >= 5],
  ['jb-m5', 'JAMBOX', 'On a Mission', 'Complete 5 JAMBOX missions', f => f.missions >= 5]];
export const BY_ID = Object.fromEntries(LIST.map(([id, g, t, d]) => [id, { id, g, t, d }]));

// remember that a game was opened (called by nx/nx.js on game pages)
export function markPlayed(name) { if (!name) return; const p = J('nexellant-played') || {}, now = Date.now();
  p[name] = { n: ((p[name] && p[name].n) | 0) + 1, last: now, first: (p[name] && p[name].first) || now };
  try { localStorage.setItem('nexellant-played', JSON.stringify(p)) } catch (_) {} }

// the gaming identity as it's shown and shared: {games:[{g, n, last}], stats:[[label, value, game]], ach:[ids], at}
export function summary() { const f = facts(), games = new Map();
  for (const [g, v] of Object.entries(f.played)) if (v && typeof v === 'object') games.set(g, { g, n: v.n | 0, last: +v.last || 0 });
  // a game with progress counts as played even from before this record existed
  const had = { GRIDLOCK: f.gridLevels, VYRO: f.vyroLevels || f.vyroBest, NONOTUNE: f.nonoSolved, 'Mind Vault': f.vaults, PetalPop: f.petalLevels, JAMBOX: f.songs };
  for (const [g, n] of Object.entries(had)) if (n && !games.has(g)) games.set(g, { g, n: 1, last: 0 });
  for (const [g] of games) if (!f.played[g]) f.played[g] = 1;
  const stats = [['Mazes finished', f.gridLevels, 'GRIDLOCK'], ['Treasure chests', f.gridChests, 'GRIDLOCK'], ['VYRO levels', f.vyroLevels, 'VYRO'],
    ['VYRO best run', f.vyroBest ? Math.round(f.vyroBest) + ' m' : 0, 'VYRO'], ['Gems', f.vyroGems, 'VYRO'], ['Tunes solved', f.nonoSolved, 'NONOTUNE'],
    ['Vaults opened', f.vaults, 'Mind Vault'], ['PetalPop stars', f.petalStars, 'PetalPop'], ['Songs made', f.songs, 'JAMBOX']].filter(s => s[1]);
  return { games: [...games.values()].sort((a, b) => b.last - a.last || b.n - a.n).slice(0, 20), stats, ach: LIST.filter(a => { try { return a[4](f) } catch (_) { return false } }).map(a => a[0]), total: LIST.length };
}

// what someone else's profile sent, made safe to show
export function clean(g) { g = g && typeof g === 'object' ? g : {};
  return { games: (Array.isArray(g.games) ? g.games : []).filter(x => x && typeof x.g === 'string').slice(0, 20).map(x => ({ g: String(x.g).slice(0, 30), n: x.n | 0, last: +x.last || 0 })),
    stats: (Array.isArray(g.stats) ? g.stats : []).filter(s => Array.isArray(s) && s.length >= 2).slice(0, 12).map(s => [String(s[0]).slice(0, 30), String(s[1]).slice(0, 14), String(s[2] || '').slice(0, 30)]),
    ach: (Array.isArray(g.ach) ? g.ach : []).filter(id => BY_ID[id]), total: LIST.length };
}
