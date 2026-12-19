// PetalPop's endless levels: after the 30 garden levels, new levels keep growing forever.
// Each one is made from its number (the same level for everyone, every time): the board shapes and goals take turns,
// it gets slowly harder, and its star scores are measured by playing it with simple pretend players first, so they stay fair.
import { Game, Rng } from './engine.js';
import { LEVELS } from './levels.js';

const BOARDS = [
  { shape: 'square', w: 8, h: 8 }, { shape: 'hexagon', R: 4 }, { shape: 'diamond', n: 7 },
  { shape: 'circle', N: 10, K: 4 }, { shape: 'cross', W: 10, arm: 4 },
];
// what a level asks for, in turn (a few have only a score to reach)
const MIXES = [['water'], ['soil', 'water'], ['vine'], [], ['soil'], ['vine', 'water'], ['soil', 'water', 'vine'], ['water'], ['vine', 'soil'], []];
const made = new Map();

export const isEndless = n => n > LEVELS.length;

// the level's plan (fast: no playing yet). Its stars and final goals come from ready().
export function planLevel(n) {
  if (!isEndless(n)) return LEVELS[n - 1];
  if (made.has(n)) return made.get(n);
  const k = n - LEVELS.length, R = new Rng(n * 2654435761), hard = Math.min(1, k / 120);   // hard: 0 at level 31, 1 by level 150
  const board = { ...BOARDS[(k - 1) % BOARDS.length] }, mix = MIXES[(k - 1 + Math.floor((k - 1) / MIXES.length) * 3) % MIXES.length];
  const big = board.shape === 'square' || board.shape === 'cross';
  const lv = {
    n, endless: true, seed: n, board, seasons: true,   // endless gardens always have Four Seasons
    colors: board.shape === 'hexagon' ? 6 : (R.next() < 0.35 + hard * 0.4 ? 6 : 5),
    moves: Math.max(22, 28 - Math.floor(k / 20) - R.int(3)),
    goals: {}, plan: {},
  };
  if (mix.includes('water')) { lv.plan.water = Math.round((12 + R.int(4)) * (1 + hard * 0.5)); lv.drop = 0.14; lv.can = 7 }
  if (mix.includes('soil')) { lv.soil = (big ? 14 : 12) + R.int(3); lv.plan.soil = Math.min(lv.soil, Math.round((9 + R.int(3)) * (1 + hard * 0.4))) }
  if (mix.includes('vine')) { lv.vines = Math.min(6, 3 + R.int(2) + Math.round(hard * 2)); lv.goals.vine = 'all' }
  Object.assign(lv.goals, lv.plan);
  if (!Object.keys(lv.goals).length) delete lv.goals;
  made.set(n, lv);
  return lv;
}

// a pretend player who swaps at random, with the star targets off, so we can see what a level is like to play
function tryOut(lv, seed) {
  const g = new Game({ ...lv, stars: [0, 1e9, 2e9] }, { seed });
  while (!g.over && g.moves > 0) { const ms = g.validMoves(false); if (!ms.length) break; const m = ms[Math.floor(g.r() * ms.length)]; g.swap(m.a, m.b) }
  return { score: g.score, goals: g.goalsDone(), ok: { water: g.got.water >= g.goal.water, soil: g.got.soil >= g.goal.soil, vine: g.got.vine >= g.goal.vine } };
}
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))] };
const r100 = x => Math.max(100, Math.round(x / 100) * 100);
export const RUNS = 12;

// make the level ready to play: lower its goals until most pretend players can reach them (a little fewer as levels go on),
// then set its 1, 2 and 3 star scores from how they scored. The answer is saved, so this happens once per level.
export function ready(n, cache) { const it = steps(n, cache); let r; do r = it.next(); while (!r.done); return r.value }
export async function readySoon(n, cache) {   // the same, a little at a time, so the page never freezes
  const it = steps(n, cache); let r;
  while (!(r = it.next()).done) await new Promise(res => setTimeout(res, 0));
  return r.value;
}
function* steps(n, cache) {
  const lv = planLevel(n);
  if (lv.stars) return lv;
  const key = 'v2:' + n, saved = cache && cache.get(key);
  if (saved) { Object.assign(lv, saved); return lv }
  const k = n - LEVELS.length, want = Math.max(0.55, 0.8 - k * 0.002);   // how many pretend players must finish the goals
  let res;
  for (let tries = 0; ; tries++) {
    res = [];
    for (let i = 0; i < RUNS; i++) { res.push(tryOut(lv, 7000 + n * 31 + i)); yield }
    const pass = res.filter(r => r.goals).length / RUNS;
    if (pass >= want || tries >= 6 || !lv.goals) break;
    // make the goal that held them back most a little easier
    const miss = ['water', 'soil', 'vine'].filter(g => lv.goals[g]).map(g => [g, res.filter(r => !r.ok[g]).length]).sort((a, b) => b[1] - a[1]);
    for (const [g, m] of miss) {
      if (m < RUNS * (1 - want) * 0.5) continue;
      if (g === 'vine') { if (lv.vines > 2) lv.vines-- }   // at least two Twistvines stay
      else lv.goals[g] = Math.max(5, Math.round(lv.goals[g] * 0.85));
    }
    if (lv.goals.soil && lv.soil > lv.goals.soil + 4) lv.soil = lv.goals.soil + 4;
  }
  const sc = res.filter(r => r.goals).map(r => r.score), all = res.map(r => r.score), s = sc.length >= 3 ? sc : all;
  lv.stars = lv.goals
    ? [r100(pct(all, 0.3) * 0.6), r100(pct(s, 0.7)), r100(Math.max(pct(s, 0.7) * 1.3, pct(s, 0.95)))]
    : [r100(pct(all, 0.3)), r100(pct(all, 0.8)), r100(Math.max(pct(all, 0.8) * 1.3, pct(all, 0.95)))];
  if (lv.stars[1] <= lv.stars[0]) lv.stars[1] = lv.stars[0] + 500;
  if (lv.stars[2] <= lv.stars[1]) lv.stars[2] = lv.stars[1] + 800;
  if (cache) cache.set(key, { goals: lv.goals, vines: lv.vines, soil: lv.soil, stars: lv.stars });
  return lv;
}
