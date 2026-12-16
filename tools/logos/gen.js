// Builds original SVG logos and icons for Nexellant's games. Rendered by render.js.
let UID = 0;
const uid = p => `${p}${++UID}`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function lin(defs, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, user) {
  const id = uid('g');
  defs.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${user ? ' gradientUnits="userSpaceOnUse"' : ''}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`);
  return `url(#${id})`;
}
function rad(defs, stops, cx = .35, cy = .3, r = .75, fx, fy) {
  const id = uid('r');
  defs.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${fx != null ? ` fx="${fx}" fy="${fy}"` : ''}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`);
  return `url(#${id})`;
}
function blur(defs, sd) { const id = uid('f'); defs.push(`<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}"/></filter>`); return `url(#${id})`; }

/* chunky glossy 3D lettering.
   letters: [[char, topColour, bottomColour], ...] or a string with fills */
function title(defs, o) {
  const { x, y, size, font, outline = '#1b1035', deep = '#2a1450', rim = '#ffffff', ls = 0, skew = 0, glow, depth = .11 } = o;
  const letters = typeof o.text === 'string' ? [...o.text].map(c => [c, ...o.fill]) : o.text;
  const base = `x="${x}" y="${y}" text-anchor="middle" font-family="${font}" font-size="${size}" letter-spacing="${ls}"`;
  const plain = esc(letters.map(l => l[0]).join(''));
  const top = y - size * .78, bot = y + size * .05;
  const spans = letters.map(([c, a, b]) => `<tspan fill="${lin(defs, [[0, a], [1, b]], 0, top, 0, bot, true)}">${esc(c)}</tspan>`).join('');
  const sw = size * .19;
  let s = `<g transform="skewX(${skew})" style="transform-origin:${x}px ${y}px">`;
  if (glow) s += `<text ${base} fill="${glow}" stroke="${glow}" stroke-width="${sw * 2.2}" stroke-linejoin="round" filter="${blur(defs, size * .14)}" opacity=".75">${plain}</text>`;
  s += `<text ${base} transform="translate(0 ${size * (depth + .06)})" fill="#000" stroke="#000" stroke-width="${sw}" stroke-linejoin="round" opacity=".35" filter="${blur(defs, size * .05)}">${plain}</text>`;
  const steps = Math.round(size * depth / 2);
  for (let i = steps; i >= 1; i--) s += `<text ${base} transform="translate(0 ${i * 2})" fill="${deep}" stroke="${i === steps ? outline : deep}" stroke-width="${sw}" stroke-linejoin="round">${plain}</text>`;
  s += `<text ${base} fill="${outline}" stroke="${outline}" stroke-width="${sw}" stroke-linejoin="round">${plain}</text>`;
  s += `<text ${base} fill="${rim}" stroke="${rim}" stroke-width="${size * .055}" stroke-linejoin="round" opacity=".95">${plain}</text>`;
  s += `<text ${base}>${spans}</text>`;
  // gloss on the upper half of each letter
  const gl = lin(defs, [[0, '#fff', .85], [.42, '#fff', .25], [.5, '#fff', 0]], 0, top, 0, bot, true);
  s += `<text ${base} fill="${gl}">${plain}</text>`;
  return s + '</g>';
}


/* ---------- per-letter lettering: measured layout, bending, rotation, bounce ---------- */
function layout(o) {
  const ctx = layout.c || (layout.c = document.createElement('canvas').getContext('2d'));
  ctx.font = `${o.weight || 400} ${o.size}px '${o.font}'`;
  const letters = typeof o.text === 'string' ? [...o.text].map(c => [c, ...(o.fill || ['#fff', '#ddd'])]) : o.text;
  const ls = o.ls || 0, ws = letters.map(l => ctx.measureText(l[0]).width + ls);
  const total = ws.reduce((a, b) => a + b, 0) - ls;
  let acc = 0;
  return letters.map((l, i) => {
    const mid = acc + (ws[i] - ls) / 2 - total / 2; acc += ws[i];
    let x = o.x + mid, y = o.y, r = 0;
    if (o.bend) { const R = o.bend, th = mid / R; x = o.x + R * Math.sin(th); y = o.y + R - R * Math.cos(th); r = th * 180 / Math.PI; }
    const pick = (v, i) => v == null ? 0 : typeof v === 'number' ? v : typeof v === 'function' ? v(i) : (v[i] || 0);
    r += pick(o.rot, i); y += pick(o.dy, i); x += pick(o.dx, i);
    return { ch: l[0], a: l[1], b: l[2], x, y, r };
  });
}
function letters(L, o, attrs, fillOf) {
  return L.map(l => `<text x="0" y="0" text-anchor="middle" font-family="${o.font}" font-weight="${o.weight || 400}" font-size="${o.size}" transform="translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.r.toFixed(2)})" ${attrs}${fillOf ? ` fill="${fillOf(l)}"` : ''} stroke-linejoin="round" stroke-linecap="round">${esc(l.ch)}</text>`).join('');
}
const vgrad = (d, o, stops) => lin(d, stops, 0, -o.size * .78, 0, o.size * .06, true);
const lgrad = (d, o, a, b) => vgrad(d, o, [[0, a], [1, b]]);
// glossy bubble letters with a 3D edge (PetalPop-like)
function wBubble(d, o) {
  const L = layout(o), sw = o.size * (o.sw || .19), k = {};
  const fl = l => (k[l.a + l.b] = k[l.a + l.b] || lgrad(d, o, l.a, l.b));
  let s = '';
  if (o.glow) s += letters(L, o, `fill="${o.glow}" stroke="${o.glow}" stroke-width="${sw * 2.2}" opacity=".7" filter="${blur(d, o.size * .14)}"`);
  s += `<g transform="translate(0 ${o.size * .16})" opacity=".35" filter="${blur(d, o.size * .05)}">${letters(L, o, `fill="#000" stroke="#000" stroke-width="${sw}"`)}</g>`;
  const steps = Math.round(o.size * (o.depth || .1) / 2);
  for (let i = steps; i >= 1; i--) s += `<g transform="translate(0 ${i * 2})">${letters(L, o, `fill="${o.deep}" stroke="${i === steps ? o.outline : o.deep}" stroke-width="${sw}"`)}</g>`;
  s += letters(L, o, `fill="${o.outline}" stroke="${o.outline}" stroke-width="${sw}"`);
  if (o.rim) s += letters(L, o, `fill="${o.rim}" stroke="${o.rim}" stroke-width="${o.size * (o.rimW || .055)}"`);
  s += letters(L, o, '', fl);
  const gl = vgrad(d, o, [[0, '#fff', .85], [.42, '#fff', .25], [.5, '#fff', 0]]);
  s += letters(L, o, `fill="${gl}"`);
  return s;
}
// thick white sticker border, tilted bouncy letters (UNO)
function wSticker(d, o) {
  const L = layout(o), sw = o.size * .14, k = {};
  const fl = l => (k[l.a + l.b] = k[l.a + l.b] || lgrad(d, o, l.a, l.b));
  let s = `<g transform="translate(6 ${o.size * .12})" opacity=".4" filter="${blur(d, o.size * .05)}">${letters(L, o, `fill="#000" stroke="#000" stroke-width="${sw * 2.6}"`)}</g>`;
  for (let i = 7; i >= 1; i--) s += `<g transform="translate(0 ${i * 2.4})">${letters(L, o, `fill="${o.outline}" stroke="${o.outline}" stroke-width="${sw * 2.6}"`)}</g>`;
  s += letters(L, o, `fill="${o.outline}" stroke="${o.outline}" stroke-width="${sw * 2.6}"`);
  s += letters(L, o, `fill="#fff" stroke="#fff" stroke-width="${sw * 1.7}"`);
  s += letters(L, o, `fill="${o.outline}" stroke="${o.outline}" stroke-width="${sw * .5}"`);
  s += letters(L, o, '', fl);
  s += letters(L, o, `fill="${vgrad(d, o, [[0, '#fff', .75], [.45, '#fff', .15], [.52, '#fff', 0]])}"`);
  return s;
}
// neon tube lettering (GRIDLOCK)
function wNeon(d, o) {
  const L = layout(o), sw = o.size * .07;
  let s = letters(L, o, `fill="none" stroke="${o.glow}" stroke-width="${sw * 5}" opacity=".55" filter="${blur(d, o.size * .12)}"`);
  for (let i = 6; i >= 1; i--) s += `<g transform="translate(0 ${i * 2.2})">${letters(L, o, `fill="${o.deep}" stroke="${o.deep}" stroke-width="${sw * 2.6}"`)}</g>`;
  s += letters(L, o, `fill="${o.base}" stroke="${o.outline}" stroke-width="${sw * 2.6}"`);
  s += letters(L, o, `fill="${vgrad(d, o, [[0, o.inner[0]], [1, o.inner[1]]])}"`);
  s += letters(L, o, `fill="none" stroke="${o.tube}" stroke-width="${sw}" filter="${blur(d, 2)}"`);
  s += letters(L, o, `fill="none" stroke="${o.tube}" stroke-width="${sw * .8}"`);
  s += letters(L, o, `fill="none" stroke="#fff" stroke-width="${sw * .28}" opacity=".9"`);
  return s;
}
// engraved gold (Mind Vault)
function wGold(d, o) {
  const L = layout(o), sw = o.size * .12;
  const gold = vgrad(d, o, [[0, '#fff7cc'], [.3, '#ffd75e'], [.5, '#c98a12'], [.56, '#ffe9a0'], [.8, '#e0a526'], [1, '#8a5a0b']]);
  let s = letters(L, o, `fill="${o.glow}" stroke="${o.glow}" stroke-width="${sw * 2.4}" opacity=".55" filter="${blur(d, o.size * .13)}"`);
  s += `<g transform="translate(0 ${o.size * .13})" opacity=".45" filter="${blur(d, o.size * .05)}">${letters(L, o, `fill="#000" stroke="#000" stroke-width="${sw * 1.6}"`)}</g>`;
  for (let i = 6; i >= 1; i--) s += `<g transform="translate(0 ${i * 2})">${letters(L, o, `fill="#6b3f06" stroke="${i === 6 ? o.outline : '#6b3f06'}" stroke-width="${sw * 1.6}"`)}</g>`;
  s += letters(L, o, `fill="${o.outline}" stroke="${o.outline}" stroke-width="${sw * 1.6}"`);
  s += letters(L, o, `fill="${gold}" stroke="${gold}" stroke-width="${sw * .55}"`);
  s += letters(L, o, `fill="none" stroke="#fffbea" stroke-width="${sw * .12}" opacity=".85"`);
  s += letters(L, o, `fill="${vgrad(d, o, [[0, '#fff', .55], [.35, '#fff', 0]])}"`);
  return s;
}
// brush script (Boat)
function wScript(d, o) {
  const L = layout(o), sw = o.size * .11;
  let s = `<g transform="translate(4 ${o.size * .1})" opacity=".35" filter="${blur(d, o.size * .04)}">${letters(L, o, `fill="#000" stroke="#000" stroke-width="${sw * 2}"`)}</g>`;
  for (let i = 8; i >= 1; i--) s += `<g transform="translate(0 ${i * 2})">${letters(L, o, `fill="${o.deep}" stroke="${o.deep}" stroke-width="${sw * 2}"`)}</g>`;
  s += letters(L, o, `fill="${o.outline}" stroke="${o.outline}" stroke-width="${sw * 2}"`);
  s += letters(L, o, `fill="#fff" stroke="#fff" stroke-width="${sw * .8}"`);
  s += letters(L, o, `fill="${lgrad(d, o, o.fill[0], o.fill[1])}"`);
  s += letters(L, o, `fill="${vgrad(d, o, [[0, '#fff', .7], [.4, '#fff', .1], [.48, '#fff', 0]])}"`);
  return s;
}
// pixel letters made of glossy puzzle squares (NONOTUNE)
const PIX = { N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'], O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'], U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'] };
function wPixel(d, o) {
  const { text, x, y, cell, gap } = o, pitch = cell + gap, n = text.length, W = n * 6 * pitch - pitch;
  let s = '', x0 = x - W / 2;
  const cols = o.colors;
  [...text].forEach((ch, i) => {
    const g = PIX[ch], lx = x0 + i * 6 * pitch, ly = y + (o.dy ? o.dy(i) : 0), c = cols[i];
    const on = lin(d, [[0, c[0]], [1, c[1]]], 0, 0, .3, 1);
    g.forEach((row, r) => [...row].forEach((v, k) => {
      const cx = lx + k * pitch, cy = ly + r * pitch;
      if (v === '#') s += `<rect x="${cx - 4}" y="${cy - 4}" width="${cell + 8}" height="${cell + 11}" rx="${cell * .32}" fill="${o.outline}"/><rect x="${cx}" y="${cy + 3}" width="${cell}" height="${cell}" rx="${cell * .25}" fill="${c[2]}"/><rect x="${cx}" y="${cy}" width="${cell}" height="${cell}" rx="${cell * .25}" fill="${on}"/><rect x="${cx + cell * .14}" y="${cy + cell * .1}" width="${cell * .72}" height="${cell * .32}" rx="${cell * .16}" fill="#fff" opacity=".55"/>`;

    }));
  });
  return s;
}

function ball(defs, cx, cy, r, c1, c2, c3, opts = {}) {
  let s = '';
  if (!opts.noShadow) s += `<ellipse cx="${cx + r * .1}" cy="${cy + r * 1.02}" rx="${r * .9}" ry="${r * .2}" fill="#000" opacity=".3" filter="${blur(defs, r * .08)}"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${rad(defs, [[0, c1], [.55, c2], [1, c3]], .36, .3, .8)}"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${rad(defs, [[.75, '#fff', 0], [.97, '#fff', .35], [1, '#fff', 0]], .5, .6, .62)}"/>`;
  s += `<ellipse cx="${cx - r * .3}" cy="${cy - r * .42}" rx="${r * .38}" ry="${r * .22}" transform="rotate(-28 ${cx - r * .3} ${cy - r * .42})" fill="${rad(defs, [[0, '#fff', .95], [1, '#fff', 0]], .5, .5, .5)}"/>`;
  s += `<circle cx="${cx - r * .42}" cy="${cy - r * .5}" r="${r * .08}" fill="#fff"/>`;
  return s;
}
const star = (cx, cy, r, fill, op = 1) => `<path d="M${cx} ${cy - r}Q${cx + r * .16} ${cy - r * .16} ${cx + r} ${cy}Q${cx + r * .16} ${cy + r * .16} ${cx} ${cy + r}Q${cx - r * .16} ${cy + r * .16} ${cx - r} ${cy}Q${cx - r * .16} ${cy - r * .16} ${cx} ${cy - r}Z" fill="${fill}" opacity="${op}"/>`;
const svg = (id, w, h, defs, body) => `<svg id="${id}" xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs.join('')}</defs>${body}</svg>`;
function badge(defs, size, c1, c2, inner) {   // rounded-square icon plate
  const r = size * .23;
  return `<rect x="4" y="6" width="${size - 8}" height="${size - 8}" rx="${r}" fill="#000" opacity=".25" filter="${blur(defs, 3)}"/>
  <rect x="4" y="2" width="${size - 8}" height="${size - 8}" rx="${r}" fill="${lin(defs, [[0, c1], [1, c2]], 0, 0, .7, 1)}"/>
  <rect x="4" y="2" width="${size - 8}" height="${(size - 8) * .5}" rx="${r}" fill="${lin(defs, [[0, '#fff', .28], [1, '#fff', 0]])}"/>
  <rect x="5.5" y="3.5" width="${size - 11}" height="${size - 11}" rx="${r - 1.5}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>${inner}`;
}

/* ================= GRIDLOCK: a glossy ball rolling through a neon maze ================= */
function mazeTile(defs, ox, oy, u, light) {
  // isometric maze: floor diamond + walls along a small maze path
  const iso = (gx, gy, h = 0) => [ox + (gx - gy) * u, oy + (gx + gy) * u * .5 - h];
  const P = pts => pts.map(p => p.join(',')).join(' ');
  const N = 5, H = u * .55;
  let s = `<polygon points="${P([iso(0, 0), iso(N, 0), iso(N, N), iso(0, N)])}" fill="${lin(defs, [[0, light ? '#3b4fd8' : '#26307a'], [1, '#141a4a']], 0, 0, 1, 1)}"/>`;
  s += `<polygon points="${P([iso(0, N), iso(N, N), iso(N, N, -u * .35), iso(0, N, -u * .35)])}" fill="#0d1238"/>`;
  s += `<polygon points="${P([iso(N, 0), iso(N, N), iso(N, N, -u * .35), iso(N, 0, -u * .35)])}" fill="#1a2160"/>`;
  // grid lines
  for (let i = 1; i < N; i++) s += `<line x1="${iso(i, 0)[0]}" y1="${iso(i, 0)[1]}" x2="${iso(i, N)[0]}" y2="${iso(i, N)[1]}" stroke="#7dd3fc" stroke-opacity=".18" stroke-width="2"/><line x1="${iso(0, i)[0]}" y1="${iso(0, i)[1]}" x2="${iso(N, i)[0]}" y2="${iso(N, i)[1]}" stroke="#7dd3fc" stroke-opacity=".18" stroke-width="2"/>`;
  // walls: [x,y,x2,y2] along grid lines
  const walls = [[0, 0, 5, 0], [0, 0, 0, 5], [5, 0, 5, 3], [1, 1, 1, 4], [1, 1, 3, 1], [2, 2, 4, 2], [3, 2, 3, 4], [4, 3, 4, 5], [1, 4, 2, 4]];
  const wallsSorted = walls.slice().sort((a, b) => (a[0] + a[1] + a[2] + a[3]) - (b[0] + b[1] + b[2] + b[3]));
  const t = .16;
  for (const [x1, y1, x2, y2] of wallsSorted) {
    const hz = y1 === y2;
    const a = hz ? [x1 - t, y1 - t] : [x1 - t, y1 - t], b = hz ? [x2 + t, y1 + t] : [x1 + t, y2 + t];
    const [ax, ay, bx, by] = [a[0], a[1], b[0], b[1]];
    const top = [iso(ax, ay, H), iso(bx, ay, H), iso(bx, by, H), iso(ax, by, H)];
    const front = [iso(ax, by), iso(bx, by), iso(bx, by, H), iso(ax, by, H)];
    const side = [iso(bx, ay), iso(bx, by), iso(bx, by, H), iso(bx, ay, H)];
    s += `<polygon points="${P(front)}" fill="#4338ca"/><polygon points="${P(side)}" fill="#3730a3"/>`;
    s += `<polygon points="${P(top)}" fill="${lin(defs, [[0, '#bae6fd'], [1, '#38bdf8']], 0, 0, 1, 1)}"/>`;
    s += `<polyline points="${P([top[3], top[0], top[1]])}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>`;
  }
  // glowing exit
  const ex = iso(4.5, 4.5);
  s += `<ellipse cx="${ex[0]}" cy="${ex[1]}" rx="${u * .55}" ry="${u * .28}" fill="#5eead4" filter="${blur(defs, 5)}"/><ellipse cx="${ex[0]}" cy="${ex[1]}" rx="${u * .38}" ry="${u * .19}" fill="#ccfbf1"/>`;
  return { s, iso };
}
function gridlock() {
  const out = {};
  { const d = []; const W = 1000, H = 640;
    const { s: maze, iso } = mazeTile(d, 500, 70, 62, true);
    const b = iso(2.5, 3.3, 0);
    let body = `<ellipse cx="500" cy="250" rx="380" ry="150" fill="#38bdf8" opacity=".35" filter="${blur(d, 50)}"/>` + maze;
    body += ball(d, b[0], b[1] - 34, 36, '#e0f2fe', '#38bdf8', '#1e3a8a');
    // trail dots
    for (let i = 0; i < 3; i++) { const p = iso(2.5, 2.2 - i * .35); body += `<circle cx="${p[0]}" cy="${p[1]}" r="${6 - i * 1.6}" fill="#7dd3fc" opacity="${.7 - i * .2}"/>`; }
    body += wNeon(d, { text: 'GRIDLOCK', x: 500, y: 545, size: 128, font: 'Audiowide', ls: 4, bend: 1400, glow: '#22d3ee', deep: '#1e1b4b', base: '#0b1030', outline: '#0b1030', inner: ['#1e3a8a', '#0b1030'], tube: '#67e8f9' });
    body += star(130, 470, 18, '#e0f2fe', .9) + star(880, 440, 14, '#a5f3fc', .9) + star(830, 140, 10, '#fff', .8) + star(180, 170, 12, '#fff', .7);
    out.logo = svg('gridlock-logo', W, H, d, body); }
  { const d = []; const S = 192;
    const { s: maze, iso } = mazeTile(d, 96, 30, 26, true);
    const b = iso(2.5, 3.3);
    out.icon = svg('gridlock-icon', S, S, d, badge(d, S, '#38bdf8', '#3730a3', maze + ball(d, b[0], b[1] - 16, 19, '#f0f9ff', '#38bdf8', '#1e3a8a'))); }
  return out;
}

/* ================= VYRO: a glossy ball rolling through wave, mountain and sky ================= */
function cloud(x, y, k, op = 1) { return `<g fill="#fff" opacity="${op}"><circle cx="${x}" cy="${y}" r="${22 * k}"/><circle cx="${x + 26 * k}" cy="${y - 14 * k}" r="${28 * k}"/><circle cx="${x + 56 * k}" cy="${y - 2 * k}" r="${20 * k}"/><rect x="${x - 4 * k}" y="${y}" width="${66 * k}" height="${20 * k}" rx="${10 * k}"/></g>`; }
function peaks(d, x, y, k) {
  let s = `<polygon points="${x - 170 * k},${y} ${x - 60 * k},${y - 150 * k} ${x + 50 * k},${y}" fill="${lin(d, [[0, '#c9d8f7'], [1, '#7f97cc']])}"/>`;
  s += `<polygon points="${x - 103 * k},${y - 95 * k} ${x - 60 * k},${y - 150 * k} ${x - 17 * k},${y - 95 * k} ${x - 38 * k},${y - 80 * k} ${x - 58 * k},${y - 100 * k} ${x - 80 * k},${y - 80 * k}" fill="#fff"/>`;
  s += `<polygon points="${x - 30 * k},${y} ${x + 70 * k},${y - 110 * k} ${x + 170 * k},${y}" fill="${lin(d, [[0, '#dce7fc'], [1, '#97abd9']])}"/>`;
  s += `<polygon points="${x + 40 * k},${y - 77 * k} ${x + 70 * k},${y - 110 * k} ${x + 100 * k},${y - 77 * k} ${x + 84 * k},${y - 68 * k} ${x + 70 * k},${y - 82 * k} ${x + 55 * k},${y - 68 * k}" fill="#fff"/>`;
  return s;
}
function curl(d, x, y, k) {   // a curling wave, base at (x,y)
  let s = `<path d="M${x - 120 * k} ${y} C ${x - 100 * k} ${y - 70 * k}, ${x - 40 * k} ${y - 120 * k}, ${x + 30 * k} ${y - 118 * k} C ${x + 90 * k} ${y - 116 * k}, ${x + 118 * k} ${y - 70 * k}, ${x + 96 * k} ${y - 46 * k} C ${x + 80 * k} ${y - 30 * k}, ${x + 52 * k} ${y - 44 * k}, ${x + 56 * k} ${y - 66 * k} C ${x + 20 * k} ${y - 70 * k}, ${x - 10 * k} ${y - 40 * k}, ${x + 10 * k} ${y} Z" fill="${lin(d, [[0, '#67e8f9'], [1, '#0e7490']])}"/>`;
  s += `<path d="M${x - 92 * k} ${y - 40 * k} C ${x - 70 * k} ${y - 90 * k}, ${x - 10 * k} ${y - 116 * k}, ${x + 40 * k} ${y - 108 * k}" fill="none" stroke="#fff" stroke-width="${8 * k}" stroke-linecap="round" opacity=".85"/>`;
  s += `<circle cx="${x + 100 * k}" cy="${y - 92 * k}" r="${7 * k}" fill="#fff"/><circle cx="${x + 114 * k}" cy="${y - 76 * k}" r="${5 * k}" fill="#fff" opacity=".8"/>`;
  return s;
}
function vyro() {
  const out = {};
  { const d = []; const W = 1000, H = 640;
    let body = `<ellipse cx="500" cy="300" rx="430" ry="200" fill="${rad(d, [[0, '#ffd9c2'], [.6, '#ff8a5b', .45], [1, '#ff8a5b', 0]], .5, .5, .5)}"/>`;
    body += `<circle cx="740" cy="110" r="50" fill="${rad(d, [[0, '#fffbe8'], [1, '#ffd36b']], .4, .4, .7)}"/><circle cx="740" cy="110" r="78" fill="#ffd36b" opacity=".35" filter="${blur(d, 16)}"/>`;
    body += cloud(220, 120, 1.2) + cloud(790, 215, .8, .95);
    body += peaks(d, 540, 350, 1.35);
    body += `<path d="M180 352 Q 500 300 860 352 L 860 372 L 180 372 Z" fill="${lin(d, [[0, '#ffe7c7'], [1, '#f6c08f']])}" opacity=".95"/>`;
    body += curl(d, 250, 372, 1.2);
    const ty = 560, size = 200;
    body += wBubble(d, { text: [['V', '#fff4ec', '#ff8a5b'], ['Y', '#fffbe0', '#ffb703'], ['R', '#e8fffd', '#2dd4bf']], x: 430, y: ty, size: 220, font: 'Racing Sans One', outline: '#0b3a4a', deep: '#0e5566', rim: '#ffffff', rimW: .09, ls: -4, rot: [-10, -6, -2], dy: [22, 6, -8], glow: '#ff8a5b' });
    // the O is the glossy ball (outlined like the letters)
    const bx = 700, by = ty - 72;
    body += `<circle cx="${bx + 3}" cy="${by + 14}" r="86" fill="#0e5566"/><circle cx="${bx}" cy="${by}" r="86" fill="#0b3a4a"/><circle cx="${bx}" cy="${by}" r="76" fill="#fff"/>` + ball(d, bx, by, 71, '#e0fbff', '#38bdf8', '#0e5566', { noShadow: true });
    body += `<path d="M${bx + 100} ${by - 34} h 70 M${bx + 104} ${by} h 110 M${bx + 100} ${by + 34} h 60" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".7"/>`;
    body += star(110, 250, 16, '#fff', .9) + star(900, 330, 14, '#fff', .85) + star(620, 70, 10, '#fff', .8);
    out.logo = svg('vyro-logo', W, H, d, body); }
  { const d = []; const S = 192;
    let inner = `<clipPath id="vc"><rect x="4" y="2" width="184" height="184" rx="42"/></clipPath><g clip-path="url(#vc)">${cloud(30, 46, .6)}${peaks(d, 110, 120, .55)}${curl(d, 52, 186, .9)}</g>`;
    inner += ball(d, 112, 112, 44, '#e0fbff', '#38bdf8', '#0e5566');
    out.icon = svg('vyro-icon', S, S, d, badge(d, S, '#ffc8a8', '#0e7490', inner)); }
  return out;
}

/* ================= NONOTUNE: a picture-grid that becomes a music note ================= */
const NOTE = ['...##..', '...#.#.', '...#..#', '...#...', '.###...', '####...', '.##....'].map(r => r.replace(/\./g, '0').replace(/#/g, '1'));
function noteGrid(d, x, y, cell, gap, opts = {}) {
  let s = '';
  const rows = NOTE.length, cols = NOTE[0].length;
  const w = cols * cell + (cols - 1) * gap, h = rows * cell + (rows - 1) * gap;
  if (!opts.plain) s += `<rect x="${x - 18}" y="${y - 18}" width="${w + 36}" height="${h + 36}" rx="26" fill="#2a1240" opacity=".9"/><rect x="${x - 18}" y="${y - 18}" width="${w + 36}" height="${h + 36}" rx="26" fill="none" stroke="#ffd36b" stroke-opacity=".7" stroke-width="4"/>`;
  const on = lin(d, [[0, '#ffe08a'], [1, '#e2477d']], 0, 0, .3, 1), off = '#ffffff1f';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const cx = x + c * (cell + gap), cy = y + r * (cell + gap), f = NOTE[r][c] === '1';
    s += `<rect x="${cx}" y="${cy}" width="${cell}" height="${cell}" rx="${cell * .22}" fill="${f ? on : off}"/>`;
    if (f) s += `<rect x="${cx + cell * .12}" y="${cy + cell * .1}" width="${cell * .76}" height="${cell * .34}" rx="${cell * .16}" fill="#fff" opacity=".45"/>`;
  }
  return { s, w, h };
}
function nonotune() {
  const out = {};
  { const d = []; const W = 1000, H = 600;
    let body = `<ellipse cx="500" cy="300" rx="440" ry="230" fill="#f2b544" opacity=".3" filter="${blur(d, 60)}"/>`;
    const n8 = (x, y, k, c, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="M0 0 v-60 l34 -10 v52" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-10" cy="2" rx="15" ry="11" fill="${c}" transform="rotate(-20 -10 2)"/><ellipse cx="24" cy="-8" rx="15" ry="11" fill="${c}" transform="rotate(-20 24 -8)"/></g>`;
    body += n8(110, 150, 1.1, '#ffd36b', -12) + n8(905, 130, .95, '#ff7eb0', 14) + n8(915, 470, .75, '#fff', 8) + n8(90, 480, .7, '#ffb6d0', -6);
    const gold = ['#ffe58a', '#f2b544', '#b9731b'], pink = ['#ffb3cf', '#e2477d', '#9b1f52'];
    body += wPixel(d, { text: 'NONO', x: 500, y: 50, cell: 25, gap: 3, outline: '#3a0e2e', dy: i => [0, -14, 8, -6][i], colors: [gold, gold, gold, gold] });
    body += wPixel(d, { text: 'TUNE', x: 500, y: 318, cell: 25, gap: 3, outline: '#3a0e2e', dy: i => [-6, 10, -12, 4][i], colors: [pink, pink, pink, pink] });
    body += star(70, 300, 16, '#ffe08a') + star(930, 300, 14, '#ffd1e3') + star(500, 285, 10, '#fff', .8);
    out.logo = svg('nonotune-logo', W, H, d, body); }
  { const d = []; const S = 192;
    const g = noteGrid(d, 28, 26, 16, 4, { plain: true });
    out.icon = svg('nonotune-icon', S, S, d, badge(d, S, '#f2b544', '#b83b67', `<rect x="17" y="15" width="158" height="158" rx="28" fill="#2a1240" opacity=".8"/>` + g.s)); }
  return out;
}

/* ================= Mind Vault: a round vault door with a glowing dial ================= */
function vaultDoor(d, cx, cy, r) {
  let s = `<circle cx="${cx + r * .04}" cy="${cy + r * .08}" r="${r}" fill="#000" opacity=".35" filter="${blur(d, r * .06)}"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${lin(d, [[0, '#e2e8f0'], [.5, '#94a3b8'], [1, '#334155']], 0, 0, .6, 1)}"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r * .86}" fill="${lin(d, [[0, '#2dd4bf'], [1, '#3b2f9e']], 0, 0, .7, 1)}"/>`;
  // bolts
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s += `<circle cx="${cx + Math.cos(a) * r * .93}" cy="${cy + Math.sin(a) * r * .93}" r="${r * .045}" fill="#f8fafc" stroke="#475569" stroke-width="${r * .015}"/>`; }
  s += `<circle cx="${cx}" cy="${cy}" r="${r * .86}" fill="${lin(d, [[0, '#fff', .35], [.45, '#fff', 0]])}"/>`;
  // dial ring with ticks
  s += `<circle cx="${cx}" cy="${cy}" r="${r * .56}" fill="${lin(d, [[0, '#f1f5f9'], [1, '#64748b']], 0, 0, .5, 1)}"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r * .48}" fill="#1e1b4b"/>`;
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r1 = r * (i % 3 ? .44 : .4), r2 = r * .47; s += `<line x1="${cx + Math.cos(a) * r1}" y1="${cy + Math.sin(a) * r1}" x2="${cx + Math.cos(a) * r2}" y2="${cy + Math.sin(a) * r2}" stroke="#5eead4" stroke-width="${r * (i % 3 ? .012 : .022)}" stroke-linecap="round"/>`; }
  // glowing question mark keyhole
  s += `<text x="${cx}" y="${cy + r * .17}" text-anchor="middle" font-family="Lilita One" font-size="${r * .55}" fill="#5eead4" filter="${blur(d, r * .05)}">?</text>`;
  s += `<text x="${cx}" y="${cy + r * .17}" text-anchor="middle" font-family="Lilita One" font-size="${r * .55}" fill="#ecfeff">?</text>`;
  // handle spokes
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 3 + .3; const x2 = cx + Math.cos(a) * r * .78, y2 = cy + Math.sin(a) * r * .78, x1 = cx + Math.cos(a) * r * .57, y1 = cy + Math.sin(a) * r * .57;
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#e2e8f0" stroke-width="${r * .07}" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="${r * .07}" fill="#fbbf24"/>`; }
  s += `<ellipse cx="${cx - r * .38}" cy="${cy - r * .5}" rx="${r * .3}" ry="${r * .12}" transform="rotate(-35 ${cx - r * .38} ${cy - r * .5})" fill="#fff" opacity=".5"/>`;
  return s;
}
function mindvault() {
  const out = {};
  { const d = []; const W = 1000, H = 640;
    let body = `<ellipse cx="500" cy="220" rx="300" ry="200" fill="#2dd4bf" opacity=".35" filter="${blur(d, 60)}"/>`;
    // light rays
    for (let i = 0; i < 9; i++) { const a = -Math.PI + i * Math.PI / 8; body += `<path d="M500 215 L ${500 + Math.cos(a - .07) * 420} ${215 + Math.sin(a - .07) * 260} L ${500 + Math.cos(a + .07) * 420} ${215 + Math.sin(a + .07) * 260} Z" fill="#a5f3fc" opacity=".12"/>`; }
    body += vaultDoor(d, 500, 215, 165);
    // floating puzzle bits: numbers, key
    body += `<g font-family="Lilita One" fill="#99f6e4" stroke="#1e1b4b" stroke-width="5" paint-order="stroke"><text x="210" y="140" font-size="54" opacity=".85" transform="rotate(-12 210 140)">7</text><text x="790" y="130" font-size="46" opacity=".8" transform="rotate(10 790 130)">3</text><text x="160" y="300" font-size="40" opacity=".6">1</text><text x="830" y="300" font-size="40" opacity=".6">9</text></g>`;
    body += `<g transform="translate(760 330) rotate(-30)"><circle r="22" fill="none" stroke="#fbbf24" stroke-width="10"/><rect x="18" y="-5" width="62" height="10" rx="5" fill="#fbbf24"/><rect x="62" y="0" width="9" height="20" rx="3" fill="#fbbf24"/><rect x="48" y="0" width="9" height="15" rx="3" fill="#fbbf24"/></g>`;
    body += wGold(d, { text: 'MIND VAULT', x: 500, y: 545, size: 104, font: 'Cinzel', weight: 900, ls: 8, bend: 1500, outline: '#1c1033', glow: '#2dd4bf' });
    body += star(110, 470, 16, '#ccfbf1') + star(900, 460, 14, '#ddd6fe') + star(320, 60, 10, '#fff', .8) + star(690, 40, 12, '#fff', .8);
    out.logo = svg('mindvault-logo', W, H, d, body); }
  { const d = [];
    const body = wGold(d, { text: 'MIND VAULT', x: 500, y: 140, size: 104, font: 'Cinzel', weight: 900, ls: 8, bend: 1500, outline: '#1c1033', glow: '#2dd4bf' });
    out.word = svg('mindvault-word', 1000, 230, d, body); }
  { const d = []; const S = 192;
    out.icon = svg('mindvault-icon', S, S, d, badge(d, S, '#21c7b6', '#3b2f9e', vaultDoor(d, 96, 94, 74))); }
  return out;
}

/* ================= UNO (Nexellant's version): a fan of glossy cards ================= */
const CARD = { red: ['#ff6b6b', '#d62839'], yellow: ['#ffe066', '#f5a524'], green: ['#6ee7a1', '#16a34a'], blue: ['#7cc4ff', '#2563eb'] };
function card(d, x, y, w, h, rot, [c1, c2], label) {
  const r = w * .14;
  let s = `<g transform="rotate(${rot} ${x + w / 2} ${y + h})">`;
  s += `<rect x="${x + 6}" y="${y + 10}" width="${w}" height="${h}" rx="${r}" fill="#000" opacity=".3" filter="${blur(d, 6)}"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff"/>`;
  s += `<rect x="${x + w * .07}" y="${y + w * .07}" width="${w * .86}" height="${h - w * .14}" rx="${r * .75}" fill="${lin(d, [[0, c1], [1, c2]], 0, 0, .4, 1)}"/>`;
  // a round sticker (our own design, not a tilted oval)
  s += `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w * .3}" fill="#fff" opacity=".95"/>`;
  s += `<text x="${x + w / 2}" y="${y + h / 2 + w * .14}" text-anchor="middle" font-family="Luckiest Guy" font-size="${w * .42}" fill="${c2}">${label}</text>`;
  s += `<text x="${x + w * .2}" y="${y + w * .3}" text-anchor="middle" font-family="Luckiest Guy" font-size="${w * .18}" fill="#fff">${label}</text>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h * .45}" rx="${r}" fill="${lin(d, [[0, '#fff', .35], [1, '#fff', 0]])}"/>`;
  return s + '</g>';
}
function uno() {
  const out = {};
  { const d = []; const W = 1000, H = 640;
    let body = `<ellipse cx="500" cy="260" rx="380" ry="190" fill="#ef4444" opacity=".3" filter="${blur(d, 60)}"/>`;
    const w = 150, h = 220, y = 70;
    body += card(d, 425, y, w, h, -36, CARD.blue, '7') + card(d, 425, y, w, h, -12, CARD.green, '2') + card(d, 425, y, w, h, 12, CARD.yellow, '5') + card(d, 425, y, w, h, 36, CARD.red, '1');
    body += wSticker(d, { text: [['U', '#ff8a8a', '#e11d48'], ['N', '#ffe680', '#f59e0b'], ['O', '#8ad1ff', '#2563eb']], x: 500, y: 560, size: 220, font: 'Bowlby One', ls: 6, bend: -900, rot: [-11, 5, 12], dy: [12, -22, 6], outline: '#1c1233' });
    body += star(220, 430, 18, '#fff') + star(790, 440, 16, '#fff') + star(170, 150, 12, '#ffe066', .9) + star(840, 140, 12, '#7cc4ff', .9);
    out.logo = svg('uno-logo', W, H, d, body); }
  { const d = []; const S = 192;
    const w = 66, h = 98, y = 40;
    const inner = card(d, 63, y, w, h, -24, CARD.blue, '7') + card(d, 63, y, w, h, 0, CARD.yellow, '5') + card(d, 63, y, w, h, 24, CARD.red, '1');
    out.icon = svg('uno-icon', S, S, d, badge(d, S, '#ef4444', '#9a3412', inner)); }
  return out;
}

/* ================= Boat Simulation: a sailboat on bright water ================= */
function boat(d, cx, cy, k) {
  const P = (x, y) => `${cx + x * k},${cy + y * k}`;
  let s = '';
  // mast and sails
  s += `<rect x="${cx - 4 * k}" y="${cy - 190 * k}" width="${8 * k}" height="${190 * k}" rx="${3 * k}" fill="#7c4a24"/>`;
  s += `<path d="M${P(8, -180)} Q ${P(110, -100)} ${P(118, -18)} L ${P(8, -18)} Z" fill="${lin(d, [[0, '#ffffff'], [1, '#dbeafe']], 0, 0, 1, 1)}" stroke="#bfd4ee" stroke-width="${2 * k}"/>`;
  s += `<path d="M${P(-8, -160)} Q ${P(-70, -90)} ${P(-90, -18)} L ${P(-8, -18)} Z" fill="${lin(d, [[0, '#fff1e6'], [1, '#ff8a5b']], 0, 0, 1, 1)}"/>`;
  s += `<path d="M${P(4, -196)} l${18 * k} ${6 * k} l${-18 * k} ${6 * k}Z" fill="#ef4444"/>`;
  // hull
  s += `<path d="M${P(-130, -10)} L ${P(150, -10)} Q ${P(130, 40)} ${P(90, 46)} L ${P(-96, 46)} Q ${P(-120, 30)} ${P(-130, -10)} Z" fill="${lin(d, [[0, '#ffffff'], [.5, '#e2e8f0'], [.52, '#0e5c74'], [1, '#083344']])}"/>`;
  s += `<path d="M${P(-130, -10)} L ${P(150, -10)}" stroke="#fff" stroke-width="${4 * k}"/>`;
  for (let i = 0; i < 3; i++) s += `<circle cx="${cx + (-50 + i * 40) * k}" cy="${cy + 10 * k}" r="${6 * k}" fill="#7dd3fc" stroke="#0e5c74" stroke-width="${2 * k}"/>`;
  return s;
}
function waves(d, x0, x1, y, amp, c1, c2) {
  let p = `M${x0} ${y}`; const n = 8, w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) p += ` q ${w / 4} ${-amp} ${w / 2} 0 t ${w / 2} 0`;
  return `<path d="${p} L ${x1} ${y + amp * 4} L ${x0} ${y + amp * 4} Z" fill="${lin(d, [[0, c1], [1, c2]])}"/>`;
}
function boatsim() {
  const out = {};
  { const d = []; const W = 1000, H = 640;
    let body = `<ellipse cx="500" cy="230" rx="360" ry="190" fill="#22c55e" opacity=".28" filter="${blur(d, 60)}"/>`;
    body += `<circle cx="660" cy="110" r="58" fill="${rad(d, [[0, '#fffbe8'], [1, '#ffd36b']], .4, .4, .7)}"/><circle cx="660" cy="110" r="86" fill="#ffd36b" opacity=".35" filter="${blur(d, 16)}"/>`;
    body += `<g fill="#fff" opacity=".9"><path d="M250 110 q 15 -28 45 -18 q 20 -22 46 0 q 26 -4 24 20 z"/><path d="M760 200 q 10 -20 32 -13 q 14 -16 33 0 q 18 -3 17 14 z" opacity=".8"/></g>`;
    body += `<path d="M330 160 q14 -10 28 0 q14 -10 28 0" stroke="#1e3a5f" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>`;
    body += `<clipPath id="pond"><ellipse cx="500" cy="372" rx="330" ry="58"/></clipPath>`;
    body += `<g clip-path="url(#pond)">${waves(d, 160, 840, 335, 10, '#5eead4', '#0e7490')}</g>`;
    body += boat(d, 500, 330, 1.05);
    body += `<g clip-path="url(#pond)">${waves(d, 150, 850, 365, 12, '#38bdf8', '#0c4a6e')}</g>`;
    body += `<ellipse cx="500" cy="372" rx="330" ry="58" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4"/>`;
    body += `<path d="M300 362 q20 -10 40 0 M620 362 q20 -10 40 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`;
    body += wScript(d, { text: 'Boat', x: 500, y: 545, size: 160, font: 'Pacifico', ls: 2, rot: -6, dy: [8, 0, -6, -12], outline: '#06324a', deep: '#0b5b74', fill: ['#ffffff', '#a7f3d0'] });
    // a curved ribbon with folded ends
    const rp = 'M255 610 Q 500 676 745 610';
    body += `<path d="M205 600 l60 -8 l0 56 l-60 8 l22 -30 z" fill="#0b5b74" stroke="#06324a" stroke-width="5" stroke-linejoin="round"/><path d="M795 600 l-60 -8 l0 56 l60 8 l-22 -30 z" fill="#0b5b74" stroke="#06324a" stroke-width="5" stroke-linejoin="round"/>`;
    body += `<path d="${rp}" fill="none" stroke="#06324a" stroke-width="70" stroke-linecap="butt"/><path d="${rp}" fill="none" stroke="${lin(d, [[0, '#67e8f9'], [1, '#0891b2']], 0, 600, 0, 680, true)}" stroke-width="58"/>`;
    body += `<path id="ribbonPath" d="${rp}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3" transform="translate(0 15)"/>`;
    body += `<text font-family="Fredoka" font-weight="600" font-size="44" letter-spacing="6" fill="#fff" stroke="#06324a" stroke-width="5" paint-order="stroke"><textPath href="#ribbonPath" startOffset="50%" text-anchor="middle" dy="0">SIMULATION</textPath></text>`;
    body += star(150, 300, 14, '#fff') + star(860, 300, 16, '#fff') + star(880, 520, 10, '#d9f99d', .9);
    out.logo = svg('boat-logo', W, 720, d, body); }
  { const d = []; const S = 192;
    const inner = `<clipPath id="bc"><rect x="4" y="2" width="184" height="184" rx="42"/></clipPath><g clip-path="url(#bc)"><circle cx="140" cy="44" r="18" fill="#ffe08a"/>${waves(d, 0, 192, 132, 6, '#5eead4', '#0e7490')}${boat(d, 96, 128, .48)}${waves(d, -10, 202, 146, 7, '#38bdf8', '#0c4a6e')}</g>`;
    out.icon = svg('boat-icon', S, S, d, badge(d, S, '#7dd3fc', '#0e5c74', inner)); }
  return out;
}

window.build = () => window.LOGOS = { gridlock: gridlock(), vyro: vyro(), nonotune: nonotune(), mindvault: mindvault(), uno: uno(), boat: boatsim() };
