// PetalPop scenery, drawn to fit any screen: the main menu's flower garden (with a windmill) and the garden map
// (a winding path up to a pink castle). Follows the owner's two home screen pictures.

export function srand(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
const TAU = Math.PI * 2;

function grad(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g }
export function cloud(ctx, x, y, s, col = '#ffffff', a = 0.9) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col;
  [[0, 0, 0.5], [0.45, -0.18, 0.42], [0.9, 0, 0.45], [0.3, 0.12, 0.4], [-0.4, 0.1, 0.35], [1.25, 0.12, 0.3]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); ctx.fill() });
  ctx.restore();
}
function leaf(ctx, x, y, len, ang, col = '#6cc35a') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0); ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fillStyle = grad(ctx, 0, -len * 0.3, 0, len * 0.3, [[0, '#8fd86f'], [1, col]]); ctx.fill(); ctx.restore();
}
function stemLine(ctx, x, y, h, w, bend = 0) {
  ctx.strokeStyle = '#5bb04a'; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + bend, y - h * 0.5, x, y - h); ctx.stroke();
}
export function tulip(ctx, x, y, s, hue = 0) {   // (x,y) is where the stem meets the ground
  const cols = [['#ffd0e2', '#ff8fbb', '#e8578f'], ['#ffe2ee', '#ffb0cf', '#f07aa8']][hue % 2];
  stemLine(ctx, x, y, s * 1.3, s * 0.09); leaf(ctx, x, y - s * 0.3, s * 0.55, -0.9); leaf(ctx, x, y - s * 0.45, s * 0.5, -2.3);
  const cy = y - s * 1.45;
  [[-0.26, -0.35], [0.26, 0.35], [0, 0]].forEach(([dx, a]) => {
    ctx.save(); ctx.translate(x + dx * s, cy + s * 0.15); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, s * 0.2);
    ctx.bezierCurveTo(s * 0.36, s * 0.1, s * 0.3, -s * 0.38, 0, -s * 0.5); ctx.bezierCurveTo(-s * 0.3, -s * 0.38, -s * 0.36, s * 0.1, 0, s * 0.2);
    ctx.fillStyle = grad(ctx, 0, -s * 0.5, 0, s * 0.2, [[0, cols[0]], [0.5, cols[1]], [1, cols[2]]]); ctx.fill(); ctx.strokeStyle = cols[2] + '88'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  });
}
export function daisy(ctx, x, y, s, stem = true, petalCol = '#ffffff') {
  if (stem) { stemLine(ctx, x, y, s * 1.1, s * 0.08, s * 0.1); leaf(ctx, x, y - s * 0.35, s * 0.45, -0.7) }
  const cy = stem ? y - s * 1.15 : y;
  for (let k = 0; k < 10; k++) { ctx.save(); ctx.translate(x, cy); ctx.rotate(k * TAU / 10); ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.12, s * 0.28, 0, 0, TAU); ctx.fillStyle = petalCol; ctx.fill(); ctx.strokeStyle = '#e9d7c4'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore() }
  ctx.beginPath(); ctx.arc(x, cy, s * 0.16, 0, TAU); ctx.fillStyle = grad(ctx, x, cy - s * 0.16, x, cy + s * 0.16, [[0, '#ffe680'], [1, '#f5b800']]); ctx.fill();
}
export function smallFlower(ctx, x, y, s, col = '#a77bf0', stem = true) {
  if (stem) { stemLine(ctx, x, y, s * 0.9, s * 0.08); leaf(ctx, x, y - s * 0.25, s * 0.4, -2.4) }
  const cy = stem ? y - s * 0.95 : y;
  for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - Math.PI / 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * s * 0.22, cy + Math.sin(a) * s * 0.22, s * 0.2, 0, TAU); ctx.fillStyle = col; ctx.fill() }
  ctx.beginPath(); ctx.arc(x, cy, s * 0.11, 0, TAU); ctx.fillStyle = '#ffd34d'; ctx.fill();
}
export function lavender(ctx, x, y, s) {
  stemLine(ctx, x, y, s * 1.6, s * 0.06, s * 0.15);
  for (let k = 0; k < 9; k++) { const yy = y - s * 0.75 - k * s * 0.1; ctx.beginPath(); ctx.ellipse(x + (k % 2 ? 1 : -1) * s * 0.05, yy, s * 0.07, s * 0.09, 0, 0, TAU); ctx.fillStyle = k % 2 ? '#a07ee6' : '#8a62d8'; ctx.fill() }
}
export function bigBloom(ctx, x, y, s, open = 1, cols = ['#ffd2e6', '#ff8fc0', '#e65b98']) {   // a large cosmos-like flower that opens
  const o = Math.max(0.05, open);
  for (let layer = 0; layer < 2; layer++) {
    const n = layer ? 8 : 8, off = layer ? TAU / 16 : 0, r = layer ? 0.72 : 1;
    for (let k = 0; k < n; k++) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(off + k * TAU / n); ctx.scale(0.4 + 0.6 * o, 0.25 + 0.75 * o);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(s * 0.32 * r, -s * 0.2 * r, s * 0.3 * r, -s * 0.85 * r, 0, -s * r); ctx.bezierCurveTo(-s * 0.3 * r, -s * 0.85 * r, -s * 0.32 * r, -s * 0.2 * r, 0, 0);
      ctx.fillStyle = grad(ctx, 0, -s * r, 0, 0, [[0, cols[0]], [0.5, cols[1]], [1, cols[2]]]); ctx.fill(); ctx.strokeStyle = cols[2] + '77'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
    }
  }
  ctx.beginPath(); ctx.arc(x, y, s * 0.2 * (0.5 + 0.5 * o), 0, TAU); ctx.fillStyle = grad(ctx, x, y - s * 0.2, x, y + s * 0.2, [[0, '#ffe680'], [1, '#f39a00']]); ctx.fill();
  ctx.fillStyle = '#ffb300'; for (let k = 0; k < 14; k++) { const a = k * 2.4, d = Math.sqrt(k / 14) * s * 0.17 * o; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s * 0.02, 0, TAU); ctx.fill() }
}
export function rock(ctx, x, y, s) {
  ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.55, 0, Math.PI, 0); ctx.lineTo(x + s, y); ctx.ellipse(x, y, s, s * 0.18, 0, 0, Math.PI); ctx.closePath();
  ctx.fillStyle = grad(ctx, x, y - s * 0.55, x, y, [[0, '#c9bfd6'], [1, '#9e90b3']]); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x - s * 0.3, y - s * 0.32, s * 0.3, s * 0.1, -0.2, 0, TAU); ctx.fillStyle = '#ffffff55'; ctx.fill();
}
export function tree(ctx, x, y, s, col = '#86c56d') {
  ctx.fillStyle = '#a77b52'; ctx.fillRect(x - s * 0.08, y - s * 0.5, s * 0.16, s * 0.5);
  [[0, -0.95, 0.5], [-0.32, -0.7, 0.38], [0.32, -0.7, 0.38], [0, -0.6, 0.4]].forEach(([dx, dy, r], i) => { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); ctx.fillStyle = i ? col : '#9bd47f'; ctx.fill() });
}
export function sparkle(ctx, x, y, s, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s); ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fillStyle = '#fff6c8'; ctx.fill(); ctx.restore();
}
export function petal(ctx, x, y, s, rot, col = '#ff9cc6') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.55, 0, 0, TAU);
  ctx.fillStyle = grad(ctx, -s, 0, s, 0, [[0, '#ffd3e5'], [1, col]]); ctx.fill(); ctx.restore();
}
export function castle(ctx, x, y, s) {   // (x,y) = bottom centre
  const wall = grad(ctx, 0, y - s, 0, y, [[0, '#fde9ee'], [1, '#f6c9d6']]), roof = '#f07aa6', roofD = '#d9568a';
  const tower = (tx, w, h, rh) => {
    ctx.fillStyle = wall; ctx.fillRect(tx - w / 2, y - h, w, h); ctx.strokeStyle = '#e8a9bd'; ctx.lineWidth = 1; ctx.strokeRect(tx - w / 2, y - h, w, h);
    ctx.beginPath(); ctx.moveTo(tx - w * 0.62, y - h); ctx.lineTo(tx, y - h - rh); ctx.lineTo(tx + w * 0.62, y - h); ctx.closePath();
    ctx.fillStyle = grad(ctx, tx - w, 0, tx + w, 0, [[0, roof], [1, roofD]]); ctx.fill();
    ctx.strokeStyle = '#c94c7c'; ctx.beginPath(); ctx.moveTo(tx, y - h - rh); ctx.lineTo(tx, y - h - rh - s * 0.08); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx, y - h - rh - s * 0.08); ctx.lineTo(tx + s * 0.06, y - h - rh - s * 0.065); ctx.lineTo(tx, y - h - rh - s * 0.05); ctx.fillStyle = '#ff5c9f'; ctx.fill();
    for (let k = 0; k < Math.floor(h / (s * 0.18)); k++) { ctx.beginPath(); ctx.roundRect(tx - w * 0.12, y - h + s * 0.06 + k * s * 0.18, w * 0.24, s * 0.08, w * 0.12); ctx.fillStyle = '#d98aa6'; ctx.fill() }
  };
  ctx.fillStyle = wall; ctx.fillRect(x - s * 0.55, y - s * 0.38, s * 1.1, s * 0.38);
  for (let k = 0; k < 11; k++) ctx.fillRect(x - s * 0.55 + k * s * 0.105, y - s * 0.43, s * 0.06, s * 0.06);
  tower(x - s * 0.62, s * 0.16, s * 0.5, s * 0.26); tower(x + s * 0.62, s * 0.16, s * 0.5, s * 0.26);
  tower(x - s * 0.3, s * 0.2, s * 0.68, s * 0.32); tower(x + s * 0.3, s * 0.2, s * 0.68, s * 0.32); tower(x, s * 0.28, s * 0.86, s * 0.4);
  ctx.beginPath(); ctx.moveTo(x - s * 0.1, y); ctx.lineTo(x - s * 0.1, y - s * 0.16); ctx.arc(x, y - s * 0.16, s * 0.1, Math.PI, 0); ctx.lineTo(x + s * 0.1, y); ctx.fillStyle = '#d0668f'; ctx.fill();
}
export function windmill(ctx, x, y, s, ang, bladesOnly = false) {   // (x,y) = hub
  ctx.save(); ctx.globalAlpha = 0.55;
  if (!bladesOnly) {
    ctx.beginPath(); ctx.moveTo(x - s * 0.22, y + s * 1.3); ctx.lineTo(x - s * 0.12, y + s * 0.05); ctx.lineTo(x + s * 0.12, y + s * 0.05); ctx.lineTo(x + s * 0.22, y + s * 1.3); ctx.closePath();
    ctx.fillStyle = '#c29be0'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - s * 0.17, y + s * 0.08); ctx.lineTo(x, y - s * 0.16); ctx.lineTo(x + s * 0.17, y + s * 0.08); ctx.fillStyle = '#b388d8'; ctx.fill();
    ctx.beginPath(); ctx.roundRect(x - s * 0.05, y + s * 0.95, s * 0.1, s * 0.35, s * 0.05); ctx.fillStyle = '#a77bcf'; ctx.fill();
  } else {
    ctx.translate(x, y); ctx.rotate(ang); ctx.strokeStyle = '#b48ad9'; ctx.fillStyle = '#d3b7ef'; ctx.lineWidth = Math.max(1, s * 0.025);
    for (let k = 0; k < 4; k++) {
      ctx.save(); ctx.rotate(k * Math.PI / 2); ctx.fillRect(-s * 0.02, 0, s * 0.04, s * 0.95);
      ctx.beginPath(); ctx.rect(s * 0.02, s * 0.18, s * 0.17, s * 0.75); ctx.fill(); ctx.stroke();
      for (let j = 1; j < 4; j++) { ctx.beginPath(); ctx.moveTo(s * 0.02, s * (0.18 + j * 0.19)); ctx.lineTo(s * 0.19, s * (0.18 + j * 0.19)); ctx.stroke() }
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, s * 0.06, 0, TAU); ctx.fillStyle = '#9a6fc4'; ctx.fill();
  }
  ctx.restore();
}
function fence(ctx, pts, s) {
  for (let k = 0; k < pts.length - 1; k++) {
    const [a, b] = [pts[k], pts[k + 1]];
    for (const off of [0.32, 0.62]) { ctx.beginPath(); ctx.moveTo(a[0], a[1] - s * off); ctx.lineTo(b[0], b[1] - s * off); ctx.strokeStyle = '#e3b886'; ctx.lineWidth = s * 0.14; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = '#f6d6a8'; ctx.lineWidth = s * 0.06; ctx.stroke() }
  }
  for (const [x, y] of pts) {
    ctx.beginPath(); ctx.moveTo(x - s * 0.1, y); ctx.lineTo(x - s * 0.1, y - s * 0.85); ctx.lineTo(x, y - s); ctx.lineTo(x + s * 0.1, y - s * 0.85); ctx.lineTo(x + s * 0.1, y); ctx.closePath();
    ctx.fillStyle = grad(ctx, x - s * 0.1, 0, x + s * 0.1, 0, [[0, '#f8dcb4'], [1, '#e0b07c']]); ctx.fill(); ctx.strokeStyle = '#c99a66'; ctx.lineWidth = 1; ctx.stroke();
  }
}

// ---------- the main menu garden ----------
export function drawMenu(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, [[0, '#f7c6e3'], [0.45, '#fbdcee'], [1, '#fde9f3']]); ctx.fillRect(0, 0, w, h);
  const R = srand(3), m = Math.min(w, h);
  for (let k = 0; k < 7; k++) cloud(ctx, R() * w, h * (0.08 + R() * 0.55), m * (0.08 + R() * 0.08), k % 2 ? '#ffffff' : '#ffe6f2', 0.75);
  for (let k = 0; k < 14; k++) sparkle(ctx, R() * w, R() * h * 0.7, m * (0.008 + R() * 0.012), 0.8);
  // distant hills and trees
  ctx.fillStyle = '#dcc3ec'; ctx.beginPath(); ctx.ellipse(w * 0.15, h * 0.86, w * 0.55, h * 0.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e6cdef'; ctx.beginPath(); ctx.ellipse(w * 0.9, h * 0.82, w * 0.5, h * 0.22, 0, 0, TAU); ctx.fill();
  windmill(ctx, w * 0.9, h * 0.6, m * 0.13, 0);
  for (let k = 0; k < 9; k++) { const x = R() * w, y = h * (0.78 + R() * 0.06); tree(ctx, x, y, m * (0.06 + R() * 0.04), '#b9d9a4') }
  ctx.fillStyle = grad(ctx, 0, h * 0.82, 0, h, [[0, '#c3e3a3'], [1, '#9fd17d']]); ctx.beginPath(); ctx.moveTo(0, h * 0.86); ctx.quadraticCurveTo(w * 0.5, h * 0.8, w, h * 0.86); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
  // foreground flowers around the edges (the big pink one in the corner blooms in the animated layer)
  const s = m * 0.07;
  for (let k = 0; k < 6; k++) lavender(ctx, w * (0.84 + k * 0.03), h * (0.98 - (k % 2) * 0.03), s * 1.2);
  daisy(ctx, w * 0.93, h * 0.9, s * 0.9); daisy(ctx, w * 0.36, h * 1.0, s * 0.8);
  smallFlower(ctx, w * 0.97, h * 0.97, s * 1.4, '#b58af0'); smallFlower(ctx, w * 0.8, h * 1.0, s * 1.1, '#c79cf5');
  tulip(ctx, w * 0.1, h * 0.8, s * 0.9); tulip(ctx, w * 0.62, h * 1.02, s * 0.7, 1);
  for (let k = 0; k < 10; k++) smallFlower(ctx, R() * w, h * (0.9 + R() * 0.1), s * 0.4, ['#ff9cc6', '#b58af0', '#ffffff'][k % 3]);
}
export function menuBloom(ctx, w, h, open) { const m = Math.min(w, h); bigBloom(ctx, w * 0.07, h * 0.93, m * 0.2, open); bigBloom(ctx, w * 0.2, h * 1.0, m * 0.11, Math.max(0, open * 1.3 - 0.3), ['#ffe0ee', '#ffadd0', '#ef72a8']) }
export function menuWindmill(ctx, w, h, ang) { const m = Math.min(w, h); windmill(ctx, w * 0.9, h * 0.6, m * 0.13, ang, true) }

// ---------- the garden map ----------
function spline(P, n = 24) {   // a smooth curve through the points
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
                0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  out.push(P[P.length - 1]); return out;
}
export function mapLayout(w, h) {
  const land = w > h * 1.05;
  const P = (land
    ? [[-0.06, 0.72], [0.12, 0.66], [0.32, 0.64], [0.5, 0.6], [0.66, 0.5], [0.8, 0.44], [0.95, 0.42], [0.9, 0.33], [0.76, 0.29], [0.66, 0.255]]
    : [[0.44, 1.06], [0.26, 0.78], [0.72, 0.69], [0.3, 0.58], [0.72, 0.47], [0.42, 0.36], [0.6, 0.27], [0.68, 0.225]]).map(([x, y]) => [x * w, y * h]);
  const pts = spline(P);
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const at = f => { const L = f * len[len.length - 1]; let i = len.findIndex(v => v >= L); if (i < 1) i = 1; const k = (L - len[i - 1]) / (len[i] - len[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k] };
  const fr = land ? [0.1, 0.27, 0.44, 0.6, 0.76] : [0.25, 0.4, 0.54, 0.695, 0.86];
  const m = Math.min(w, h), node = Math.max(66, Math.min(land ? 128 : 112, m * (land ? 0.2 : 0.21)));
  return {
    land, pts, node, pw: Math.max(34, m * 0.085),
    nodes: fr.map(at),
    castle: land ? { x: w * 0.66, y: h * 0.27, s: Math.min(h * 0.3, w * 0.2) } : { x: w * 0.68, y: h * 0.235, s: Math.min(w * 0.36, h * 0.16) },
    sign: land ? { x: w * 0.33, y: h * 0.3 } : { x: w * 0.24, y: h * 0.2 },
  };
}
function distToPath(pts, x, y) { let d = Infinity; for (let i = 0; i < pts.length; i += 2) d = Math.min(d, Math.hypot(pts[i][0] - x, pts[i][1] - y)); return d }
export function drawMap(ctx, w, h, L, page = 0) {
  const m = Math.min(w, h), R = srand(11 + page * 7), horizon = L.land ? h * 0.33 : h * 0.27;
  const skies = [['#a9d3ff', '#d8ecff', '#fde6f1'], ['#b8dcff', '#e2f1ff', '#fff0e0'], ['#c8c2ff', '#e6e0ff', '#fde6f1'], ['#a7e0f5', '#dcf4ff', '#f3fbe6'], ['#ffd1a8', '#ffe8d1', '#fff3e6'], ['#d6b8ff', '#f0e0ff', '#ffe6f1']][page % 6];
  ctx.fillStyle = grad(ctx, 0, 0, 0, horizon * 1.3, [[0, skies[0]], [0.6, skies[1]], [1, skies[2]]]); ctx.fillRect(0, 0, w, h);
  for (let k = 0; k < 6; k++) cloud(ctx, R() * w, h * (0.06 + R() * 0.18), m * (0.07 + R() * 0.06), k % 3 ? '#ffffff' : '#ffe3ef', 0.85);
  // far trees and the castle on its hill
  ctx.fillStyle = '#b6dc96'; ctx.beginPath(); ctx.ellipse(L.castle.x, horizon + h * 0.02, L.castle.s * 1.4, h * 0.08, 0, Math.PI, 0); ctx.fill();
  castle(ctx, L.castle.x, horizon - h * 0.01, L.castle.s);
  for (let k = 0; k < 18; k++) { const x = R() * w; if (Math.abs(x - L.castle.x) < L.castle.s * 0.8) continue; tree(ctx, x, horizon + h * 0.02, m * (0.07 + R() * 0.05), ['#7fc06a', '#8fcf74', '#6fb45f'][k % 3]) }
  ctx.fillStyle = grad(ctx, 0, horizon, 0, h, [[0, '#bfe58f'], [0.5, '#a9db76'], [1, '#93cf62']]);
  ctx.beginPath(); ctx.moveTo(0, horizon + h * 0.03); ctx.quadraticCurveTo(w * 0.5, horizon - h * 0.02, w, horizon + h * 0.03); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  // soft light patches in the grass
  for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.ellipse(R() * w, horizon + R() * (h - horizon), m * 0.18, m * 0.06, 0, 0, TAU); ctx.fillStyle = '#d6f0a855'; ctx.fill() }
  // the path
  const pw = L.pw, path = () => { ctx.beginPath(); L.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)) };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  path(); ctx.strokeStyle = '#e4bfa6'; ctx.lineWidth = pw + 6; ctx.stroke();
  path(); ctx.strokeStyle = '#f6dccb'; ctx.lineWidth = pw; ctx.stroke();
  for (let i = 0; i < L.pts.length - 1; i += 2) {   // paving stones
    const [x, y] = L.pts[i], [x2, y2] = L.pts[i + 1] || L.pts[i], a = Math.atan2(y2 - y, x2 - x);
    for (const o of [-0.25, 0.25]) {
      const sx = x - Math.sin(a) * o * pw, sy = y + Math.cos(a) * o * pw;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(a); ctx.beginPath(); ctx.roundRect(-pw * 0.16, -pw * 0.19, pw * 0.3, pw * 0.38, pw * 0.08); ctx.fillStyle = (i / 2 + (o > 0)) % 2 ? '#fbe7da' : '#f8e0cf'; ctx.fill(); ctx.strokeStyle = '#e8c7b1'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    }
  }
  // flowers, rocks and the fence, kept off the path and away from the level flowers
  const free = (x, y, r) => distToPath(L.pts, x, y) > pw * 0.9 + r && L.nodes.every(([nx, ny]) => Math.hypot(nx - x, ny + L.node * 0.1 - y) > L.node * 0.75) && Math.hypot(x - L.sign.x, y - L.sign.y) > m * 0.2;
  const items = [];
  for (let k = 0; k < 160 && items.length < (L.land ? 60 : 46); k++) {
    const x = R() * w, y = horizon + h * 0.04 + R() * (h - horizon), s = m * (0.03 + R() * 0.035) * (0.6 + (y - horizon) / h);
    if (free(x, y, s * 0.6)) items.push({ x, y, s, k: Math.floor(R() * 7) });
  }
  items.sort((a, b) => a.y - b.y).forEach(it => {
    if (it.k === 0) rock(ctx, it.x, it.y, it.s * 1.4);
    else if (it.k === 1) tulip(ctx, it.x, it.y, it.s * 1.2, it.y % 2 | 0);
    else if (it.k === 2) daisy(ctx, it.x, it.y, it.s);
    else if (it.k === 3) smallFlower(ctx, it.x, it.y, it.s * 1.1, '#a77bf0');
    else if (it.k === 4) smallFlower(ctx, it.x, it.y, it.s * 0.9, '#ff9cc6');
    else { for (let j = 0; j < 3; j++) smallFlower(ctx, it.x + (j - 1) * it.s * 0.5, it.y + (j % 2) * it.s * 0.2, it.s * 0.45, ['#ffffff', '#c79cf5', '#ffb3d1'][j], false) }
  });
  if (L.land) fence(ctx, [[w * 0.52, h * 0.97], [w * 0.62, h * 0.93], [w * 0.72, h * 0.89], [w * 0.82, h * 0.85], [w * 0.92, h * 0.81], [w * 1.02, h * 0.77]], m * 0.12);
  else fence(ctx, [[w * -0.02, h * 0.995], [w * 0.2, h * 0.975], [w * 0.42, h * 0.995]], m * 0.1);
}
