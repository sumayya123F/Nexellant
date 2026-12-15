// Plays every PetalPop level with simulated players to check the moves and star scores are fair: node tools/petalpop-calibrate.mjs
import { Game } from '../games/petalpop/engine.js';
import { LEVELS } from '../games/petalpop/levels.js';
const RUNS = +(process.argv[2] || 30);
function play(lv, seed, smart) {
  const g = new Game({ ...lv, stars: [0, 1e9, 2e9] }, { seed });   // star targets off: play every move, measure the score
  const goalsAt = [];
  while (!g.over || !g.over.win && g.moves > 0) {
    if (g.over) break;
    const ms = g.validMoves(false); if (!ms.length) break;
    let pick = ms[Math.floor(g.r() * ms.length)];
    if (smart) {
      let best = -1;
      for (const m of ms) {
        const c = g.clone(); c.L = { ...c.L, stars: [1e12, 2e12, 3e12] }; const before = c.score, got = { ...c.got };
        c.swap(m.a, m.b);
        const v = c.score - before + 300 * (Math.min(c.got.water, c.goal.water) - Math.min(got.water, c.goal.water)) + 300 * (Math.min(c.got.soil, c.goal.soil) - Math.min(got.soil, c.goal.soil)) + 500 * (c.got.vine - got.vine) + 80 * c.vine.reduce((a, v, i) => a + Math.max(0, v), 0) + Math.random() * 30;
        if (v > best) { best = v; pick = m }
      }
    }
    g.swap(pick.a, pick.b);
  }
  return { score: g.score, goals: g.goalsDone(), moves: g.moves };
}
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))] };
for (const lv of LEVELS) {
  const R = {};
  for (const who of ['casual', 'smart']) {
    const res = Array.from({ length: RUNS }, (_, i) => play(lv, 1000 + i, who === 'smart'));
    const passed = res.filter(r => r.goals);
    R[who] = { goals: passed.length / RUNS, p30: pct(res.map(r => r.score), .3), p50: pct(res.map(r => r.score), .5), p80: pct(res.map(r => r.score), .8) };
    R[who].win = res.filter(r => r.goals && r.score >= lv.stars[0]).length / RUNS;
    R[who].s3 = res.filter(r => r.goals && r.score >= lv.stars[2]).length / RUNS;
  }
  const goal = !!lv.goals, r100 = x => Math.max(100, Math.round(x / 100) * 100);
  const sug = goal ? [r100(R.casual.p30 * .6), r100(R.casual.p80), r100(Math.max(R.casual.p80 * 1.25, R.smart.p50))] : [r100(R.casual.p30), r100(R.casual.p80), r100(Math.max(R.casual.p80 * 1.3, (R.casual.p80 + R.smart.p30) / 2))];
  if (process.argv[3] === 'suggest') { console.log(JSON.stringify(sug)); continue }
  console.log(String(lv.n).padStart(2), lv.board.shape.padEnd(8), JSON.stringify(lv.goals || {}).padEnd(36), 'casual goals', R.casual.goals.toFixed(2), 'win', R.casual.win.toFixed(2), 'p30/50/80', R.casual.p30, R.casual.p50, R.casual.p80, '| smart goals', R.smart.goals.toFixed(2), 'win', R.smart.win.toFixed(2), '3*', R.smart.s3.toFixed(2), 'p30/50/80', R.smart.p30, R.smart.p50, R.smart.p80);
}
