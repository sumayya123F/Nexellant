// Rule tests for PetalPop's engine: node tools/petalpop-test.mjs
import { Game, buildBoard, within } from '../games/petalpop/engine.js';
import { LEVELS } from '../games/petalpop/levels.js';
import { planLevel, ready, isEndless } from '../games/petalpop/endless.js';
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


// Seeds from the Workshop: planting turns a plain flower into a special flower, costs no move, and is refused on specials and Twistvines.
{
  const g = sq(5, 5, { '1,1': 'r', '2,2': 'oT' }, { vines: 0 });
  const i = g.at(1, 1), moves = g.moves, sp = g.at(2, 2);
  const r = g.plant(i, 'sun');
  ok(r && g.p[i].sp === 'sun' && g.p[i].c === -1 && g.moves === moves, 'a Sun Blossom seed grows on a plain flower without using a move');
  ok(!g.plant(sp, 'breeze'), 'a seed cannot grow on a flower that is already special');
  ok(!g.plant(g.at(0, 0), 'nope'), 'only the five special flowers can be planted');
  const b = sq(5, 5); const j = b.at(3, 3); b.plant(j, 'breeze');
  ok(b.p[j].sp === 'breeze' && b.p[j].c >= 0 && b.G.lineOf[j].some(l => b.G.lines[l].axis === b.p[j].ax), 'a Breeze Bloom seed keeps its colour and points along a real line');
  const m = b.validMoves(false).length; ok(m >= 0, 'the board still works after planting');
  const s2 = sq(5, 5); const k = s2.at(2, 2); s2.plant(k, 'sun');
  const nb = s2.G.nb[k][0], res = s2.swap(k, nb);
  ok(res.ok && res.steps[0].fx.some(f => f.sp === 'sun'), 'a planted Sun Blossom works when swapped');
  const v = new Game(LEVELS[10], { seed: 5 }), vi = v.vine.findIndex(x => x >= 0);
  ok(vi >= 0 && !v.canPlant(vi), 'seeds cannot grow on a Twistvine');
}

// Endless levels: they never run out, are the same every time, mix every board shape and goal, and get slowly harder.
{
  ok(!isEndless(30) && isEndless(31) && planLevel(30) === LEVELS[29], 'levels 1 to 30 are the garden levels');
  const shapes = new Set(), goals = new Set();
  for (let n = 31; n < 61; n++) { const lv = planLevel(n); shapes.add(lv.board.shape); Object.keys(lv.goals || { none: 1 }).forEach(k => goals.add(k)) }
  ok(shapes.size === 5, 'endless levels use all five board shapes', [...shapes]);
  ok(['water', 'soil', 'vine', 'none'].every(k => goals.has(k)), 'endless levels mix every goal, and some are score only', [...goals]);
  ok(planLevel(1000).n === 1000 && planLevel(1000).board, 'level 1000 exists');
  const a = ready(36), a2 = JSON.stringify(a);
  ok(a.stars && a.stars[0] < a.stars[1] && a.stars[1] < a.stars[2], 'an endless level gets fair 1, 2 and 3 star scores', a.stars);
  const mem = new Map(), cache = { get: k => mem.get(k), set: (k, v) => mem.set(k, JSON.parse(JSON.stringify(v))) };
  ready(44, cache); ok(mem.size === 1, 'an endless level is measured once, then remembered');
  ok(planLevel(31).moves >= planLevel(200).moves, 'later levels give no more moves than early ones');
  const g = new Game(a, { seed: 1 }); ok(g.G.cells.length > 30 && g.validMoves(true).length, 'an endless level can be played', a2.slice(0, 80));
}

// Four Seasons (P1): the season changes every 10 moves; spring buds, summer drying, autumn leaves, winter ice.
{
  const plain = new Game(LEVELS[0], { seed: 1 });
  ok(!plain.seasons && plain.season === null && !plain.p.some(x => x.bud || x.leaf || x.ice), 'garden levels have no seasons unless asked');
  ok(planLevel(31).seasons && planLevel(77).seasons, 'endless levels always have Four Seasons');
  const sp = new Game(LEVELS[0], { seed: 2, seasons: true, season0: 0 });
  ok(sp.season === 'spring' && sp.p.filter(x => x.bud).length === 3 && sp.onset.buds.length === 3, 'spring puts buds on 3 flowers');
  ok(new Game(LEVELS[0], { seed: 2, seasons: true, season0: 2 }).p.filter(x => x.leaf).length >= 3, 'autumn covers some flowers with leaves');
  const w = new Game(LEVELS[0], { seed: 2, seasons: true, season0: 3 }), iced = w.p.map((x, i) => i).filter(i => w.p[i].ice);
  ok(iced.length >= 4 && iced.every(i => w.G.lineOf[i].some(l => iced.every(j => w.G.lines[l].cells.includes(j)))), 'winter freezes flowers along one row', iced.length);
  ok(new Game(LEVELS[0], { seed: 2, seasons: true, season0: 3 }).validMoves(true).length > 0, 'a frozen board still has a move');
  // turning: every 10 moves, in order
  const t = new Game(LEVELS[0], { seed: 4, seasons: true, season0: 0 }), seen = [t.season];
  for (let k = 0; k < 16 && !t.over; k++) { const m = t.validMoves(true)[0]; const r = t.swap(m.a, m.b); if (r.season) seen.push(r.season.season) }
  ok(seen.join() === 'spring,summer' && t.seasonLeft() === 4, 'the season changes after 10 moves, in order', seen.join() + ' ' + t.seasonLeft());
  const t2 = new Game({ ...LEVELS[0], moves: 50 }, { seed: 4, seasons: true, season0: 3 }); t2.used = 9;
  const m2 = t2.validMoves(true)[0], r2 = t2.swap(m2.a, m2.b);
  ok(r2.season && r2.season.season === 'spring' && !t2.p.some(x => x && x.ice) && r2.season.melt.length > 0, 'winter turns to spring and the leftover ice melts');
  // leaves: no swapping, a match next to it blows it away
  const g = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': 'y', '2,1': 'r' }), L32 = g.at(3, 2);
  g.p[L32].leaf = true;
  ok(!g.swap(L32, g.at(3, 1)).ok && g.swap(L32, g.at(3, 1)).why === 'leaf', 'a flower under a leaf cannot be swapped');
  ok(!g.validMoves(false).some(m => m.a === L32 || m.b === L32), 'hints never suggest swapping a covered flower');
  ok(!g.canPlant(L32), 'seeds cannot grow under a leaf');
  const id = g.p[L32].id, r = g.swap(g.at(2, 1), g.at(2, 2));
  ok(r.ok && r.steps[0].leaves.includes(L32) && !g.p.find(x => x && x.id === id).leaf, 'a match right next to a leaf blows it away');
  ok(r.steps[0].score >= 60 + 30, 'a blown leaf scores points', r.steps[0].score);
  // ice: no matching, no swapping, a match next to it thaws it
  const f = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': 'y', '2,1': 'r', '3,2': 'r' }), I32 = f.at(3, 2);
  f.p[I32].ice = true;
  ok(f.colourAt(I32) === -1, 'an icy flower does not match');
  ok(f.swap(I32, f.at(4, 2)).why === 'ice', 'an icy flower cannot be swapped');
  const fid = f.p[I32].id, fr = f.swap(f.at(2, 1), f.at(2, 2));
  ok(fr.ok && fr.steps[0].cleared.length === 3 && !fr.steps[0].made, 'ice keeps a four from forming: only three clear');
  ok(fr.steps[0].thaw.includes(I32) && !f.p.find(x => x && x.id === fid).ice, 'a match right next to ice thaws it');
  // spring buds: clear one and it opens into a Breeze Bloom
  const b = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': 'y', '2,1': 'r' }); b.p[b.at(0, 2)].bud = true;
  const br = b.swap(b.at(2, 1), b.at(2, 2)), bud = br.steps[0].buds[0];
  ok(bud && bud.i === b.at(0, 2) && bud.piece.sp === 'breeze' && bud.piece.c === 0, 'a cleared bud opens into a Breeze Bloom of its colour');
  ok(br.steps[0].fall.every(x => x.from !== b.at(0, 2) || x.id === bud.piece.id), 'the new Breeze Bloom stays where the bud was');
  // summer: one drop dries after each move (never the last two)
  const su = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': 'y', '2,1': 'r', '4,4': 'w*', '0,4': 'w*', '4,0': 'o*', '0,0': 'o*' }, { seasons: true, season0: 1 });
  const before = su.p.filter(x => x.drop).length, sr = su.swap(su.at(2, 1), su.at(2, 2));
  const dp = su.p.find(x => x.id === sr.dried[0]);
  ok(su.season === 'summer' && before === 4 && sr.dried.length === 1 && dp && !dp.drop, 'summer: the sun dries one water drop each move', before);
  const su2 = sq(5, 5, { '0,2': 'r', '1,2': 'r', '2,2': 'y', '2,1': 'r', '4,4': 'w*', '0,4': 'w*' }, { seasons: true, season0: 1 });
  ok(su2.swap(su2.at(2, 1), su2.at(2, 2)).dried.length === 0, 'summer never dries the last two drops');
  const c = sp.clone(); ok(c.p.filter(x => x.bud).length === 3 && c.season === 'spring', 'a copied board keeps its season and buds');
  // a long seasons game never breaks
  let bad = 0;
  for (let n = 31; n < 36; n++) { const lv = ready(n), G = new Game({ ...lv, moves: 45 }, { seed: n });
    while (!G.over && G.moves > 0) { const ms = G.validMoves(false); if (!ms.length) { bad++; break } const m = ms[Math.floor(G.r() * ms.length)]; if (!G.swap(m.a, m.b).ok || G.p.some((x, i) => G.free(i) && !x)) { bad++; break } } }
  ok(bad === 0, 'long games through all four seasons always keep a full board and a move');
}

console.log(`${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
