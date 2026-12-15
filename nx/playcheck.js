// Play Check: how a Meeting Room chooses its Chairman. Any member starts one (the 🎲 button, or "Play Check" in the
// chat). Nexellant picks one simple game at random; every member who is online plays it, wherever they are on
// Nexellant (in a game too: it comes to them). A tie replays the same game, between the tied players, until one wins.
// The winner becomes the Chairman. The member who started it runs the rounds and tells everyone the result.
import { api as A } from './social.js';
import { get, onlineCodes, send, change, say, memberName, myCode, me, rand } from './rooms.js';
const esc = A.esc, NX = window.NX;
const GAMES = {
  rps: { t: 'Rock Paper Scissors', how: 'Pick one. Rock beats scissors, scissors beat paper, paper beats rock.', secs: 10 },
  dice: { t: 'Dice Duel', how: 'Roll the die. The highest roll wins.', secs: 10 },
  tap: { t: 'Quick Tap', how: 'Wait for green, then tap as fast as you can. Too early and you\'re out of the round.', secs: 4 } };
const RPS = { r: ['✊', 'Rock'], p: ['✋', 'Paper'], s: ['✌️', 'Scissors'] }, BEATS = { r: 's', s: 'p', p: 'r' }, DIE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
let P = null, box = null, tick = 0, hostT = 0;

/* ---------- starting one ---------- */
export function start(id) { const r = get(id); if (!r || !me()) return;
  if (P && P.phase !== 'done') { if (P.id === id) return paint(); return NX.note('Finish the Play Check that\'s running first.', true) }
  const on = onlineCodes(id); if (on.length < 2) return NX.note('A Play Check needs at least 2 members online. Invite someone, or wait for them to come online.', true);
  const keys = Object.keys(GAMES), g = keys[crypto.getRandomValues(new Uint8Array(1))[0] % keys.length];
  const d = { k: 'start', pid: rand(8), host: myCode(), g, players: r.members.filter(m => on.includes(m.c)).map(m => ({ c: m.c, n: m.n, p: m.p })) };
  send(id, 'pc', d); msg(id, d); hostT = setTimeout(() => round(d.players.map(p => p.c)), 3200) }

/* ---------- the member who started it runs the rounds ---------- */
function round(alive) { if (!P || P.host !== myCode() || P.phase === 'done') return;
  const d = { k: 'round', pid: P.pid, r: P.round + 1, alive, go: P.g === 'tap' ? 1500 + Math.floor(Math.random() * 3000) : 0 };
  d.dl = (d.go + GAMES[P.g].secs * 1000); send(P.id, 'pc', d); msg(P.id, d);
  clearTimeout(hostT); hostT = setTimeout(resolve, d.dl + 1500) }
function resolve() { if (!P || P.host !== myCode() || P.phase !== 'round') return; clearTimeout(hostT);
  const moves = {}; for (const c of P.alive) if (P.moves.has(c)) moves[c] = P.moves.get(c);
  const movers = Object.keys(moves); let win;
  if (!movers.length) win = P.alive.slice();                       // nobody played: the same players go again
  else if (P.g === 'rps') { const kinds = [...new Set(movers.map(c => moves[c]))];
    if (kinds.length === 2) { const w = BEATS[kinds[0]] === kinds[1] ? kinds[0] : kinds[1]; win = movers.filter(c => moves[c] === w) } else win = movers }
  else if (P.g === 'dice') { const hi = Math.max(...movers.map(c => moves[c])); win = movers.filter(c => moves[c] === hi) }
  else { const ok = movers.filter(c => moves[c] > 0); if (!ok.length) win = movers; else { const lo = Math.min(...ok.map(c => moves[c])); win = ok.filter(c => moves[c] === lo) } }
  const d = { k: 'result', pid: P.pid, r: P.round, moves, win }; send(P.id, 'pc', d); msg(P.id, d);
  if (win.length === 1) hostT = setTimeout(() => { const w = win[0], r = get(P.id); if (!r) return;
    const dd = { k: 'done', pid: P.pid, w, wn: memberName(r, w) }; send(P.id, 'pc', dd);
    change(r, x => { x.boss = w; say(x, 'pc', memberName(x, w), w) }); msg(P.id, dd) }, 2600);
  else hostT = setTimeout(() => round(win), 3400) }

/* ---------- everyone: what the messages do ---------- */
export function msg(id, d) { const r = get(id); if (!r || !d || typeof d.pid !== 'string') return;
  if (d.k === 'start') { if (P && P.phase !== 'done' && P.pid !== d.pid) return; if (!GAMES[d.g] || !Array.isArray(d.players) || !A.CODE_RE.test(d.host || '')) return;
    const players = d.players.filter(p => p && r.members.some(m => m.c === p.c)).slice(0, 10).map(p => ({ c: p.c, n: memberName(r, p.c), p: (r.members.find(m => m.c === p.c) || {}).p || '👤' }));
    if (!players.some(p => p.c === myCode())) return;
    P = { id, pid: d.pid, host: d.host, g: d.g, players, round: 0, alive: players.map(p => p.c), moves: new Map(), phase: 'intro', mine: null, res: null, w: '' };
    if (d.host !== myCode()) NX.note(`🎲 ${memberName(r, d.host)} started a Play Check in ${r.name}!`, true);
    return paint() }
  if (!P || P.pid !== d.pid) return;
  if (d.k === 'round') { if (!Array.isArray(d.alive)) return; P.round = +d.r || P.round + 1; P.alive = d.alive.filter(c => P.players.some(p => p.c === c)); P.moves = new Map(); P.mine = null; P.res = null;
    P.phase = 'round'; P.t0 = Date.now(); P.go = P.t0 + (+d.go || 0); P.dl = P.t0 + (+d.dl || 10000); P.green = 0; P.early = false; return paint() }
  if (d.k === 'move') { if (+d.r !== P.round || !P.alive.includes(d.c) || P.moves.has(d.c) || P.phase !== 'round') return; const m = d.m;
    if (P.g === 'rps' ? !RPS[m] : P.g === 'dice' ? !(m >= 1 && m <= 6 && m % 1 === 0) : !(m === -1 || (m > 0 && m < 10000))) return;
    P.moves.set(d.c, m); if (P.host === myCode() && P.alive.every(c => P.moves.has(c))) setTimeout(resolve, 400); return paint() }
  if (d.k === 'result') { if (d.r !== P.round || !Array.isArray(d.win)) return; P.phase = 'result'; P.res = { moves: d.moves || {}, win: d.win }; return paint() }
  if (d.k === 'done') { P.phase = 'done'; P.w = d.w; P.wn = memberName(r, d.w) || d.wn; NX.note(`👑 ${P.wn} won the Play Check and is the new Chairman of ${r.name}.`);
    if (d.w === myCode()) NX.note('👑 You won the Play Check — you\'re the Chairman now!', true); paint(); setTimeout(() => { if (P && P.pid === d.pid) close() }, 9000) }
  if (d.k === 'stop') { P.phase = 'done'; P.stopped = d.why || 'The Play Check stopped.'; paint(); setTimeout(() => { if (P && P.pid === d.pid) close() }, 5000) } }
// presence changed: the starter left → it stops; a player left → they're out
export function presence(id) { if (!P || P.id !== id || P.phase === 'done') return; const on = onlineCodes(id);
  if (!on.includes(P.host)) { P.phase = 'done'; P.stopped = `${memberName(get(id) || { members: [] }, P.host)} left, so the Play Check stopped. Anyone can start a new one.`; paint(); return }
  if (P.host === myCode() && P.phase === 'round') { const gone = P.alive.filter(c => !on.includes(c)); if (gone.length && P.alive.filter(c => on.includes(c)).every(c => P.moves.has(c))) setTimeout(resolve, 400) } }
function play(m) { if (!P || P.phase !== 'round' || P.mine != null || !P.alive.includes(myCode())) return; P.mine = m;
  const d = { k: 'move', pid: P.pid, r: P.round, c: myCode(), m }; send(P.id, 'pc', d); msg(P.id, d) }

/* ---------- the Play Check card ---------- */
function css() { if (document.getElementById('nxPcCss')) return; const s = document.createElement('style'); s.id = 'nxPcCss'; s.textContent = `
.nx-pc{position:fixed;inset:0;z-index:2147483300;display:flex;align-items:center;justify-content:center;padding:14px;background:#030614b8;backdrop-filter:blur(6px);font:15px/1.45 Inter,system-ui,-apple-system,Segoe UI,sans-serif;color:#f4f7ff;animation:pcIn .3s ease}
.nx-pc .c{width:min(460px,100%);max-height:92vh;overflow:auto;background:linear-gradient(160deg,#13224d,#0a1430);border:1px solid #ffffff22;border-radius:26px;padding:22px 20px 20px;text-align:center;box-shadow:0 30px 80px #000a,0 0 40px #8cb8ff22;position:relative}
.nx-pc h2{margin:2px 0 4px;font-size:22px}.nx-pc .k{font:800 11px/1 Inter,system-ui,sans-serif;letter-spacing:.16em;color:#8cb8ff;text-transform:uppercase}.nx-pc .m{color:#aebbdc;margin:0 0 12px}
.nx-pc .pl{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:12px 0}.nx-pc .pl div{min-width:64px;padding:8px 6px;border-radius:14px;background:#ffffff0d;border:1px solid #ffffff1a;font-size:12px;font-weight:700;transition:all .3s}
.nx-pc .pl div i{display:block;font-style:normal;font-size:24px;line-height:1.2}.nx-pc .pl div.out{opacity:.35}.nx-pc .pl div.w{border-color:#ffd166;box-shadow:0 0 18px #ffd16655;background:#ffd1661a}
.nx-pc .pl div b{display:block;font-size:20px;min-height:24px}
.nx-pc .ch{display:flex;justify-content:center;gap:10px;margin:10px 0}.nx-pc button{font:inherit;cursor:pointer}
.nx-pc .big{font-size:38px;width:86px;height:86px;border-radius:22px;border:1px solid #ffffff2a;background:#ffffff12;color:#fff;transition:transform .15s,background .2s}.nx-pc .big:hover{transform:translateY(-2px)}.nx-pc .big.on{background:#8cb8ff;border-color:#8cb8ff;transform:scale(1.06)}
.nx-pc .big small{display:block;font-size:11px;font-weight:700;margin-top:-4px}
.nx-pc .tap{width:100%;height:150px;border-radius:22px;border:0;font-size:22px;font-weight:800;color:#fff;background:#b4233a;transition:background .1s;touch-action:manipulation}.nx-pc .tap.go{background:#18b26b}.nx-pc .tap.done{background:#33416a}
.nx-pc .bar{height:5px;border-radius:3px;background:#ffffff1a;overflow:hidden;margin:6px 0 10px}.nx-pc .bar i{display:block;height:100%;background:#8cb8ff;transition:width .25s linear}
.nx-pc .x{position:absolute;right:12px;top:10px;border:0;background:#ffffff14;color:#fff;width:30px;height:30px;border-radius:50%}
.nx-pc .ok{border:0;border-radius:14px;padding:11px 20px;background:#fff;color:#071028;font-weight:800;margin-top:8px}
.nx-pc .crown{font-size:64px;animation:pcCrown .8s cubic-bezier(.2,1.6,.4,1)}
@keyframes pcIn{from{opacity:0}}@keyframes pcCrown{from{transform:scale(.2) rotate(-20deg);opacity:0}}`; document.head.appendChild(s) }
function close() { clearInterval(tick); tick = 0; if (box) box.remove(); box = null; if (P && P.phase === 'done') P = null }
export function paint() { if (!P) return; css();
  if (!box) { box = document.createElement('div'); box.className = 'nx-pc'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Play Check'); document.body.appendChild(box);
    box.addEventListener('pointerdown', e => { const b = e.target.closest('[data-tap]'); if (b) { e.preventDefault(); tapNow() } });
    box.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('[data-tap]')) { e.preventDefault(); tapNow() } });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.rps) play(b.dataset.rps); else if (b.dataset.roll != null) play(1 + crypto.getRandomValues(new Uint8Array(1))[0] % 6); else if (b.dataset.x != null) close() }) }
  if (!tick && P.phase === 'round') tick = setInterval(ticker, 100);
  const r = get(P.id) || { name: 'the room', members: [] }, G = GAMES[P.g], now = Date.now(), inRound = P.alive.includes(myCode());
  const show = c => { if (P.phase === 'result' && P.res && c in P.res.moves) { const m = P.res.moves[c]; return P.g === 'rps' ? RPS[m][0] : P.g === 'dice' ? DIE[m] : m > 0 ? m + ' ms' : 'early' }
    return P.phase === 'round' && P.alive.includes(c) ? (P.moves.has(c) ? '✓' : '…') : '' };
  const players = `<div class="pl">${P.players.map(p => `<div class="${P.phase === 'done' ? (p.c === P.w ? 'w' : 'out') : P.phase === 'result' && P.res ? (P.res.win.includes(p.c) ? 'w' : 'out') : P.alive.includes(p.c) ? '' : 'out'}"><i>${esc(p.p)}</i>${esc(p.n)}${p.c === myCode() ? ' (you)' : ''}<b>${esc(show(p.c))}</b></div>`).join('')}</div>`;
  let body = '';
  if (P.phase === 'intro') body = `<p class="m">${esc(G.how)}</p><p><b>Get ready…</b></p>`;
  else if (P.phase === 'round') { const left = Math.max(0, P.dl - now), pct = Math.round(100 * left / Math.max(1, P.dl - P.t0));
    if (!inRound) body = `<p class="m">You're watching this round.</p>`;
    else if (P.g === 'rps') body = `<div class="ch">${Object.entries(RPS).map(([k, [e, n]]) => `<button class="big${P.mine === k ? ' on' : ''}" data-rps="${k}" ${P.mine ? 'disabled' : ''}>${e}<small>${n}</small></button>`).join('')}</div>`;
    else if (P.g === 'dice') body = P.mine ? `<div class="ch"><div class="big on" style="display:grid;place-items:center;font-size:54px">${DIE[P.mine]}</div></div><p class="m">You rolled ${P.mine}.</p>` : `<div class="ch"><button class="big" data-roll style="width:160px;font-size:20px;font-weight:800">🎲 Roll</button></div>`;
    else { const green = now >= P.go; if (green && !P.green) P.green = performance.now();
      body = P.mine != null ? `<button class="tap done">${P.mine > 0 ? P.mine + ' ms' : 'Too early!'}</button>` : `<button class="tap${green ? ' go' : ''}" data-tap>${green ? 'TAP!' : 'Wait for green…'}</button>` }
    body += `<div class="bar"><i style="width:${pct}%"></i></div><p class="m tm" style="margin:0">${P.mine != null || !inRound ? 'Waiting for the others…' : Math.ceil(left / 1000) + 's'}</p>` }
  else if (P.phase === 'result') { const one = P.res.win.length === 1;
    body = `<p><b>${one ? `${esc(memberName(r, P.res.win[0]))} wins!` : `Tie between ${P.res.win.map(c => esc(memberName(r, c))).join(', ')} — ${esc(G.t)} again!`}</b></p>` }
  else body = P.stopped ? `<p class="m">${esc(P.stopped)}</p><button class="ok" data-x>OK</button>`
    : `<div class="crown">👑</div><h2>${esc(P.wn)}${P.w === myCode() ? ' — that\'s you!' : ''}</h2><p class="m">is the new Chairman of ${esc(r.name)}.</p><button class="ok" data-x>Back</button>`;
  box.innerHTML = `<div class="c">${P.phase === 'done' ? '<button class="x" data-x aria-label="Close">✕</button>' : ''}<div class="k">🎲 Play Check · ${esc(r.name)}</div><h2>${esc(G.t)}</h2>
    <p class="m" style="margin:0">${P.round ? `Round ${P.round} · ` : ''}The winner becomes the Chairman</p>${players}${body}</div>` }
// between changes, only the timer moves (and Quick Tap's light turns green), so buttons aren't rebuilt under a finger
function ticker() { if (!P || P.phase !== 'round' || !box) { clearInterval(tick); tick = 0; return } const now = Date.now();
  if (P.g === 'tap' && now >= P.go && !P.green && P.mine == null) return paint();
  const left = Math.max(0, P.dl - now), i = box.querySelector('.bar i'), t = box.querySelector('.tm');
  if (i) i.style.width = Math.round(100 * left / Math.max(1, P.dl - P.t0)) + '%'; if (t && P.mine == null && P.alive.includes(myCode())) t.textContent = Math.ceil(left / 1000) + 's' }
function tapNow() { if (!P || P.phase !== 'round' || P.mine != null) return; if (Date.now() < P.go || !P.green) return play(-1); play(Math.max(1, Math.round(performance.now() - P.green))) }
