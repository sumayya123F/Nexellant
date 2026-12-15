// Short demonstrations of each PetalPop mechanic. They run the real game rules on a small board: a ghost finger taps two
// flowers and the board does exactly what it would in a level. Square demos are 5 x 5; cells are given as "x,y".
// A value starting with + keeps the background flower and adds marks to it (+* a water drop, +# soil).
// tools/petalpop-test.mjs plays every demo to check it shows what its caption says.

const BG = (x, y) => 'owvb'[(x + 3 * y) % 4];   // background flowers that never line up by themselves
export function squareTokens(w, h, set = {}) {
  const t = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = set[x + ',' + y];
    t.push(v === undefined ? BG(x, y) : v[0] === '+' ? BG(x, y) + v.slice(1) : v);
  }
  return t;
}
const VINE = { '4,2': '~', '3,1': 'r', '3,2': 'y', '3,3': 'r', '2,2': 'r' };

export const DEMOS = {
  swap: {
    title: 'Tap, tap, bloom', scenes: [
      { text: 'Tap a flower, then tap a flower next to it. The two swap places.', layout: { '0,3': 'r', '1,3': 'r', '2,3': 'y', '2,2': 'r' }, swap: [2, 2, 2, 3], after: 'Three in a line bloom away, and new flowers drop in.', expect: 'match' },
      { text: 'If a swap makes no match, the flowers swap back. No move is used.', swap: [3, 0, 4, 0], expect: 'invalid' },
    ],
  },
  four: {
    title: 'Breeze Bloom', scenes: [
      { text: 'Match four in a line and a Breeze Bloom grows where you swapped.', layout: { '0,0': 'r', '1,0': 'r', '2,0': 'y', '3,0': 'r', '2,1': 'r', '1,1': 'r', '2,2': 'r' }, swap: [2, 1, 2, 0], expect: 'breeze' },
      { text: 'Match the Breeze Bloom again: a breeze clears its whole line.', swap: [1, 1, 2, 1], expect: 'fx:breeze' },
    ],
  },
  lt: {
    title: 'Petal Burst', scenes: [
      { text: 'Match in an L or a T shape to grow a Petal Burst.', layout: { '0,2': 'r', '1,2': 'r', '2,2': 'y', '3,2': 'r', '2,3': 'r', '2,4': 'r' }, swap: [3, 2, 2, 2], expect: 'burst' },
      { text: 'Match a Petal Burst and it clears every flower within two steps.', layout: { '0,2': 'r', '1,2': 'y', '2,2': 'rT', '1,1': 'r' }, swap: [1, 1, 1, 2], expect: 'fx:burst' },
    ],
  },
  five: {
    title: 'Sun Blossom', scenes: [
      { text: 'Five in a line grows a Sun Blossom, the strongest special flower you can match.', layout: { '0,4': 'r', '1,4': 'r', '2,4': 'y', '3,4': 'r', '4,4': 'r', '2,3': 'r' }, swap: [2, 3, 2, 4], expect: 'sun' },
      { text: 'Swap it with any flower: every flower of that colour blooms away.', layout: { '2,2': 'S', '2,1': 'y', '0,0': 'y', '4,4': 'y', '0,4': 'y', '4,1': 'y' }, swap: [2, 2, 2, 1], expect: 'fx:sun' },
    ],
  },
  water: {
    title: 'Water drops', can: 3, scenes: [
      { text: 'Some flowers carry a water drop. Match them and the drops are collected for you.', layout: { '0,3': 'r*', '1,3': 'r*', '2,3': 'y', '2,2': 'r*' }, swap: [2, 2, 2, 3], after: 'Each drop fills the watering can. A full can grows a Water Lily.', expect: 'lily' },
    ],
  },
  lily: {
    title: 'Water Lily', scenes: [
      { text: 'Swap a Water Lily with a neighbour to collect every water drop on the board.', layout: { '2,2': 'W', '2,1': 'y', '0,0': '+*', '4,4': '+*', '0,4': '+*', '4,0': '+*', '3,2': '+*' }, swap: [2, 2, 2, 1], after: 'The flowers stay where they are. Only the drops are collected.', expect: 'fx:lily' },
    ],
  },
  soil: {
    title: 'Soil', scenes: [
      { text: 'Soil patches lie under some flowers. Match on top of them to plant them.', layout: { '0,3': 'r#', '1,3': 'r#', '2,3': 'y', '2,2': 'r', '4,1': '+#', '0,0': '+#' }, swap: [2, 2, 2, 3], after: 'Planted soil counts toward the level\'s soil goal.', expect: 'soil' },
    ],
  },
  lotus: {
    title: 'Pink Lotus', scenes: [
      { text: 'A water drop matched on soil grows the rare Pink Lotus.', layout: { '0,3': 'r*#', '1,3': 'r', '2,3': 'y', '2,2': 'r', '0,1': '+*', '3,0': '+*' }, swap: [2, 2, 2, 3], expect: 'lotus' },
      { text: 'Swap the Lotus: Lotus Bloom ripples out, clearing nearby flowers and collecting nearby drops.', swap: [0, 3, 0, 4], expect: 'fx:lotus' },
    ],
  },
  vine: {
    title: 'Twistvine', scenes: [
      { text: 'Twistvine holds a space. Make a match right next to it.', layout: VINE, swap: [2, 2, 3, 2], after: 'One nearby match: one bud opens. It needs three.', expect: 'vine:1' },
      { text: 'Two buds are open. The third nearby match frees the space.', layout: { ...VINE, '4,2': '~2' }, swap: [2, 2, 3, 2], after: 'Matches far from a Twistvine do not count.', expect: 'vine:gone' },
    ],
  },
  hexagon: {
    title: 'Hexagon board', board: { shape: 'hexagon', R: 2 }, scenes: [
      { text: 'Each hexagon has six neighbours, so flowers line up in three directions: up and down, and along both slants.', auto: 2, expect: 'match' },
      { text: 'Any of the six neighbours can be swapped.', auto: 1, expect: 'match' },
    ],
  },
  diamond: {
    title: 'Diamond board', board: { shape: 'diamond', n: 5 }, scenes: [
      { text: 'On a diamond board, lines run corner to corner. Flowers still fall straight down.', auto: 0, expect: 'match' },
      { text: 'Swap with the four flowers that share a side.', auto: 1, expect: 'match' },
    ],
  },
  circle: {
    title: 'Circle board', board: { shape: 'circle', N: 10, K: 3 }, scenes: [
      { text: 'On a circle, flowers match around a ring (rings wrap all the way round) or along a spoke.', auto: 0, expect: 'match' },
      { text: 'Flowers settle toward the centre, and new ones arrive from the outside.', auto: 1, expect: 'match' },
    ],
  },
  cross: {
    title: 'Cross board', board: { shape: 'cross', W: 7, arm: 3 }, scenes: [
      { text: 'A cross has four arms. Long lines only fit across the middle.', auto: 0, expect: 'match' },
      { text: 'Flowers in the side arms fall only as far as their arm goes.', auto: 1, expect: 'match' },
    ],
  },
};
for (const k in DEMOS) { DEMOS[k].key = k; if (!DEMOS[k].board) DEMOS[k].board = { shape: 'square', w: 5, h: 5 } }

// For the shape demos: a swap whose match lies along the given direction (picked from a seeded board).
export function axisMove(game, axis) {
  let fallback = null;
  for (const m of game.validMoves(false)) {
    const c = game.clone(); c.L = { ...c.L, stars: [1e12, 2e12, 3e12] };
    const r = c.swap(m.a, m.b); if (!r.ok) continue;
    const g = r.steps[0].groups;
    if (g.length === 1 && g[0].str === 1) { if (g[0].axes[0] === axis) return m; fallback = fallback || m }
  }
  return fallback;
}

// The game a scene plays on: a fresh board when the scene has a layout (or is the first), otherwise the board as it was left.
export function sceneGame(Game, D, scene, prev) {
  if (prev && !scene.layout) return prev;
  const L = { board: D.board, colors: 6, moves: 99, stars: [1e12, 2e12, 3e12], can: D.can || 0 };
  if (D.board.shape !== 'square') return new Game({ ...L, colors: 5 }, { seed: D.seed || 11 });
  return new Game(L, { seed: D.seed || 5, layout: squareTokens(D.board.w, D.board.h, scene.layout) });
}
export function sceneSwap(D, scene, game) {
  if (scene.auto !== undefined) { const m = axisMove(game, scene.auto); return m && [m.a, m.b] }
  const w = D.board.w, [x1, y1, x2, y2] = scene.swap;
  return [y1 * w + x1, y2 * w + x2];
}
// Does a scene's result show what its caption promises?
export function sceneShows(expect, r, game) {
  const s = r.ok && r.steps[0];
  if (expect === 'invalid') return !r.ok && r.why === 'nomatch';
  if (!s) return false;
  if (expect === 'match') return s.cleared.length >= 3;
  if (['breeze', 'burst', 'sun'].includes(expect)) return s.made && s.made.piece.sp === expect;
  if (expect.startsWith('fx:')) return s.fx.some(f => f.sp === expect.slice(3));
  if (expect === 'lily') return s.lily.length > 0;
  if (expect === 'lotus') return s.grow.length > 0;
  if (expect === 'soil') return s.soil.length > 0;
  if (expect === 'vine:1') return s.vines.length === 1 && s.vines[0].n === 1;
  if (expect === 'vine:gone') return s.vines.some(v => v.gone);
  return false;
}
