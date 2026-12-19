// One ball for GRIDLOCK and VYRO. Change it in either game's Ball Studio and it changes in both.
// Colours are free. Patterns, decorations and finishes cost 🪙 coins (one wallet for all of Nexellant);
// the special colours and patterns cost 💎 gems, which you find in VYRO.
// Saved on this device under 'gridlock-ball' (the name GRIDLOCK always used, so nobody loses their ball).
// Ball Passport (DESIGN §47): stamps earned in every Nexellant game (nx/across.js) are decorations too, free once stamped.
import { STAMPS, STAMP, stamps as myStamps } from '../nx/across.js';

export const KEY = 'gridlock-ball';
const isHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
export { isHex };

export const SWATCHES = [['#e63946', 'Red'], ['#ff7f6b', 'Coral'], ['#ff9f1c', 'Orange'], ['#ffd23f', 'Sunshine'], ['#a3e635', 'Lime'], ['#2ec27e', 'Green'], ['#7ee8c7', 'Mint'],
  ['#14b8a6', 'Teal'], ['#4cc9f0', 'Sky'], ['#3a86ff', 'Blue'], ['#1e3a8a', 'Navy'], ['#8b5cf6', 'Purple'], ['#c4a7ff', 'Lilac'], ['#ff6fb5', 'Pink'],
  ['#8b5a2b', 'Brown'], ['#d9b98a', 'Sand'], ['#f8f8f8', 'White'], ['#8d99ae', 'Grey'], ['#1b1b1f', 'Black']];

// the shop. price = coins, gems = 💎. spc are the special colours: a colour with its own shine.
const I = (id, name, price = 0, more = {}) => ({ id, name, price, gems: 0, ...more });
export const SHOP = {
  spc: [I('own', 'Your colour'), I('ruby', 'Ruby', 0, { gems: 3, hex: '#e0245e', iri: .4 }), I('gold', 'Gold Leaf', 0, { gems: 4, hex: '#e8b64a', metal: .85 }),
    I('aurora', 'Aurora', 0, { gems: 5, hex: '#4fd9c9', iri: 1, ior: 2.1 }), I('opal', 'Opal', 0, { gems: 6, hex: '#f3f0ff', iri: 1, ior: 1.9, sheen: .8 }),
    I('nebula', 'Nebula', 0, { gems: 8, hex: '#3b2a8a', iri: .7, ior: 2.2 })],
  pat: [I('plain', 'Plain'), I('stripe', 'Belt', 20), I('stripes', 'Stripes', 30), I('twotone', 'Two-tone', 30), I('dots', 'Polka dots', 35), I('beach', 'Beach ball', 40),
    I('checks', 'Checks', 45), I('zigzag', 'Zigzag', 50), I('stars', 'Stars', 60), I('swirl', 'Swirl', 70), I('marble', 'Marble', 90), I('galaxy', 'Galaxy', 120),
    I('ripple', 'Ripples', 0, { gems: 3 }), I('starlight', 'Starlight', 0, { gems: 5 }), I('facets', 'Facets', 0, { gems: 6 }), I('petals', 'Petals', 0, { gems: 7 })],
  deco: [I('none', 'None'), I('star', 'Star', 25), I('heart', 'Heart', 25), I('bolt', 'Lightning', 30), I('flower', 'Flower', 35), I('paw', 'Paw print', 35),
    I('eight', 'Number 8', 40), I('crown', 'Crown', 50),
    I('passport', 'Passport', 0, { stamp: '*' }), ...STAMPS.map(t => I('st-' + t.id, t.name, 0, { stamp: t.id }))],
  fin: [I('gloss', 'Glossy'), I('pearl', 'Pearl', 60), I('glass', 'Sea Glass', 60), I('metal', 'Metallic', 80), I('glitter', 'Glitter', 100),
    I('coral', 'Coral', 120), I('sunset', 'Sunset', 200), I('chrome', 'Mirror', 300)]
};
export const ITEMS = {};   // every item has its own id
for (const k in SHOP) for (const it of SHOP[k]) ITEMS[it.id] = { ...it, kind: k };
export const item = (kind, id) => { const it = typeof id === 'string' && ITEMS[id]; return it && it.kind === kind ? it : null };
export const free = it => !!it && !it.price && !it.gems && !it.stamp;
export const cost = it => !it ? null : it.gems ? { n: it.gems, c: '💎' } : it.price ? { n: it.price, c: '🪙' } : null;
// the passport stamps you have, and whether a stamp decoration is yours (the Passport needs any one stamp)
export const stampsHave = () => { try { const s = myStamps(); return STAMPS.map(t => t.id).filter(id => s[id]) } catch (e) { return [] } };
const stampOk = it => it.stamp === '*' ? stampsHave().length > 0 : stampsHave().includes(it.stamp);
// how to get a stamp decoration you don't have yet ('' if you have it)
export const stampHow = it => !it || !it.stamp || stampOk(it) ? '' : it.stamp === '*' ? 'Earn your first passport stamp in any Nexellant game. Every stamp you collect then shows on this ball.' : STAMP[it.stamp].how + ' to get this stamp.';

export const LOOK0 = { col: '#3a86ff', col2: '#ffffff', pat: 'plain', deco: 'none', fin: 'gloss', spc: 'own', owned: [], st: [] };
const KINDS = ['spc', 'pat', 'deco', 'fin'];

// a look from anywhere (another player, an old save) made safe to draw
export function cleanLook(L) {
  L = L && typeof L === 'object' ? L : {}; const o = { ...LOOK0 }; delete o.owned;
  for (const k of ['col', 'col2']) if (isHex(L[k])) o[k] = L[k].toLowerCase();
  for (const k of KINDS) if (item(k, L[k])) o[k] = L[k];
  o.st = Array.isArray(L.st) ? [...new Set(L.st.filter(id => STAMP[id]))].slice(0, STAMPS.length) : [];   // the stamps a Passport ball shows
  return o
}
export const owns = (L, kind, id) => { const it = item(kind, id); return !!it && (free(it) || (it.stamp ? stampOk(it) : L.owned.includes(id))) };
// the look with one shop item put on (a special colour brings its own colour)
export function withItem(L, kind, id) { const it = item(kind, id); if (!it) return L; const o = { ...L, [kind]: id }; if (kind === 'spc' && it.hex) o.col = it.hex; return o }
// a plain colour takes off the special colour's shine
export function setColour(L, k, hex) { if (!isHex(hex)) return; L[k] = hex.toLowerCase(); if (k === 'col') L.spc = 'own' }

// VYRO's own saved game (its gems, and what was bought in its old studio). A guest's VYRO game lives in this tab only.
function vyroSave() { for (const s of ['sessionStorage', 'localStorage']) { try { const v = window[s].getItem('vyro'); if (v) return { s, v: JSON.parse(v) } } catch (e) { } } return null }
export const gems = () => { const r = vyroSave(); return r ? Math.max(0, r.v.gems | 0) : 0 };
export function spendGems(n) { const r = vyroSave(); if (!r || (r.v.gems | 0) < n) return false; r.v.gems = (r.v.gems | 0) - n; try { window[r.s].setItem('vyro', JSON.stringify(r.v)) } catch (e) { return false } return true }

// what VYRO's old Ball Studio called things
const V_FIN = { pearl: '#f6f0ee', gloss: '#4fa8ff', glass: '#84d9cb', coral: '#ff7462', sunset: '#ffb04a', chrome: '#dfe6ee' };
const V_PAT = { none: 'plain', stars: 'starlight' }, V_COL = { galaxy: 'nebula' };
const V_OLDCOL = { sky: '#5cb8ff', mint: '#5fe0b8', lilac: '#b79cff', sun: '#ffd15c', rose: '#ff8fb1', snow: '#f4f7fb', ink: '#2b3a67', leaf: '#7bd25c' };

export function loadLook() {
  let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY)) } catch (e) { }
  const had = !!(raw && typeof raw === 'object'), L = Object.assign({}, LOOK0, had ? raw : {});
  L.owned = Array.isArray(L.owned) ? L.owned.filter(id => typeof id === 'string' && ITEMS[id]) : [];
  let changed = false;
  // everything bought in VYRO's old studio is yours here too
  const r = vyroSave();
  if (r) {
    const S = r.v, add = id => { id = V_PAT[id] || V_COL[id] || id; if (ITEMS[id] && !free(ITEMS[id]) && !L.owned.includes(id)) { L.owned.push(id); changed = true } };
    for (const k of ['owned', 'ownCol', 'ownPat', 'ownDeco']) if (Array.isArray(S[k])) S[k].forEach(add);
    // never changed the ball in GRIDLOCK? Then wear the one from VYRO
    if (!had && (S.finish || S.col || S.pat)) {
      const fin = item('fin', S.finish) ? S.finish : 'pearl', c = V_COL[S.col] || S.col, sp = item('spc', c);
      L.fin = fin; L.col = isHex(S.col) ? S.col.toLowerCase() : sp && sp.hex ? sp.hex : V_OLDCOL[S.col] || V_FIN[fin] || LOOK0.col; L.spc = sp && sp.hex ? c : 'own';
      if (isHex(S.col2)) L.col2 = S.col2.toLowerCase(); L.pat = V_PAT[S.pat] || S.pat || 'plain'; L.deco = S.deco || 'none'; changed = true
    }
  }
  for (const k of ['col', 'col2']) if (!isHex(L[k])) L[k] = LOOK0[k];
  for (const k of KINDS) if (!owns(L, k, L[k])) L[k] = LOOK0[k];
  L.st = stampsHave();
  if (changed) saveLook(L);
  return L
}
export function saveLook(L) { try { localStorage.setItem(KEY, JSON.stringify(L)) } catch (e) { } }
// pay and keep it. pay(it) spends the coins or gems and says whether it worked.
export function buy(L, kind, id, pay) { const it = item(kind, id); if (!it || it.stamp || owns(L, kind, id) || !pay(it)) return false; L.owned.push(id); Object.assign(L, withItem(L, kind, id)); saveLook(L); return true }
// the words for a look: "Pearl · Ruby · Polka dots · Star"
export function lookWords(L) {
  const out = [], f = item('fin', L.fin), s = item('spc', L.spc), p = item('pat', L.pat), d = item('deco', L.deco);
  if (f && f.id !== 'gloss') out.push(f.name); if (s && s.id !== 'own') out.push(s.name); else { const w = SWATCHES.find(w => w[0] === L.col); out.push(w ? w[1] : 'Own colour') }
  if (p && p.id !== 'plain') out.push(p.name); if (d && d.id !== 'none') out.push(d.name); return out
}
export const lookKey = L => [L.col, L.col2, L.pat, L.deco, L.fin, L.spc, L.deco === 'passport' ? (L.st || []).join('.') : ''].join();

/* ---------- drawing ---------- */
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const hexOf = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
export const lum = h => { const [r, g, b] = rgbOf(h); return .2126 * r + .7152 * g + .0722 * b };
function toHSL([r, g, b]) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, s, l] }
function fromHSL([h, s, l]) { const k = n => (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return [0, 8, 4].map(n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))) }
// a lighter (k>0) or darker (k<0) shade of a colour
export function shade(hex, k) { const [h, s, l] = toHSL(rgbOf(hex)); return hexOf(fromHSL([h, Math.min(1, s * (k > 0 ? .75 : 1.05)), Math.max(0, Math.min(1, l + k))])) }
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

// the ball's paint: one picture wrapped round the sphere (left–right is around it, top–bottom is pole to pole)
export function paintBall(L, W = 1024) {
  const H = W / 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), c1 = L.col, c2 = L.col2, u = W / 1024;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lat = y => Math.max(.15, Math.sin(Math.PI * y / H));        // rows near the poles are squeezed: draw things wider there so they look round
  const wrap = (px, fn) => { for (const o of [-W, 0, W]) fn(px + o) };
  const starPath = (cx, cy, r, sx = 1, rot = 0) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * q * sx, cy + Math.sin(a) * q) } x.closePath() };
  x.fillStyle = c1; x.fillRect(0, 0, W, H); x.fillStyle = c2; x.strokeStyle = c2;
  switch (L.pat) {
    case 'stripe': x.fillRect(0, H * .43, W, H * .14); break;
    case 'stripes': for (let i = 1; i < 9; i += 2) x.fillRect(0, i * H / 9, W, H / 9); break;
    case 'twotone': x.fillRect(0, H / 2, W, H / 2); break;
    case 'beach': for (let i = 1; i < 8; i += 2) x.fillRect(i * W / 8, 0, W / 8, H); x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H * .07); x.fillRect(0, H * .93, W, H * .07); break;
    case 'checks': for (let r = 0; r < 6; r++) for (let c = 0; c < 16; c++) if ((r + c) % 2) x.fillRect(c * W / 16, r * H / 6, W / 16 + .5, H / 6 + .5); break;
    case 'dots': case 'stars': {
      const rows = 7, R = H * (L.pat === 'dots' ? .05 : .06);
      for (let r = 0; r < rows; r++) {
        const y = (r + .5) * H / rows, s = lat(y), n = Math.max(1, Math.round(14 * s));
        for (let k = 0; k < n; k++) { const px = (k + (r % 2) * .5) * W / n; wrap(px, X => { if (L.pat === 'dots') { x.beginPath(); x.ellipse(X, y, R / s, R, 0, 0, Math.PI * 2); x.fill() } else { starPath(X, y, R, 1 / s, (r * 7 + k) * .37); x.fill() } }) }
      } break
    }
    case 'zigzag': {
      x.lineJoin = 'miter'; const zz = (y, a, w) => { x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 32; i++)x.lineTo(i * W / 32, y + (i % 2 ? a : -a)); x.stroke() };
      zz(H / 2, H * .06, H * .07); zz(H * .27, H * .035, H * .035); zz(H * .73, H * .035, H * .035); break
    }
    case 'swirl': for (let k = -6; k < 12; k++) { const a = k * W / 6; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + W / 12, 0); x.lineTo(a + W / 12 - W / 2, H); x.lineTo(a - W / 2, H); x.closePath(); x.fill() } break;
    case 'marble': {
      const w = W / 2, h = H / 2, img = x.createImageData(w, h), A = rgbOf(c1), B = rgbOf(c2), M = A.map((v, i) => (v + B[i]) / 2);
      for (let j = 0; j < h; j++)for (let i = 0; i < w; i++) {
        const p = i / w * Math.PI * 2, q = j / h * Math.PI;
        const t = Math.sin(3 * p + 5 * q + 1.7 * Math.sin(2 * p + 3 * q) + .9 * Math.sin(5 * p - 4 * q + 1) + .5 * Math.sin(9 * p + 7 * q));
        const v = Math.exp(-t * t * 24), m = Math.exp(-t * t * 3) * .25, o = (j * w + i) * 4;
        for (let c = 0; c < 3; c++)img.data[o + c] = 255 * (A[c] * (1 - v - m) + B[c] * v + M[c] * m); img.data[o + 3] = 255
      }
      const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(img, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(t, 0, 0, W, H); break
    }
    case 'galaxy': {
      x.fillStyle = '#0b0a24'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 14; i++) {
        const px = rnd() * W, py = H * (.2 + rnd() * .6), r = H * (.12 + rnd() * .2), c = i % 3 === 2 ? c2 : c1; wrap(px, X => {
          const g = x.createRadialGradient(X, py, 0, X, py, r);
          g.addColorStop(0, c + 'aa'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(X - r, py - r, 2 * r, 2 * r)
        })
      }
      x.fillStyle = '#ffffff'; for (let i = 0; i < 420; i++) { const y = H * (.04 + rnd() * .92), s = lat(y), r = (.7 + rnd() * 1.6) * u * (rnd() < .06 ? 2 : 1); wrap(rnd() * W, X => { x.beginPath(); x.ellipse(X, y, r / s, r, 0, 0, Math.PI * 2); x.fill() }) }
      for (let i = 0; i < 10; i++) { const y = H * (.25 + rnd() * .5); starPath(rnd() * W, y, 4.5 * u, 1 / lat(y)); x.fill() } break
    }
    case 'ripple': case 'starlight': case 'facets': case 'petals': gemPattern(x, L.pat, c1, W); break
  }
  if (L.deco === 'passport') {   // every stamp you have, round the middle of the ball
    const st = (L.st || []).filter(id => STAMP[id]), n = st.length;
    st.forEach((id, i) => { const k = n < 4 ? 2 : 1, j = i * k, m = n * k; drawStamp(x, id, (j + .5) / m * W, H * (.5 + (n > 4 ? (i % 2 ? .1 : -.1) : 0)), H * (n > 4 ? .105 : .13)) });
    if (n < 4) st.forEach((id, i) => drawStamp(x, id, (i * 2 + 1.5) / (n * 2) * W, H / 2, H * .13))
  } else if (L.deco && L.deco.startsWith('st-')) { const id = L.deco.slice(3); for (const f of [.25, .75]) drawStamp(x, id, f * W, H / 2, H * .15) }
  else if (L.deco && L.deco !== 'none') {
    const base = L.pat === 'galaxy' ? '#0b0a24' : c1, sc = Math.abs(lum(base) - lum(c2)) < .22 ? (lum(base) > .5 ? '#1b1b1f' : '#ffffff') : c2;
    for (const f of [.25, .75]) { drawDeco(x, L.deco, f * W, H / 2, H * .14, base, true); drawDeco(x, L.deco, f * W, H / 2, H * .14, sc) }
  }
  return cv
}
// the gem patterns, made from shades of the ball colour (drawn at 1024 × 512, scaled to fit)
function gemPattern(x, pat, hex, W) {
  x.save(); x.scale(W / 1024, W / 1024);
  const r = seeded(pat.length * 977 + parseInt(hex.slice(1), 16) % 9973), lt = shade(hex, .22), dk = shade(hex, -.18);
  if (pat === 'starlight') {
    for (let q = 0; q < 420; q++) { x.fillStyle = r() < .7 ? '#ffffff' : lt; x.globalAlpha = .5 + r() * .5; x.beginPath(); x.arc(r() * 1024, 40 + r() * 432, r() * 2.4 + .6, 0, 7); x.fill() }
    x.globalAlpha = 1; x.fillStyle = '#ffffff'; for (let q = 0; q < 22; q++) {
      const cx = r() * 1024, cy = 80 + r() * 352, s = 5 + r() * 7; x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx + s * .25, cy); x.lineTo(cx, cy + s); x.lineTo(cx - s * .25, cy); x.fill();
      x.beginPath(); x.moveTo(cx - s, cy); x.lineTo(cx, cy + s * .25); x.lineTo(cx + s, cy); x.lineTo(cx, cy - s * .25); x.fill()
    }
  }
  if (pat === 'ripple') { for (const cx of [256, 768]) for (let q = 11; q > 0; q--) { x.fillStyle = q % 2 ? lt : hex; x.beginPath(); x.ellipse(cx, 256, q * 22, q * 22, 0, 0, 7); x.fill() } }
  if (pat === 'facets') {
    const n = 14, m = 8; for (let i = 0; i <= n; i++)for (let j = 0; j < m; j++) {
      const px = i * 1024 / n, py = j * 512 / m, w = 1024 / n, h = 512 / m; for (const tri of [[[px, py], [px + w, py], [px, py + h]], [[px + w, py], [px + w, py + h], [px, py + h]]]) {
        x.fillStyle = shade(hex, (r() - .5) * .24); x.beginPath(); x.moveTo(...tri[0]); x.lineTo(...tri[1]); x.lineTo(...tri[2]); x.closePath(); x.fill()
      }
    }
  }
  if (pat === 'petals') {
    for (let q = 0; q < 38; q++) {
      const cx = r() * 1024, cy = 70 + r() * 372, s = 10 + r() * 16; x.fillStyle = q % 3 ? lt : '#ffffff'; x.globalAlpha = .75;
      for (let p = 0; p < 5; p++) { const a = p / 5 * 6.283 + q; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * .7, cy + Math.sin(a) * s * .7, s * .55, s * .3, a, 0, 7); x.fill() } x.globalAlpha = 1; x.fillStyle = dk; x.beginPath(); x.arc(cx, cy, s * .25, 0, 7); x.fill()
    }
  }
  x.restore()
}
// a passport stamp: a round paper patch with the game's ink ring and picture (nx/across.js STAMPS)
export function drawStamp(x, id, cx, cy, r) { const t = STAMP[id]; if (!t) return;
  x.save(); x.translate(cx, cy); x.fillStyle = '#fbf4e2'; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill();
  x.strokeStyle = t.col; x.lineCap = 'round'; x.lineJoin = 'round';
  x.lineWidth = r * .11; x.setLineDash([r * .16, r * .1]); x.beginPath(); x.arc(0, 0, r * .88, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
  x.lineWidth = r * .05; x.beginPath(); x.arc(0, 0, r * .7, 0, Math.PI * 2); x.stroke();
  const s = r * 1.1 / 24; x.translate(-12 * s, -12 * s); x.scale(s, s); x.lineWidth = 2.3; x.stroke(new Path2D(t.icon));
  x.restore() }
export function drawDeco(x, d, cx, cy, r, col, rim) {
  x.save(); x.translate(cx, cy); x.fillStyle = col; x.lineJoin = 'round'; x.lineWidth = rim ? r * .26 : r * .07; x.strokeStyle = rim ? col : lum(col) > .55 ? '#00000030' : '#ffffff50';
  const poly = pts => { x.beginPath(); for (const [a, b] of pts) x.lineTo(a * r, b * r); x.closePath(); x.fill(); x.stroke() };
  if (d === 'star') { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; x.lineTo(Math.cos(a) * q, Math.sin(a) * q) } x.closePath(); x.fill(); x.stroke() }
  if (d === 'heart') { x.beginPath(); x.moveTo(0, r * .85); x.bezierCurveTo(-r * 1.25, r * .05, -r * .85, -r * 1.05, 0, -r * .4); x.bezierCurveTo(r * .85, -r * 1.05, r * 1.25, r * .05, 0, r * .85); x.fill(); x.stroke() }
  if (d === 'bolt') poly([[.3, -1], [-.5, .12], [-.04, .12], [-.3, 1], [.5, -.18], [.04, -.18]]);
  if (d === 'crown') { poly([[-.95, .55], [-.95, -.4], [-.47, .02], [0, -.7], [.47, .02], [.95, -.4], [.95, .55]]); for (const [a, b] of [[-.95, -.48], [0, -.8], [.95, -.48]]) { x.beginPath(); x.arc(a * r, b * r, r * .15, 0, Math.PI * 2); x.fill() } }
  if (d === 'flower') {
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; x.beginPath(); x.arc(Math.cos(a) * r * .55, Math.sin(a) * r * .55, r * .42, 0, Math.PI * 2); x.fill(); x.stroke() }
    if (!rim) { x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(0, 0, r * .33, 0, Math.PI * 2); x.fill() }
  }
  if (d === 'paw') {
    x.beginPath(); x.ellipse(0, r * .32, r * .47, r * .4, 0, 0, Math.PI * 2); x.fill(); x.stroke();
    for (const [a, b] of [[-.62, -.22], [-.23, -.62], [.23, -.62], [.62, -.22]]) { x.beginPath(); x.ellipse(a * r, b * r, r * .17, r * .21, a * .6, 0, Math.PI * 2); x.fill(); x.stroke() }
  }
  if (d === 'eight') {
    if (!rim) { x.fillStyle = '#ffffff'; x.strokeStyle = '#00000030' } x.beginPath(); x.arc(0, 0, r * .9, 0, Math.PI * 2); x.fill(); x.stroke(); if (rim) { x.restore(); return }
    x.fillStyle = '#1b1b1f'; x.font = `900 ${Math.round(r * 1.15)}px system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('8', 0, r * .07)
  }
  x.restore()
}

// the surface: always a smooth, glossy sphere; the finish changes how it shines
let flakeTex = null;
function flakes(THREE) {
  if (flakeTex) return flakeTex; const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, S, S); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgb(${Math.round(128 + (rnd() - .5) * 200)},${Math.round(128 + (rnd() - .5) * 200)},235)`; x.fillRect(Math.floor(rnd() * S), Math.floor(rnd() * S), 2, 2) }
  flakeTex = new THREE.CanvasTexture(c); flakeTex.wrapS = flakeTex.wrapT = THREE.RepeatWrapping; flakeTex.repeat.set(6, 3); flakeTex.userData.shared = true; return flakeTex
}
// env: the reflections (or null to use the scene's own); envScale: how strongly this game shows them
export function ballMaterial(THREE, L, { W = 1024, env = null, envScale = 1 } = {}) {
  const tex = new THREE.CanvasTexture(paintBall(L, W)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.MeshPhysicalMaterial({ map: tex, roughness: .24, metalness: .05, clearcoat: 1, clearcoatRoughness: .06, envMap: env, envMapIntensity: .55 });
  const f = L.fin;
  if (f === 'pearl') { Object.assign(m, { roughness: .28, iridescence: .85, iridescenceIOR: 1.4, iridescenceThicknessRange: [250, 650], sheen: .25, envMapIntensity: .75 }); m.sheenColor.set(0xffffff) }
  if (f === 'metal') Object.assign(m, { metalness: .88, roughness: .2, clearcoat: .7, envMapIntensity: 1.3 });
  if (f === 'glitter') { Object.assign(m, { metalness: .5, roughness: .3, normalMap: flakes(THREE), envMapIntensity: 1.15 }); m.normalScale.set(1.1, 1.1) }
  if (f === 'glass') Object.assign(m, { roughness: .04, clearcoatRoughness: 0, iridescence: .35, iridescenceIOR: 1.3, envMapIntensity: .9 });
  if (f === 'coral') { Object.assign(m, { roughness: .26, clearcoatRoughness: .08, sheen: .6, envMapIntensity: .6 }); m.sheenColor.set(0xffd1b8) }
  if (f === 'sunset') Object.assign(m, { roughness: .18, metalness: .55, clearcoatRoughness: .06, iridescence: .6, iridescenceIOR: 1.8, iridescenceThicknessRange: [300, 700], envMapIntensity: 1 });
  if (f === 'chrome') Object.assign(m, { roughness: .03, metalness: 1, clearcoatRoughness: 0, envMapIntensity: 1.4 });
  const s = item('spc', L.spc);
  if (s && s.iri) { m.iridescence = Math.max(m.iridescence, s.iri); m.iridescenceIOR = s.ior || 1.6; m.iridescenceThicknessRange = [200, 700] }
  if (s && s.metal) m.metalness = Math.max(m.metalness, s.metal);
  if (s && s.sheen) { m.sheen = s.sheen; m.sheenColor.set(0xffe6ff) }
  m.envMapIntensity *= envScale;
  return m
}
// a little round picture of a finish or colour, for buttons (CSS)
export function chipCss(L) {
  const h = L.col, f = L.fin;
  if (f === 'chrome') return `radial-gradient(circle at 35% 30%,#fff,${shade(h, .25)} 35%,${shade(h, -.3)} 70%,${shade(h, .3)})`;
  if (f === 'metal' || f === 'sunset') return `radial-gradient(circle at 35% 30%,#fff,${shade(h, .2)} 25%,${h} 55%,${shade(h, -.35)} 85%,${shade(h, .1)})`;
  if (f === 'pearl' || f === 'glass') return `radial-gradient(circle at 35% 30%,#fff,${shade(h, .3)} 40%,${h} 75%,#cfe6ff)`;
  return `radial-gradient(circle at 35% 30%,#fff,${shade(h, .12)} 30%,${h} 62%,${shade(h, -.22)})`
}
