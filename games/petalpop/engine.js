// PetalPop engine: the five board shapes, flowers, matching, special flowers, water drops, soil and Twistvine.
// It draws nothing: the page animates the steps that swap() returns. Rules are tested by tools/petalpop-test.mjs.

export const COLORLESS = { sun: 1, lotus: 1, lily: 1 };   // special flowers with no colour: they act when swapped or hit
export const POINTS = { flower: 20, pattern: [0, 0, 60, 120, 200], drop: 40, soil: 60, vine: 150, lotus: 100, moveLeft: 60, leaf: 30, thaw: 40, bud: 50 };
export const SPECIALS = ['breeze', 'burst', 'sun', 'lotus', 'lily'];
const S3 = Math.sqrt(3);
// Four Seasons: on a seasons board the season changes every 10 moves.
// Spring: buds sit on a few flowers; clear one and it opens into a Breeze Bloom (and spring melts any ice left).
// Summer: one water drop dries up after each move. Autumn: leaves cover a few flowers: a covered flower can't be swapped
// until a match right next to it (or with it) blows the leaf away. Winter: one row freezes: icy flowers can't be swapped
// or matched until a match right next to them thaws them.
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_LEN = 10;

export class Rng {   // small seeded random numbers, so a level's soil and Twistvine sit in the same places every time
  constructor(seed) { this.s = (seed >>> 0) || 0x9e3779b9 }
  next() { let s = this.s; s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; this.s = s; return s / 4294967296 }
  int(n) { return Math.floor(this.next() * n) }
  clone() { return new Rng(this.s) }
}

// ---------- Boards ----------
// A board is a list of cells with centres (one unit = the distance between neighbouring flowers),
// the neighbours of each cell (who can swap with whom), the lines flowers match along (each with its direction, its "axis"),
// and the fall paths (bottom first) that flowers slide down when the cells under them empty.

function finish(G) {
  const N = G.cells.length;
  G.lineOf = G.cells.map(() => []);
  G.lines.forEach((L, li) => L.cells.forEach(c => G.lineOf[c].push(li)));
  G.colOf = new Array(N);
  G.cols.forEach((col, ci) => {
    col.cells.forEach(c => G.colOf[c] = ci);
    const t = G.cells[col.cells[col.cells.length - 1]];
    if (col.cells.length > 1) { const u = G.cells[col.cells[col.cells.length - 2]]; col.up = { x: t.x - u.x, y: t.y - u.y } }
    else if (G.shape === 'circle') { const d = Math.hypot(t.x, t.y); col.up = { x: t.x / d, y: t.y / d } }
    else col.up = { x: 0, y: -G.vstep };
  });
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of G.cells) { x0 = Math.min(x0, c.x); y0 = Math.min(y0, c.y); x1 = Math.max(x1, c.x); y1 = Math.max(y1, c.y) }
  const m = G.pad;
  G.box = { x: x0 - m, y: y0 - m, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
  return G;
}

function squareLattice(shape, W, H, keep) {
  const cells = [], at = new Map(), key = (x, y) => x * 1000 + y;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (keep(x, y)) { at.set(key(x, y), cells.length); cells.push({ x: x - (W - 1) / 2, y: y - (H - 1) / 2, tile: 'sq', gx: x, gy: y }) }
  const get = (x, y) => at.get(key(x, y));
  const nb = cells.map(c => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => get(c.gx + dx, c.gy + dy)).filter(v => v !== undefined));
  const lines = [];
  const scan = (axis, outer, inner, pos) => {
    for (let o = 0; o < outer; o++) {
      let cur = [];
      for (let i = 0; i <= inner; i++) {
        const id = i < inner ? get(...pos(o, i)) : undefined;
        if (id === undefined) { if (cur.length) lines.push({ axis, cells: cur }); cur = [] } else cur.push(id);
      }
    }
  };
  scan(0, H, W, (y, x) => [x, y]);   // rows: left to right
  scan(1, W, H, (x, y) => [x, y]);   // columns: top to bottom
  const cols = [];
  for (let x = 0; x < W; x++) { const cs = cells.map((c, i) => i).filter(i => cells[i].gx === x).sort((a, b) => cells[b].gy - cells[a].gy); if (cs.length) cols.push({ cells: cs }) }
  return finish({ shape, cells, nb, lines, cols, axes: 2, vstep: 1, pad: 0.56 });
}

function hexBoard(R) {   // flat-topped hexagons in a hexagon: six directions, three matching lines through every cell
  const a = 1 / S3, cells = [], at = new Map(), key = (q, r) => (q + 50) * 1000 + (r + 50);
  for (let q = -R; q <= R; q++) for (let r = Math.max(-R, -q - R); r <= Math.min(R, -q + R); r++) {
    at.set(key(q, r), cells.length); cells.push({ x: 1.5 * q * a, y: r + q / 2, tile: 'hex', q, r });
  }
  const get = (q, r) => at.get(key(q, r));
  const nb = cells.map(c => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]].map(([dq, dr]) => get(c.q + dq, c.r + dr)).filter(v => v !== undefined));
  const lines = [];
  for (let q = -R; q <= R; q++) lines.push({ axis: 0, cells: cells.map((c, i) => i).filter(i => cells[i].q === q).sort((x, y) => cells[x].r - cells[y].r) });
  for (let r = -R; r <= R; r++) lines.push({ axis: 1, cells: cells.map((c, i) => i).filter(i => cells[i].r === r).sort((x, y) => cells[x].q - cells[y].q) });
  for (let s = -R; s <= R; s++) lines.push({ axis: 2, cells: cells.map((c, i) => i).filter(i => -cells[i].q - cells[i].r === s).sort((x, y) => cells[x].q - cells[y].q) });
  const cols = [];
  for (let q = -R; q <= R; q++) cols.push({ cells: cells.map((c, i) => i).filter(i => cells[i].q === q).sort((x, y) => cells[y].r - cells[x].r) });
  return finish({ shape: 'hexagon', cells, nb, lines, cols, axes: 3, vstep: 1, pad: 0.62, hexR: a });
}

function diamondBoard(n) {   // a square lattice turned on its corner: lines run diagonally, flowers fall straight down
  const s = Math.SQRT1_2, cells = [], at = new Map(), key = (i, j) => i * 1000 + j;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { at.set(key(i, j), cells.length); cells.push({ x: (i - j) * s, y: (i + j - (n - 1)) * s, tile: 'dia', i, j }) }
  const get = (i, j) => at.get(key(i, j));
  const nb = cells.map(c => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([di, dj]) => get(c.i + di, c.j + dj)).filter(v => v !== undefined));
  const lines = [];
  for (let j = 0; j < n; j++) lines.push({ axis: 0, cells: cells.map((c, x) => x).filter(x => cells[x].j === j).sort((a, b) => cells[a].i - cells[b].i) });
  for (let i = 0; i < n; i++) lines.push({ axis: 1, cells: cells.map((c, x) => x).filter(x => cells[x].i === i).sort((a, b) => cells[a].j - cells[b].j) });
  const cols = [];
  for (let k = -(n - 1); k <= n - 1; k++) cols.push({ cells: cells.map((c, x) => x).filter(x => cells[x].i - cells[x].j === k).sort((a, b) => (cells[b].i + cells[b].j) - (cells[a].i + cells[a].j)) });
  return finish({ shape: 'diamond', cells, nb, lines, cols, axes: 2, vstep: 2 * s, pad: 0.75 });
}

function circleBoard(N, K, r0) {   // rings around a centre: match around a ring (it wraps) or along a spoke; flowers settle toward the centre
  const cells = [];
  for (let k = 0; k < K; k++) for (let s = 0; s < N; s++) {
    const th = -Math.PI / 2 + 2 * Math.PI * s / N, rad = r0 + k;
    cells.push({ x: Math.cos(th) * rad, y: Math.sin(th) * rad, tile: 'ring', k, s, th, rad });
  }
  const id = (k, s) => k * N + ((s % N) + N) % N;
  const nb = cells.map(c => { const a = [id(c.k, c.s + 1), id(c.k, c.s - 1)]; if (c.k > 0) a.push(id(c.k - 1, c.s)); if (c.k < K - 1) a.push(id(c.k + 1, c.s)); return a });
  const lines = [];
  for (let k = 0; k < K; k++) lines.push({ axis: 0, loop: true, cells: Array.from({ length: N }, (_, s) => id(k, s)) });
  for (let s = 0; s < N; s++) lines.push({ axis: 1, cells: Array.from({ length: K }, (_, k) => id(k, s)) });
  const cols = [];
  for (let s = 0; s < N; s++) cols.push({ cells: Array.from({ length: K }, (_, k) => id(k, s)) });   // inner ring first: it is the "bottom"
  return finish({ shape: 'circle', cells, nb, lines, cols, axes: 2, vstep: 1, pad: 0.56, ring: { N, K, r0 } });
}

export function buildBoard(b) {
  if (b.shape === 'hexagon') return hexBoard(b.R || 3);
  if (b.shape === 'diamond') return diamondBoard(b.n || 6);
  if (b.shape === 'circle') return circleBoard(b.N || 10, b.K || 3, b.r0 || 1.7);
  if (b.shape === 'cross') {
    const W = b.W || 9, arm = b.arm || 3, a = (W - arm) / 2;
    return squareLattice('cross', W, W, (x, y) => (x >= a && x < a + arm) || (y >= a && y < a + arm));
  }
  return squareLattice('square', b.w || 8, b.h || b.w || 8, () => true);
}

export function within(G, i, d) {   // the cells at most d steps from cell i
  const seen = new Map([[i, 0]]), q = [i];
  while (q.length) { const c = q.shift(), k = seen.get(c); if (k === d) continue; for (const n of G.nb[c]) if (!seen.has(n)) { seen.set(n, k + 1); q.push(n) } }
  return [...seen.keys()];
}

// ---------- A game in progress ----------
// p[cell] is the flower there: { id, c: colour (or -1), sp: special kind or null, ax: line direction of a Breeze Bloom, drop: carries a water drop }.
// soil[cell] is a soil patch under the flower; vine[cell] is -1, or the number of nearby matches a Twistvine has taken so far (0..2).

export class Game {
  constructor(L, opt = {}) {
    this.L = L; this.G = buildBoard(L.board);
    const N = this.G.cells.length;
    this.rnd = new Rng(opt.seed ?? Math.floor(Math.random() * 2 ** 32));
    this.n = L.colors || 5; this.moves = L.moves; this.score = 0; this.nextId = 1; this.over = null; this.bonus = 0;
    this.goal = { water: 0, soil: 0, vine: 0, ...(L.goals || {}) };
    this.got = { water: 0, soil: 0, vine: 0 };
    this.dropRate = L.drop || 0; this.canMax = L.can || 0; this.can = 0;
    this.soil = new Array(N).fill(false); this.vine = new Array(N).fill(-1);
    const lay = new Rng(L.seed || 7);
    const pick = (count, avoid) => {   // spread soil and vines evenly: never two side by side when it can be helped
      const out = [];
      const free = () => this.G.cells.map((c, i) => i).filter(i => !avoid(i) && !out.includes(i));
      while (out.length < count) {
        const f = free(); if (!f.length) break;
        const far = f.filter(i => !this.G.nb[i].some(n => out.includes(n)));
        const from = far.length ? far : f; out.push(from[lay.int(from.length)]);
      }
      return out;
    };
    (L.vineCells || pick(L.vines || 0, i => this.G.colOf[i] === undefined || this.G.cols[this.G.colOf[i]].cells.length < 3)).forEach(i => this.vine[i] = 0);
    (L.soilCells || pick(L.soil || 0, i => this.vine[i] >= 0)).forEach(i => this.soil[i] = true);
    if (this.goal.vine === 'all') this.goal.vine = this.vine.filter(v => v >= 0).length;
    this.p = new Array(N).fill(null);
    if (opt.layout) this.setLayout(opt.layout); else this.fill();
    this.seasons = !!(opt.seasons ?? L.seasons); this.si = -1; this.used = 0; this.onset = null;
    if (this.seasons) {
      const s0 = opt.season0 ?? L.season0 ?? ((L.n || 1) - 1);
      this.onset = this.turnSeason(((s0 % 4) + 4) % 4);
      if (!this.findMove()) this.shuffle();
    }
  }
  get season() { return this.seasons ? SEASONS[this.si] : null }
  seasonLeft() { return SEASON_LEN - (this.used % SEASON_LEN) }   // moves until the next season
  held(i) { const P = this.p[i]; return !!P && !!(P.leaf || P.ice) }   // under a leaf or frozen: it can't be swapped

  // the season changes: returns what changed (by flower id, so it still holds after a shuffle)
  turnSeason(si) {
    this.si = si;
    const out = { season: SEASONS[si], buds: [], leaves: [], ice: [], melt: [] }, p = this.p, G = this.G;
    const plain = () => p.map((x, i) => i).filter(i => p[i] && !p[i].sp && this.free(i) && !p[i].bud && !p[i].leaf && !p[i].ice);
    const take = (n, mark, list) => {
      const f = plain();
      for (let k = 0; k < n && f.length; k++) { const j = f.splice(Math.floor(this.r() * f.length), 1)[0]; p[j][mark] = true; list.push(p[j].id) }
    };
    const N = G.cells.length;
    if (out.season === 'spring') {
      p.forEach(x => { if (x && x.ice) { x.ice = false; out.melt.push(x.id) } });
      take(3, 'bud', out.buds);
    } else if (out.season === 'autumn') take(Math.max(3, Math.round(N / 16)), 'leaf', out.leaves);
    else if (out.season === 'winter') {
      // one long row, near the middle of the board
      const flat = l => { const A = G.cells[l.cells[0]], B = G.cells[l.cells[1]]; return Math.abs(B.x - A.x) / Math.hypot(B.x - A.x, B.y - A.y) };
      const straight = G.lines.filter(l => !l.loop && l.cells.length >= 4), use = straight.length ? straight : G.lines.filter(l => l.cells.length >= 4);
      const ax = use.length ? use.reduce((m, l) => flat(l) > flat(m) + 0.01 ? l : m, use[0]).axis : 0;   // the most level direction
      const rows = use.filter(l => l.axis === ax);
      const max = Math.max(0, ...rows.map(l => l.cells.length)), good = rows.filter(l => l.cells.length >= max * 0.7);
      const mid = good.slice(Math.floor(good.length * 0.25), Math.ceil(good.length * 0.75));
      const pool = mid.length ? mid : good;
      if (pool.length) {
        const row = pool[Math.floor(this.r() * pool.length)];
        for (const c of row.cells.slice(0, 8)) { const P = p[c]; if (P && !P.sp && this.free(c) && !P.leaf) { P.ice = true; P.bud = false; out.ice.push(P.id) } }
      }
    }
    return out;
  }
  dry() {   // summer: one water drop dries up (never the last two on the board)
    const d = this.p.map((x, i) => i).filter(i => this.p[i] && this.p[i].drop && this.p[i].sp !== 'lily');
    if (d.length <= 2) return [];
    const P = this.p[d[Math.floor(this.r() * d.length)]]; P.drop = false;
    return [P.id];
  }

  r() { return this.rnd.next() }
  newPiece(colour) { return { id: this.nextId++, c: colour ?? Math.floor(this.r() * this.n), sp: null, ax: 0, drop: this.r() < this.dropRate } }
  free(i) { return this.vine[i] < 0 }

  // Demo and test boards: one token per cell in board order: r y b v o w = the six colours, then B/T (Breeze, Burst) with the
  // Breeze direction digit, S sun, L lotus, W water lily, * a water drop, # soil, ~ Twistvine (~2: two matches so far), . empty.
  setLayout(tokens) {
    const T = typeof tokens === 'string' ? tokens.trim().split(/\s+/) : tokens;
    T.forEach((t, i) => {
      this.soil[i] = t.includes('#'); this.vine[i] = t.includes('~') ? +((t.match(/~(\d)/) || [0, 0])[1]) : -1;
      if (t.includes('~') || t[0] === '.') { this.p[i] = null; return }
      const P = { id: this.nextId++, c: 'rybvow'.indexOf(t[0]), sp: null, ax: 0, drop: t.includes('*') };
      if (t[0] === 'S') { P.c = -1; P.sp = 'sun' } else if (t[0] === 'L') { P.c = -1; P.sp = 'lotus' } else if (t[0] === 'W') { P.c = -1; P.sp = 'lily' }
      if (t.includes('B')) { P.sp = 'breeze'; P.ax = +(t.match(/B(\d)/) || [0, 0])[1] } else if (t.includes('T')) P.sp = 'burst';
      this.p[i] = P;
    });
  }

  fill() {
    for (let tries = 0; tries < 50; tries++) {
      this.p = this.p.map((x, i) => this.free(i) ? this.newPiece() : null);
      for (let k = 0; k < 400; k++) {   // break up any ready-made matches
        const runs = this.findRuns(); if (!runs.length) break;
        for (const r of runs) { const c = r.cells[r.cells.length >> 1]; let col; do col = Math.floor(this.r() * this.n); while (col === this.p[c].c); this.p[c].c = col }
      }
      if (!this.findRuns().length && this.findMove()) return;
    }
  }

  clone() {
    const g = Object.create(Game.prototype);
    Object.assign(g, this);
    g.p = this.p.map(x => x && { ...x }); g.soil = [...this.soil]; g.vine = [...this.vine]; g.got = { ...this.got }; g.rnd = this.rnd.clone();
    return g;
  }

  // ---- matching ----
  colourAt(c) { const P = this.p[c]; return P && this.vine[c] < 0 && !COLORLESS[P.sp] && !P.ice ? P.c : -1 }

  findRuns() {
    const runs = [];
    for (const L of this.G.lines) {
      const cs = L.cells, n = cs.length; if (n < 3) continue;
      let seq = cs;
      if (L.loop) {
        let start = -1;
        for (let i = 0; i < n; i++) if (this.colourAt(cs[i]) !== this.colourAt(cs[(i + n - 1) % n])) { start = i; break }
        if (start < 0) { if (this.colourAt(cs[0]) >= 0) runs.push({ axis: L.axis, cells: [...cs] }); continue }
        seq = cs.slice(start).concat(cs.slice(0, start));
      }
      let cur = [], col = -2;
      for (let i = 0; i <= n; i++) {
        const k = i < n ? this.colourAt(seq[i]) : -2;
        if (k === col && k >= 0) cur.push(seq[i]);
        else { if (col >= 0 && cur.length >= 3) runs.push({ axis: L.axis, cells: cur }); cur = [seq[i]]; col = k }
      }
    }
    return runs;
  }

  groups(runs) {   // runs that share a flower form one pattern (an L, a T, a cross ...)
    const gOf = new Map(), gs = [];
    for (const r of runs) {
      const hit = new Set(); r.cells.forEach(c => { if (gOf.has(c)) hit.add(gOf.get(c)) });
      let g;
      if (!hit.size) { g = { cells: new Set(), runs: [] }; gs.push(g) }
      else {
        const list = [...hit]; g = list[0];
        for (const o of list.slice(1)) { o.cells.forEach(c => { g.cells.add(c); gOf.set(c, g) }); g.runs.push(...o.runs); gs.splice(gs.indexOf(o), 1) }
      }
      g.runs.push(r); r.cells.forEach(c => { g.cells.add(c); gOf.set(c, g) });
    }
    gs.forEach(g => { g.str = Game.strength(g) });
    return gs;
  }

  // 1 = three in a line, 2 = four (Breeze Bloom), 3 = L or T shape (Petal Burst), 4 = five or more in a line (Sun Blossom)
  static strength(g) {
    const max = Math.max(...g.runs.map(r => r.cells.length));
    if (max >= 5) return 4;
    if (g.runs.length >= 2) return 3;
    if (max === 4) return 2;
    return 1;
  }

  // Every swap that does something, with the strongest pattern it makes (for hints and the "no moves left" check).
  validMoves(first) {
    const out = [], G = this.G, p = this.p;
    for (let a = 0; a < p.length; a++) for (const b of G.nb[a]) {
      if (b < a || !p[a] || !p[b] || !this.free(a) || !this.free(b) || this.held(a) || this.held(b)) continue;
      if (COLORLESS[p[a].sp] || COLORLESS[p[b].sp]) { out.push({ a, b, str: 5 }); if (first) return out; continue }
      if (p[a].c === p[b].c && !p[a].sp && !p[b].sp) continue;
      [p[a], p[b]] = [p[b], p[a]];
      const runs = this.findRunsNear([a, b]);
      [p[a], p[b]] = [p[b], p[a]];
      if (runs.length) { out.push({ a, b, str: Math.max(...this.groups(runs).map(g => g.str)) }); if (first) return out }
    }
    return out;
  }
  // The Workshop's seeds: plant one on a plain flower to turn it into that special flower. It costs no move.
  canPlant(i) { const P = this.p[i]; return !this.over && !!P && !P.sp && this.free(i) && !P.leaf && !P.ice }
  plant(i, sp) {
    if (!this.canPlant(i) || !SPECIALS.includes(sp)) return null;
    const old = this.p[i], lines = this.G.lineOf[i].map(l => this.G.lines[l].axis);
    const P = { id: this.nextId++, c: COLORLESS[sp] ? -1 : old.c, sp, ax: lines.length ? lines[Math.floor(this.r() * lines.length)] : 0, drop: old.drop };
    this.p[i] = P;
    return { i, piece: P, old };
  }
  findMove() { return this.validMoves(true)[0] || null }
  findRunsNear(cells) { return this.findRuns().filter(r => r.cells.some(c => cells.includes(c))) }

  hint() {
    const m = this.validMoves(false); if (!m.length) return null;
    const best = Math.max(...m.map(x => x.str)), top = m.filter(x => x.str === best);
    return top[Math.floor(this.r() * top.length)];
  }

  // ---- a turn ----
  swap(a, b) {
    if (this.over) return { ok: false, why: 'over' };
    const p = this.p;
    if (!this.G.nb[a].includes(b)) return { ok: false, why: 'far', a, b };
    if (!p[a] || !p[b] || !this.free(a) || !this.free(b)) return { ok: false, why: 'blocked', a, b };
    if (this.held(a) || this.held(b)) return { ok: false, why: p[a].ice || p[b].ice ? 'ice' : 'leaf', a, b };
    const A = p[a], B = p[b], fire = [];
    [p[a], p[b]] = [B, A];
    if (COLORLESS[A.sp]) fire.push({ i: b, by: B });   // A now sits at b
    if (COLORLESS[B.sp]) fire.push({ i: a, by: A });
    if (!fire.length && !this.findRunsNear([a, b]).length) {
      [p[a], p[b]] = [A, B];   // no match: the flowers go back, no move is used and nothing is scored
      return { ok: false, why: 'nomatch', a, b };
    }
    this.moves--;
    const before = this.score;
    const steps = this.cascade([b, a], fire);
    this.used++;
    let season = null, dried = [];
    if (this.seasons) {
      if (this.season === 'summer') dried = this.dry();
      if (this.used % SEASON_LEN === 0 && this.moves > 0) season = this.turnSeason((this.si + 1) % 4);
    }
    let shuffle = null;
    if (!this.findMove()) shuffle = this.shuffle();
    const end = this.checkEnd();
    return { ok: true, a, b, steps, shuffle, gained: this.score - before, end, season, dried };
  }

  cascade(focus, fire) {
    const steps = [];
    for (let k = 1; k < 80; k++) {
      const groups = this.groups(this.findRuns());
      if (!groups.length && !fire.length) break;
      steps.push(this.resolve(groups, fire, k, k === 1 ? focus : []));
      fire = [];
    }
    return steps;
  }

  pickSpot(g, focus) {
    const p = this.p, plain = c => !p[c].sp, safe = c => plain(c) && !(this.soil[c] && p[c].drop);
    for (const f of focus) if (g.cells.has(f) && safe(f)) return f;
    const cand = [];
    if (g.str === 3) { const seen = new Map(); g.runs.forEach(r => r.cells.forEach(c => seen.set(c, (seen.get(c) || 0) + 1))); for (const [c, k] of seen) if (k > 1) cand.push(c) }
    const long = g.runs.reduce((x, r) => r.cells.length > x.cells.length ? r : x, g.runs[0]);
    cand.push(long.cells[(long.cells.length - 1) >> 1], ...long.cells, ...g.cells);
    return cand.find(safe) ?? cand.find(plain) ?? cand[0];
  }

  effect(P, i, by, taken) {   // what a special flower does when it goes off
    const G = this.G;
    if (P.sp === 'breeze') { const li = G.lineOf[i].find(l => G.lines[l].axis === P.ax) ?? G.lineOf[i][0]; return { cells: G.lines[li].cells, drops: [] } }
    if (P.sp === 'burst') return { cells: within(G, i, 2), drops: [] };
    if (P.sp === 'lotus') return { cells: within(G, i, 2), drops: within(G, i, 3) };   // Lotus Bloom: a ripple that clears nearby and collects nearby drops
    if (P.sp === 'lily') return { cells: [i], drops: this.p.map((x, c) => c) };          // Water Lily: every drop on the board, flowers stay
    if (P.sp === 'sun') {
      let col = by && by.c >= 0 ? by.c : -1;
      if (col < 0) {   // hit by an effect, or swapped with another colourless flower: the most common colour left
        const n = new Array(this.n).fill(0); this.p.forEach((x, c) => { if (x && x.c >= 0 && !taken.has(c) && this.free(c)) n[x.c]++ });
        col = n.indexOf(Math.max(...n));
      }
      return { cells: [i, ...this.p.map((x, c) => c).filter(c => this.p[c] && this.p[c].c === col && this.free(c))], drops: [], c: col };
    }
    return { cells: [i], drops: [] };
  }

  resolve(groups, fire, k, focus) {
    const G = this.G, p = this.p, st = { k, groups: [], made: null, fx: [], cleared: [], drops: [], dropsOnly: [], soil: [], vines: [], grow: [], lily: [], buds: [], leaves: [], thaw: [], score: 0 };
    const clear = new Map(), dropOnly = new Set();
    let best = null;
    for (const g of groups) {
      st.groups.push({ cells: [...g.cells], str: g.str, runs: g.runs.map(r => r.cells), axes: g.runs.map(r => r.axis) });
      g.cells.forEach(c => clear.set(c, 'match'));
      const hasFocus = focus.some(f => g.cells.has(f));
      if (!best || g.str > best.str || (g.str === best.str && ((hasFocus && !best.hasFocus) || (hasFocus === best.hasFocus && g.cells.size > best.cells.size)))) { best = g; best.hasFocus = hasFocus }
    }
    // only the strongest pattern of this moment counts: one special flower at most, and one pattern bonus
    let madeAt = -1, made = null;
    if (best) st.pattern = best.str;
    if (best && best.str >= 2) {
      madeAt = this.pickSpot(best, focus);
      const long = best.runs.reduce((x, r) => r.cells.length > x.cells.length ? r : x, best.runs[0]);
      made = { id: this.nextId++, c: best.str === 4 ? -1 : p[madeAt].c, sp: ['', '', 'breeze', 'burst', 'sun'][best.str], ax: long.axis, drop: false };
    }
    // special flowers caught in the clear go off, and can set off others
    const queue = [...fire], fired = new Set();
    for (const c of clear.keys()) if (p[c] && p[c].sp) queue.push({ i: c });
    while (queue.length) {
      const f = queue.shift(); if (fired.has(f.i)) continue;
      const P = p[f.i]; if (!P || !P.sp) continue;
      fired.add(f.i);
      const area = this.effect(P, f.i, f.by, clear);
      st.fx.push({ sp: P.sp, i: f.i, ax: P.ax, cells: area.cells, c: area.c });
      for (const c of area.cells) {
        if (!p[c] || !this.free(c) || c === madeAt) continue;
        if (!clear.has(c)) clear.set(c, 'fx');
        if (p[c].sp && !fired.has(c)) queue.push({ i: c });
      }
      clear.set(f.i, 'fx');
      area.drops.forEach(c => dropOnly.add(c));
    }
    // Twistvine: every match or special effect right next to it counts once
    this.vine.forEach((v, i) => {
      if (v < 0) return;
      const near = c => c === i || G.nb[i].includes(c);
      let hits = 0;
      for (const g of groups) if ([...g.cells].some(near)) hits++;
      for (const f of st.fx) if (f.sp !== 'lily' && f.cells.some(near)) hits++;
      if (!hits) return;
      const n = Math.min(3, v + hits);
      if (n >= 3) { this.vine[i] = -1; this.got.vine++; st.score += POINTS.vine; st.vines.push({ i, n: 3, gone: true }) }
      else { this.vine[i] = n; st.vines.push({ i, n, gone: false }) }
    });
    let pts = 0;
    // seasons: a match right next to a leaf blows it away; right next to ice, it thaws
    for (let i = 0; i < p.length; i++) {
      const P = p[i]; if (!P || !(P.leaf || P.ice) || clear.has(i)) continue;
      if (!groups.some(g => G.nb[i].some(n => g.cells.has(n)))) continue;
      if (P.leaf) { P.leaf = false; st.leaves.push(i); pts += POINTS.leaf } else { P.ice = false; st.thaw.push(i); pts += POINTS.thaw }
    }
    // clear, collecting drops and soil on the way
    for (const [c, why] of clear) {
      const P = p[c]; if (!P || !this.free(c)) continue;
      st.cleared.push({ i: c, piece: P, why });
      pts += POINTS.flower;
      if (P.leaf) { st.leaves.push(c); pts += POINTS.leaf }
      if (P.ice) { st.thaw.push(c); pts += POINTS.thaw }
      if (P.bud && c !== madeAt) st.buds.push({ i: c, c: P.c });
      if (P.drop) { st.drops.push(c); pts += POINTS.drop }
      if (this.soil[c]) {
        this.soil[c] = false; this.got.soil++; st.soil.push(c); pts += POINTS.soil;
        if (P.drop && c !== madeAt) st.grow.push({ i: c });   // a water drop falling on soil grows a Pink Lotus
      }
      p[c] = null;
    }
    for (const c of dropOnly) if (p[c] && p[c].drop) { p[c].drop = false; st.dropsOnly.push(c); pts += POINTS.drop }
    const drops = st.drops.length + st.dropsOnly.length;
    this.got.water += drops;
    if (made) { p[madeAt] = made; st.made = { i: madeAt, piece: made } }
    for (const g of st.grow) { g.piece = { id: this.nextId++, c: -1, sp: 'lotus', ax: 0, drop: false }; p[g.i] = g.piece; pts += POINTS.lotus }
    st.buds = st.buds.filter(b => !p[b.i]);   // spring: a cleared bud opens into a Breeze Bloom where it was
    for (const b of st.buds) {
      const axes = G.lineOf[b.i].map(l => G.lines[l].axis);
      b.piece = { id: this.nextId++, c: b.c >= 0 ? b.c : Math.floor(this.r() * this.n), sp: 'breeze', ax: axes.length ? axes[Math.floor(this.r() * axes.length)] : 0, drop: false };
      p[b.i] = b.piece; pts += POINTS.bud;
    }
    if (this.canMax && drops) {   // the watering can: every few drops grow a Water Lily
      this.can += drops;
      while (this.can >= this.canMax) {
        this.can -= this.canMax;
        const empty = [...st.drops, ...st.cleared.map(x => x.i)].filter(c => !p[c] && this.free(c));
        const plain = p.map((x, c) => c).filter(c => p[c] && !p[c].sp && this.free(c));
        const at = empty.length ? empty[0] : plain[Math.floor(this.r() * plain.length)];
        if (at === undefined) break;
        const piece = { id: this.nextId++, c: -1, sp: 'lily', ax: 0, drop: false };
        st.lily.push({ i: at, piece, replaced: p[at] }); p[at] = piece;
      }
    }
    st.can = this.can;
    pts += POINTS.pattern[best ? best.str : 0] || 0;
    st.score += Math.round(pts * (1 + (k - 1) * 0.5) / 10) * 10;
    this.score += st.score;
    st.total = this.score;
    Object.assign(st, this.gravity());
    return st;
  }

  gravity() {
    const p = this.p, fall = [], spawn = [];
    this.G.cols.forEach((col, ci) => {
      const path = col.cells.filter(c => this.free(c));   // flowers slip past Twistvine
      let w = 0;
      for (let r = 0; r < path.length; r++) {
        const c = path[r];
        if (p[c]) { if (r !== w) { p[path[w]] = p[c]; p[c] = null; fall.push({ from: c, to: path[w], id: p[path[w]].id }) } w++ }
      }
      for (let s = w; s < path.length; s++) { const P = this.newPiece(); p[path[s]] = P; spawn.push({ to: path[s], piece: P, col: ci, h: s - w, of: path.length - w }) }
    });
    return { fall, spawn };
  }

  shuffle() {
    const cells = this.p.map((x, i) => i).filter(i => this.p[i] && this.free(i));
    const pieces = cells.map(i => this.p[i]);
    for (let t = 0; t < 300; t++) {
      for (let i = pieces.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [pieces[i], pieces[j]] = [pieces[j], pieces[i]] }
      cells.forEach((c, j) => this.p[c] = pieces[j]);
      if (!this.findRuns().length && this.findMove()) return cells.map((c, j) => ({ to: c, id: pieces[j].id }));
    }
    const keep = this.p.map(x => x && x.sp ? x : null);   // very rare: new colours for the plain flowers
    this.fill(); keep.forEach((x, i) => { if (x && this.p[i]) this.p[i] = x });
    return this.p.map((x, i) => x && { to: i, id: x.id, piece: x }).filter(Boolean);
  }

  goalsDone() { return this.got.water >= this.goal.water && this.got.soil >= this.goal.soil && this.got.vine >= this.goal.vine }
  hasGoals() { return !!(this.goal.water || this.goal.soil || this.goal.vine) }
  starsFor(score) { return this.L.stars.filter(s => score >= s).length }

  checkEnd() {
    const done = this.goalsDone() && this.score >= this.L.stars[0];
    if ((this.hasGoals() && done) || this.moves <= 0) {
      if (done) { this.bonus = this.moves * POINTS.moveLeft; this.score += this.bonus }
      this.over = { win: done, stars: done ? this.starsFor(this.score) : 0, score: this.score, bonus: this.bonus, movesLeft: this.moves };
    }
    return this.over;
  }
}
