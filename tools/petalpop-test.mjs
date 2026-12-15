// Rule tests for PetalPop's engine: node tools/petalpop-test.mjs
import { Game, buildBoard, within } from '../games/petalpop/engine.js';
import { LEVELS } from '../games/petalpop/levels.js';
import { DEMOS, sceneGame, sceneSwap, sceneShows } from '../games/petalpop/demos.js';

let fails = 0, passes = 0;
const ok = (cond, name, extra = '') => { if (cond) passes++; else { fails++; console.log('FAIL', name, extra) } };
const L = (board, extra = {}) => ({ board, colors: 6, moves: 20, stars: [100000, 200000, 300000], ...extra });

// A square board W wide: checkerboard of o and w (no matches anywhere) with some cells replaced.
function sq(W, H, set = {}, extra = {}) {
  const G = buildBoard({ shape: 'square', w: W, h: H });
  const t = G.cells.map(c => set[c.gx + ',' + c.gy] || ((c.gx + c.gy) % 2 ? 'w' : 'o'));
  const g = new Game(L({ shape: 'square', w: W, h: H }, extra), { seed: 3, layout: t });
  g.at = (x, y) => G.cells.findIndex(c => c.gx === x && c.gy === y);
  return g;
}
const ids = g => g.p.map(x => x && x.id).join(',');

// ---- swaps ----
{ const g = sq(5, 5); const before = ids(g), m = g.moves;
  const r = g.swap(g.at(0, 0), g.at(1, 0));
  ok(!r.ok && r.why === 'nomatch', 'invalid swap is refused');
  ok(ids(g) === before, 'invalid swap: board restored exactly');
  ok(g.moves === m && g.score === 0, 'invalid swap: no move used, no score');
  ok(!g.swap(g.at(0, 0), g.at(2, 0)).ok, 'only neighbours can swap'); }
{ const g = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': 'y', '2,1': 'r' });
  const r = g.swap(g.at(2, 1), g.at(2, 2));
  ok(r.ok && g.moves === 19, 'valid swap uses one move');
  ok(r.steps[0].cleared.length === 3 && r.steps[0].pattern === 1 && !r.steps[0].made, 'three in a line clears, no special');
  ok(r.steps[0].score === 60 && g.score >= 60, 'three flowers score 3 x 20', r.steps[0].score);
  ok(g.p.every(Boolean), 'board refilled after the clear'); }

// ---- patterns ----
{ const g = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': 'y', '3,2': 'r', '2,1': 'r' });
  const s = g.swap(g.at(2, 1), g.at(2, 2)).steps[0];
  ok(s.pattern === 2 && s.made && s.made.piece.sp === 'breeze' && s.made.piece.c === 0 && s.made.piece.ax === 0, 'four in a line makes a Breeze Bloom along that line');
  ok(s.made.i === g.at(2, 2), 'the special appears where the flower was moved to'); }
{ const g = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': 'y', '3,2': 'r', '4,2': 'r', '2,1': 'r' });
  const s = g.swap(g.at(2, 1), g.at(2, 2)).steps[0];
  ok(s.pattern === 4 && s.made.piece.sp === 'sun' && s.made.piece.c === -1, 'five in a line makes a Sun Blossom (no colour)'); }
{ const g = sq(5, 5, { '2,0': 'r', '2,1': 'r', '0,2': 'r', '1,2': 'r', '2,2': 'y', '3,2': 'r' });
  const s = g.swap(g.at(2, 2), g.at(3, 2)).steps[0];
  ok(s.pattern === 3 && s.made.piece.sp === 'burst' && s.groups[0].cells.length === 5, 'L shape makes a Petal Burst', JSON.stringify(s.groups));
  ok(s.made.i === g.at(2, 2), 'L: special at the corner'); }
{
  const g2 = sq(5, 5, { '0,2': 'r', '1,2': 'y', '2,2': 'r', '1,3': 'r', '1,4': 'r', '1,1': 'r' });
  const s = g2.swap(g2.at(1, 1), g2.at(1, 2)).steps[0];
  ok(s.pattern === 3 && s.made.piece.sp === 'burst' && s.groups[0].cells.length === 5, 'T shape makes a Petal Burst', JSON.stringify(s.groups)); }
{ // one swap makes two fours at once: only one special flower, one pattern bonus
  const g = sq(5, 5, { '0,1': 'y', '1,1': 'y', '2,1': 'r', '3,1': 'y', '0,2': 'r', '1,2': 'r', '2,2': 'y', '3,2': 'r' });
  const s = g.swap(g.at(2, 1), g.at(2, 2)).steps[0];
  ok(s.groups.length === 2 && s.groups.every(x => x.str === 2), 'two fours at once are both found');
  ok(s.made && s.score === 8 * 20 + 60, 'only the strongest pattern counts: one special, one bonus', s.score);
  ok(g.p.filter(x => x && x.sp).length >= 1 && s.cleared.length === 8, 'all eight flowers clear'); }
{ // a four and an L at once: the L (stronger) wins
  const g = sq(6, 6, { '2,0': 'r', '2,1': 'r', '0,2': 'r', '1,2': 'r', '2,2': 'y', '3,2': 'r', '3,1': 'y', '3,3': 'y', '3,4': 'y' });
  const s = g.swap(g.at(2, 2), g.at(3, 2)).steps[0];
  ok(s.groups.length === 2 && s.made.piece.sp === 'burst', 'four plus L at once: only the Petal Burst is made', JSON.stringify(s.groups.map(x => x.str))); }

// ---- special flowers ----
{ const g = sq(5, 5, { '0,2': 'rB0', '1,2': 'r', '2,2': 'y', '2,1': 'r' });
  const s = g.swap(g.at(2, 1), g.at(2, 2)).steps[0];
  const row = [0, 1, 2, 3, 4].map(x => g.at(x, 2));
  ok(s.fx.some(f => f.sp === 'breeze') && row.every(c => s.cleared.some(x => x.i === c)), 'Breeze Bloom clears its whole line'); }
{ const g = sq(5, 5, { '0,2': 'r', '1,2': 'y', '2,2': 'rT', '1,1': 'r' });
  const s = g.swap(g.at(1, 1), g.at(1, 2)).steps[0];
  ok(s.fx.some(f => f.sp === 'burst') && s.cleared.length === 13, 'Petal Burst clears everything within two steps', s.cleared.length); }
{ const g = sq(5, 5, { '2,2': 'S', '2,1': 'y', '0,0': 'y', '4,4': 'y', '4,0': 'y' });
  const s = g.swap(g.at(2, 2), g.at(2, 1)).steps[0];
  ok(g.moves === 19 && s.fx[0].sp === 'sun' && s.fx[0].c === 1 && s.cleared.length === 5, 'Sun Blossom swapped with yellow clears every yellow', s.cleared.length); }
{ // Breeze hit by a Sun Blossom goes off too (chain)
  const g = sq(5, 5, { '2,2': 'S', '2,1': 'y', '0,4': 'yB0' });
  const s = g.swap(g.at(2, 2), g.at(2, 1)).steps[0];
  ok(s.fx.length === 2 && s.cleared.length >= 6, 'specials set each other off'); }

// ---- water, soil, Pink Lotus, Water Lily ----
{ const g = sq(5, 5, { '0,2': 'r*', '1,2': 'r#', '2,2': 'y', '2,1': 'r', '4,4': 'o#' });
  const s = g.swap(g.at(2, 1), g.at(2, 2)).steps[0];
  ok(g.got.water === 1 && s.drops.length === 1, 'a matched flower\'s water drop is collected automatically');
  ok(g.got.soil === 1 && s.soil.length === 1 && g.soil[g.at(4, 4)], 'soil under a match is collected, other soil stays'); }
{ const g = sq(5, 5, { '0,2': 'r*#', '1,2': 'r', '2,2': 'y', '2,1': 'r' });
  const s = g.swap(g.at(2, 1), g.at(2, 2)).steps[0];
  ok(s.grow.length === 1 && g.p[g.at(0, 2)].sp === 'lotus', 'a water drop on soil grows a Pink Lotus'); }
{ const g = sq(5, 5, { '2,2': 'L', '2,1': 'y', '0,0': 'o*', '2,3': 'w*', '4,4': 'o*' });
  const keep = g.p[g.at(0, 0)].id, far = g.p[g.at(4, 4)].id;
  const s = g.swap(g.at(2, 2), g.at(2, 1)).steps[0];   // the lotus moves to (2,1) and blooms there
  const near = within(g.G, g.at(2, 1), 2);
  ok(s.fx[0].sp === 'lotus' && near.every(c => s.cleared.some(x => x.i === c)) && s.cleared.length === near.length, 'Lotus Bloom clears the flowers nearby (two steps)');
  ok(s.dropsOnly.length === 1 && g.p.some(x => x && x.id === keep && !x.drop), 'Lotus Bloom collects drops a little further out without clearing them');
  ok(g.p.find(x => x && x.id === far).drop, 'drops far from the Lotus stay'); }
{ const g = sq(5, 5, { '2,2': 'W', '2,1': 'y', '0,0': 'o*', '4,4': 'o*', '0,4': 'w*', '4,0': 'w*' });
  const s = g.swap(g.at(2, 2), g.at(2, 1)).steps[0];
  ok(s.fx[0].sp === 'lily' && s.dropsOnly.length === 4 && s.cleared.length === 1 && g.got.water === 4, 'Water Lily collects every drop on the board and clears nothing else'); }
{ const g = sq(5, 5, { '0,2': 'r*', '1,2': 'r*', '2,2': 'y', '2,1': 'r*' }, { can: 3 });
  const s = g.swap(g.at(2, 1), g.at(2, 2)).steps[0];
  ok(s.lily.length === 1 && g.p.some(x => x && x.sp === 'lily'), 'a full watering can grows a Water Lily'); }

// ---- Twistvine ----
{ const pieces = { '3,1': 'r', '3,2': 'y', '3,3': 'r', '2,2': 'r' };
  const g = sq(5, 5, { ...pieces, '4,2': '~' }, { goals: { vine: 1 }, stars: [10, 1e6, 2e6] });
  const vi = g.at(4, 2);
  ok(g.vine[vi] === 0 && !g.p[vi], 'Twistvine sits on its cell');
  const reset = extra => { const v = [...g.vine]; const s = [...g.soil]; const G = g.G; g.setLayout(G.cells.map(c => ({ ...pieces, ...extra })[c.gx + ',' + c.gy] || ((c.gx + c.gy) % 2 ? 'w' : 'o'))); g.vine = v; g.soil = s; g.p[vi] = null };
  g.setLayout(g.G.cells.map(c => ({ '0,1': 'r', '0,2': 'y', '0,3': 'r', '1,2': 'r', '4,2': '~' })[c.gx + ',' + c.gy] || ((c.gx + c.gy) % 2 ? 'w' : 'o')));
  g.swap(g.at(0, 2), g.at(1, 2));
  ok(g.vine[vi] === 0, 'a match far from the Twistvine does not count');
  reset(); let r = g.swap(g.at(2, 2), g.at(3, 2));
  ok(r.steps[0].vines[0].n === 1 && !r.steps[0].vines[0].gone, 'one nearby match: 1 of 3, still there');
  g.vine[vi] = 1; reset(); r = g.swap(g.at(2, 2), g.at(3, 2));
  ok(r.steps[0].vines[0].n === 2 && !r.steps[0].vines[0].gone && (g.vine[vi] === 2 || g.vine[vi] === -1), 'two nearby matches: 2 of 3');
  g.vine[vi] = 2; g.got.vine = 0; g.over = null; reset(); r = g.swap(g.at(2, 2), g.at(3, 2));
  ok(g.vine[vi] === -1 && g.got.vine === 1 && r.steps[0].vines[0].gone, 'the third nearby match removes the Twistvine');
  ok(r.end && r.end.win, 'clearing the last Twistvine completes a Twistvine goal'); }
{ const g = sq(5, 5, { '2,2': '~', '0,3': 'r', '1,3': 'r', '2,3': 'y', '2,4': 'r' });
  const above = g.p[g.at(2, 1)].id;
  g.swap(g.at(2, 3), g.at(2, 4));
  ok(g.p[g.at(2, 3)] && g.p[g.at(2, 3)].id === above, 'flowers fall past a Twistvine');
  const g2 = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': '~', '3,2': 'r' });
  ok(!g2.findRuns().length, 'a Twistvine breaks a line'); }

// ---- board shapes ----
function threeColour(shape, b, colourOf) {
  const G = buildBoard(b); return { G, t: G.cells.map(c => 'owv'[colourOf(c)]) };
}
function lineTest(name, b, colourOf, pickLine) {
  const { G, t } = threeColour(name, b, colourOf);
  const g0 = new Game(L(b), { seed: 1, layout: t });
  ok(!g0.findRuns().length, name + ': colouring has no matches');
  for (let axis = 0; axis < G.axes; axis++) {
    let done = false;
    for (const Ln of G.lines.filter(l => l.axis === axis && l.cells.length >= 3)) {
      for (let s = 0; s + 2 < Ln.cells.length && !done; s++) {
        const [c1, c2, c3] = Ln.cells.slice(s, s + 3);
        for (const n of G.nb[c3]) {
          if (Ln.cells.includes(n)) continue;
          const tt = [...t]; tt[c1] = 'r'; tt[c2] = 'r'; tt[c3] = 'y'; tt[n] = 'r';
          const g = new Game(L(b), { seed: 1, layout: tt });
          if (g.findRuns().length) continue;
          const r = g.swap(c3, n);
          if (r.ok && r.steps[0].groups[0].runs.length === 1) {
            const run = r.steps[0].groups[0].runs[0];
            ok(run.length === 3 && [c1, c2, c3].every(c => run.includes(c)), `${name}: match along direction ${axis}`);
            done = true; break;
          }
        }
      }
      if (done) break;
    }
    ok(done, `${name}: found a test for direction ${axis}`);
  }
  return G;
}
{ const G = lineTest('hexagon', { shape: 'hexagon', R: 2 }, c => ((c.q - c.r) % 3 + 3) % 3);
  ok(G.nb.some(n => n.length === 6) && G.axes === 3, 'hexagon: six neighbours, three lines (six directions)');
  ok(G.cols.every(col => col.cells.every((c, i) => !i || G.cells[c].y < G.cells[col.cells[i - 1]].y)), 'hexagon: flowers fall straight down'); }
{ const G = lineTest('diamond', { shape: 'diamond', n: 5 }, c => (c.i + c.j) % 2);
  const l0 = G.lines.find(l => l.axis === 0), a = G.cells[l0.cells[0]], b = G.cells[l0.cells[1]];
  ok(Math.abs(Math.abs(b.x - a.x) - Math.abs(b.y - a.y)) < 1e-9 && b.x !== a.x, 'diamond: lines run diagonally on screen'); }
{ const G = lineTest('circle', { shape: 'circle', N: 10, K: 3 }, c => (c.k + c.s) % 2);
  ok(G.lines.some(l => l.loop) && G.nb.every(n => n.length >= 3), 'circle: rings wrap around');
  // a match across the top of the ring (sectors 9, 0, 1)
  const t = G.cells.map(c => 'ow'[(c.k + c.s) % 2]); const id = (k, s) => k * 10 + s;
  t[id(0, 9)] = 'r'; t[id(0, 0)] = 'r'; t[id(0, 1)] = 'y'; t[id(1, 1)] = 'r';
  const g = new Game(L({ shape: 'circle', N: 10, K: 3 }), { seed: 1, layout: t });
  const r = g.swap(id(0, 1), id(1, 1));
  ok(r.ok && [id(0, 9), id(0, 0), id(0, 1)].every(c => r.steps[0].cleared.some(x => x.i === c)), 'circle: a match wraps around the ring');
  const outer = r.steps[0].fall.find(f => f.to === id(0, 1));
  ok(outer && G.cells[outer.from].k > 0, 'circle: flowers settle toward the centre, new ones come from outside'); }
{ const G = lineTest('cross', { shape: 'cross', W: 9, arm: 3 }, c => (c.gx + c.gy) % 2);
  ok(G.cells.length === 45 && !G.cells.some(c => c.gx < 3 && c.gy < 3), 'cross: no cells in the corners');
  ok(G.lines.filter(l => l.axis === 0 && l.cells.length === 3).length === 6, 'cross: rows in the arms are three wide'); }
lineTest('square', { shape: 'square', w: 6 }, c => (c.gx + c.gy) % 2);
for (const b of [{ shape: 'square', w: 8 }, { shape: 'hexagon', R: 4 }, { shape: 'diamond', n: 7 }, { shape: 'circle', N: 10, K: 4 }, { shape: 'cross', W: 10, arm: 4 }]) {
  const g = new Game(L(b, { colors: 5 }), { seed: 9 });
  ok(!g.findRuns().length && g.findMove(), b.shape + ': a new board has no matches and at least one move');
}

// ---- end of a level, stars ----
{ const g = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': 'y', '2,1': 'r' }, { moves: 1, stars: [50, 100, 1e6] });
  const r = g.swap(g.at(2, 1), g.at(2, 2));
  ok(r.end && r.end.win && r.end.stars >= 1, 'out of moves with the target score: win with stars'); }
{ const g = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': 'y', '2,1': 'r' }, { moves: 1, stars: [1e6, 2e6, 3e6] });
  const r = g.swap(g.at(2, 1), g.at(2, 2));
  ok(r.end && !r.end.win, 'out of moves below the target: level not passed'); }
{ const g = sq(5, 5, { '0,2': 'r*', '1,2': 'r', '2,2': 'y', '2,1': 'r' }, { moves: 9, goals: { water: 1 }, stars: [10, 1e6, 2e6] });
  const r = g.swap(g.at(2, 1), g.at(2, 2));
  ok(r.end && r.end.win && r.end.bonus === 8 * 60, 'goals done early: level ends, moves left become bonus points'); }

// ---- the level list ----
ok(LEVELS.length >= 25, 'there are many levels', LEVELS.length);
const firstOf = {}; LEVELS.forEach((lv, i) => { if (!(lv.board.shape in firstOf)) firstOf[lv.board.shape] = i });
ok(['square', 'hexagon', 'diamond', 'circle', 'cross'].every(s => s in firstOf), 'all five shapes appear', JSON.stringify(firstOf));
ok(firstOf.square === 0 && Object.values(firstOf).sort((a, b) => a - b).join() === Object.values(firstOf).join(), 'shapes arrive one at a time');
for (const [i, lv] of LEVELS.entries()) {
  const g = new Game(lv, { seed: i + 1 });
  ok(g.findMove() && !g.findRuns().length, `level ${i + 1} starts playable`);
  ok(lv.stars[0] < lv.stars[1] && lv.stars[1] < lv.stars[2], `level ${i + 1} star scores rise`);
  ok(g.got.soil + g.soil.filter(Boolean).length >= g.goal.soil, `level ${i + 1} has enough soil`);
}

// ---- every demonstration shows what it says ----
for (const D of Object.values(DEMOS)) {
  let g = null;
  D.scenes.forEach((sc, i) => {
    g = sceneGame(Game, D, sc, g);
    ok(!g.findRuns().length, `demo ${D.key} scene ${i + 1}: board starts without matches`);
    const pair = sceneSwap(D, sc, g);
    const r = pair ? g.swap(...pair) : { ok: false };
    ok(sceneShows(sc.expect, r, g), `demo ${D.key} scene ${i + 1} shows ${sc.expect}`, JSON.stringify(r.steps && r.steps[0] && { fx: r.steps[0].fx.map(f => f.sp), made: r.steps[0].made, v: r.steps[0].vines }));
  });
}
const introKeys = LEVELS.flatMap(l => l.intro || []);
ok(introKeys.every(k => DEMOS[k]) && Object.keys(DEMOS).every(k => introKeys.includes(k)), 'every demo is shown when its mechanic first appears');

console.log(`${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
