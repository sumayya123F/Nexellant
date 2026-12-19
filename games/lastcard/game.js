// Last Card: the screens (home, setup, rooms, the table, How to Play, the tutorial). The rules are in engine.js, the
// computer players in ai.js, the connections in net.js. The device that runs a game (you against the computers, pass and
// play, or a room's host) changes the state with engine.js; in a room it then sends the whole state to everyone, and
// everyone else only sends what they want to do. If the host leaves, the next player who joined carries on from there.
import * as E from './engine.js';
import * as AI from './ai.js';
import * as N from './net.js';
import { sfx, prefs, setPref, startMusic, stopMusic } from './sound.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const q = new URLSearchParams(location.search);
const FAST = q.has('fast');                     // tests: quick computer players
const BOTS = ['Nova', 'Pixel', 'Orbit', 'Echo', 'Sunny', 'Ziggy', 'Lumi', 'Pip', 'Bolt'];
const SYM = { skip: '⊘', rev: '⇄', d2: '+2', wild: '✦', wd4: '+4', echo: '↻' };
const sym = id => SYM[E.card(id).v] || E.card(id).v;
const COLHEX = { r: '#ef4444', y: '#f5a524', g: '#16a34a', b: '#2563eb' };
const wait = ms => new Promise(r => setTimeout(r, ms));
const MODES = {
  classic: { name: 'Classic', about: 'The rules everyone knows. Match the colour or the number, use action cards, and be the first to empty your hand. Wild Draw Four only when you have no card of the current colour, and draw cards don\'t pile up. 2 to 5 players.' },
  team: { name: 'Team', about: 'Play in 2 to 5 teams, up to 10 players, with teammates sitting apart. Pile up +2 and +4 cards, and play Wild Draw Four any time. When you run out of cards you become a coach: see your teammates\' cards, suggest a card, and once a round take two cards out of a teammate\'s hand. Your team wins when every teammate is out.' } };

/* ---------- little helpers: saved settings, name, coins, toasts ---------- */
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
const testAs = (() => { try { return sessionStorage.getItem('nx-net') === 'local' && sessionStorage.getItem('nx-as') } catch (e) { return '' } })();   // tests: each tab is a different person
function myName() { if (testAs) return N.cleanName(sessionStorage.getItem('lc-name') || testAs); try { return N.cleanName(localStorage.getItem('nexellant-name') || (JSON.parse(localStorage.getItem((window.NX && NX.pkey) || 'nexellant-profile')) || {}).name || '') } catch (e) { return '' } }
const saveName = n => { try { if (testAs) sessionStorage.setItem('lc-name', n); else localStorage.setItem('nexellant-name', n) } catch (e) {} };
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.style.opacity = '1'; clearTimeout(toastT); toastT = setTimeout(() => el.style.opacity = '0', 2600) }
const COIN_DAY = 'nexellant-lastcard-coinday', DAILY = 10;
function reward(amt, why) {
  const today = new Date().toISOString().slice(0, 10), d = load(COIN_DAY, {});
  if (d.d !== today) { d.d = today; d.n = 0 }
  if (d.n >= DAILY) { toast('You\'ve had today\'s 10 coin games. More coins tomorrow!'); return 0 }
  d.n++; save(COIN_DAY, d);
  let c = 0; try { c = Math.max(0, parseInt(localStorage.getItem('nexellant-coins') || '0', 10) || 0) } catch (e) {}
  try { localStorage.setItem('nexellant-coins', String(c + amt)) } catch (e) {}
  sfx('coin'); toast(`+${amt} 🪙 ${why}`); return amt;
}

/* ---------- screens ---------- */
const SCREENS = ['home', 'setup', 'room', 'how', 'table'];
let screen = 'home';
function show(name) {
  screen = name; for (const s of SCREENS) $(s).classList.toggle('hidden', s !== name);
  if (name !== 'table') { $('guide').classList.add('hidden'); window.__lcMusicWanted = false; stopMusic() }
  else { window.__lcMusicWanted = true; startMusic() }
  if (name !== 'table' && name !== 'room') $('chat').classList.add('hidden');
  scrollTo(0, 0); paintAudio();
}
function paintAudio() { for (const id of ['hSfx', 'tSfx']) $(id).classList.toggle('off', !prefs.sfx); for (const id of ['hMusic', 'tMusic']) $(id).classList.toggle('off', !prefs.music) }
for (const id of ['hSfx', 'tSfx']) $(id).onclick = () => { setPref('sfx', !prefs.sfx); paintAudio(); sfx('pop') };
for (const id of ['hMusic', 'tMusic']) $(id).onclick = () => { setPref('music', !prefs.music); if (prefs.music && screen !== 'table') stopMusic(); paintAudio() };

function modal(html, onOpen) { $('modalBox').innerHTML = html; $('modal').classList.remove('hidden'); if (onOpen) onOpen($('modalBox')) }
const closeModal = () => $('modal').classList.add('hidden');

/* ---------- home ---------- */
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => openSetup(b.dataset.mode);
$('hHow').onclick = () => openHow('home'); $('sHow').onclick = () => openHow('setup');
$('hTut').onclick = () => startTutorial();

/* ---------- setup: who's playing ---------- */
const S = Object.assign({ mode: 'classic', way: 'solo', bots: 3, teams: 2, per: 2, target: 0, timer: 0, people: [{ name: '', team: 0 }, { name: '', team: 1 }] }, load('nexellant-lastcard-setup', {}));
S.tw = Object.assign({ weather: false, echo: false, blind: false }, S.tw || {});
// Table twists: three switches, each on or off (the same in a room's settings)
const TWISTS = [['weather', '🌦️ Weather', 'Each round a weather card changes one rule'], ['echo', '↻ Echo cards', 'Copy the last action card played'], ['blind', '🂠 Blind card', 'A face-down card even you can\'t see']];
const twistsField = tw => `<div class="field"><label>Table twists</label><div class="twists">${TWISTS.map(([k, t, d]) => `<button type="button" class="twist" data-tw="${k}" aria-pressed="${!!tw[k]}"><b>${t}</b><small>${d}</small></button>`).join('')}</div></div>`;
function bindTwists(box, tw, done) { for (const b of box.querySelectorAll('[data-tw]')) b.onclick = () => { tw[b.dataset.tw] = !tw[b.dataset.tw]; done() } }
const saveSetup = () => save('nexellant-lastcard-setup', S);
let lobby = null, lobbyRooms = [];
function openSetup(mode) { S.mode = mode; saveSetup(); show('setup'); paintSetup() }
$('sBack').onclick = () => { closeLobby(); show('home') };
for (const b of document.querySelectorAll('[data-way]')) b.onclick = () => { S.way = b.dataset.way; saveSetup(); paintSetup() };
const seg = (key, opts, cur) => `<div class="seg" data-key="${key}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
const LENGTHS = [[0, 'Quick round'], [500, 'Play to 500']], TIMERS = [[0, 'Off'], [10, '10 s'], [20, '20 s'], [30, '30 s']];
const badge = t => { const T = E.TEAMS[t]; return `<span class="badge${t === 4 ? ' night' : ''}" style="background:${T.col}">${T.sym} ${T.name}</span>` };
function paintSetup() {
  $('sTitle').textContent = MODES[S.mode].name; $('sAbout').textContent = MODES[S.mode].about;
  for (const b of document.querySelectorAll('[data-way]')) b.setAttribute('aria-pressed', String(b.dataset.way === S.way));
  const box = $('wayBox'), team = S.mode === 'team', max = E.MAX[S.mode];
  if (S.way !== 'online') closeLobby();
  if (S.way === 'solo') {
    if (team) { S.teams = Math.min(5, Math.max(2, S.teams)); S.per = Math.min(Math.floor(10 / S.teams), Math.max(1, S.per)) }
    else S.bots = Math.min(4, Math.max(1, S.bots));
    box.innerHTML = (team ? `<div class="field"><label>Teams</label>${seg('teams', [[2, '2'], [3, '3'], [4, '4'], [5, '5']], S.teams)}</div>
      <div class="field"><label>Players in each team</label>${seg('per', [[1, '1'], [2, '2'], [3, '3']].filter(([v]) => v * S.teams <= 10), S.per)}</div>
      <p class="muted">You're in ${badge(0)}. Computer players fill the other seats.</p>`
      : `<div class="field"><label>Computer players</label>${seg('bots', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], S.bots)}</div>`) +
      `<div class="field"><label>Game length</label>${seg('target', LENGTHS, S.target)}</div>
      <div class="field"><label>Turn timer</label>${seg('timer', TIMERS, S.timer)}</div>
      ${twistsField(S.tw)}
      <button class="btn main" id="goSolo" style="width:100%">▶ Start</button>`;
    $('goSolo').onclick = startSolo;
  } else if (S.way === 'pass') {
    S.people = S.people.slice(0, max); while (S.people.length < 2) S.people.push({ name: '', team: S.people.length % 2 });
    const left = max - S.people.length; S.bots = Math.min(S.bots, left);
    box.innerHTML = `<p class="muted">Share this device. Your cards stay hidden while you pass it to the next player.</p>
      <div class="people">${S.people.map((p, k) => `<div class="person"><input data-p="${k}" maxlength="16" placeholder="Player ${k + 1}" value="${esc(p.name)}" aria-label="Player ${k + 1} name">
        ${team ? `<button class="btn s" data-pt="${k}" aria-label="Change team">${badge(p.team | 0)}</button>` : ''}
        ${S.people.length > 2 ? `<button class="btn s" data-px="${k}" aria-label="Remove">✕</button>` : ''}</div>`).join('')}</div>
      ${S.people.length < max ? '<button class="btn s" id="addP" style="margin-top:8px">＋ Add a person</button>' : ''}
      <div class="field"><label>Computer players</label>${seg('bots', Array.from({ length: Math.min(4, left) + 1 }, (_, k) => [k, String(k)]), S.bots)}</div>
      ${team ? `<div class="field"><label>Teams</label>${seg('teams', [[2, '2'], [3, '3'], [4, '4'], [5, '5']], S.teams)}</div>` : ''}
      <div class="field"><label>Game length</label>${seg('target', LENGTHS, S.target)}</div>
      <div class="field"><label>Turn timer</label>${seg('timer', TIMERS, S.timer)}</div>
      ${twistsField(S.tw)}
      <button class="btn main" id="goPass" style="width:100%">▶ Start</button>`;
    for (const i of box.querySelectorAll('[data-p]')) i.oninput = () => { S.people[+i.dataset.p].name = N.cleanName(i.value); saveSetup() };
    for (const b of box.querySelectorAll('[data-pt]')) b.onclick = () => { const p = S.people[+b.dataset.pt]; p.team = ((p.team | 0) + 1) % S.teams; saveSetup(); paintSetup() };
    for (const b of box.querySelectorAll('[data-px]')) b.onclick = () => { S.people.splice(+b.dataset.px, 1); saveSetup(); paintSetup() };
    if ($('addP')) $('addP').onclick = () => { S.people.push({ name: '', team: S.people.length % S.teams }); saveSetup(); paintSetup() };
    $('goPass').onclick = startPass;
  } else if (S.way === 'online') {
    box.innerHTML = nameField() + (N.canOnline() ? `<div class="row" style="margin:6px 0 4px"><button class="btn main grow" id="mkPub">🌍 Make a public room</button><button class="btn blue grow" id="mkPriv">🔒 Make a private room</button></div>
      <p class="muted" style="font-size:13px">Public rooms show in the list below. Private rooms need their code.</p>
      <div class="field"><label for="joinCode">Join a private room</label><div class="row"><input id="joinCode" class="grow" maxlength="6" placeholder="Room code" autocomplete="off" style="text-transform:uppercase;min-height:46px;border-radius:12px;border:1px solid var(--line);background:var(--panel2);padding:8px 12px"><button class="btn" id="joinGo">Join</button></div></div>
      <h3 style="margin-top:14px">Public rooms</h3><div class="rooms" id="roomList"><p class="muted">Looking for rooms…</p></div>`
      : '<p>Online rooms need the internet. You can still play against the computers, pass and play, or play nearby.</p>');
    bindName();
    if (N.canOnline()) {
      $('mkPub').onclick = () => makeRoom(true); $('mkPriv').onclick = () => makeRoom(false);
      $('joinGo').onclick = () => joinRoom($('joinCode').value); $('joinCode').onkeydown = e => { if (e.key === 'Enter') joinRoom($('joinCode').value) };
      openLobby();
    }
  } else {
    box.innerHTML = nameField() + `<p class="muted">Phones and computers next to each other play together with no internet. Join the same Wi-Fi or one phone's hotspot. One device makes the game, the others join by scanning a code.</p>
      <div class="row"><button class="btn main grow" id="nbHost">📶 Make a nearby game</button><button class="btn blue grow" id="nbJoin">Join nearby</button></div>`;
    bindName(); $('nbHost').onclick = () => nearbyRoom('host'); $('nbJoin').onclick = () => nearbyRoom('guest');
  }
  for (const g of box.querySelectorAll('.seg[data-key]')) for (const b of g.querySelectorAll('button')) b.onclick = () => { S[g.dataset.key] = +b.dataset.v; saveSetup(); paintSetup() };
  bindTwists(box, S.tw, () => { saveSetup(); paintSetup() });
}
const nameField = () => `<div class="field"><label for="myName">Your name</label><input id="myName" maxlength="16" autocomplete="nickname" placeholder="Your name" value="${esc(myName())}"></div>`;
function bindName() { const i = $('myName'); if (i) i.oninput = () => saveName(N.cleanName(i.value)) }
function needName() { const n = myName(); if (!n) { toast('Type your name first.'); const i = $('myName'); if (i) i.focus(); return '' } return n }

/* ---------- starting a game on this device ---------- */
// a new round's weather card is shown as it starts (the deal itself has its own sound)
const seen0 = s => { const e = s.ev[s.ev.length - 1]; return e && e.t === 'weather' ? s.n - 1 : s.n };
let G = null;    // the game on the screen: {kind:'solo'|'pass'|'tut'|'room', s, host, me, seen, ...}
function seatsSolo() {
  if (S.mode === 'team') {
    const out = [{ id: 'you', name: 'You', team: 0 }]; let b = 0;
    for (let t = 0; t < S.teams; t++) for (let k = t === 0 ? 1 : 0; k < S.per; k++) out.push({ id: 'bot' + b, name: BOTS[b++], bot: true, team: t });
    return out;
  }
  return [{ id: 'you', name: 'You' }, ...Array.from({ length: S.bots }, (_, k) => ({ id: 'bot' + k, name: BOTS[k], bot: true }))];
}
function fillBotTeams(players, nBots, nTeams) {
  const count = t => players.filter(p => p.team === t).length;
  for (let k = 0; k < nBots; k++) { let best = 0; for (let t = 1; t < nTeams; t++) if (count(t) < count(best)) best = t; players.push({ id: 'bot' + k, name: BOTS[k], bot: true, team: best }) }
  return players;
}
function startSolo() { begin({ kind: 'solo', me: 'you', players: seatsSolo(), mode: S.mode, target: S.target, timer: S.timer, tw: S.tw }) }
function startPass() {
  const seen = new Set(), people = S.people.map((p, k) => { let n = N.cleanName(p.name) || 'Player ' + (k + 1), m = n, j = 2; while (seen.has(m.toLowerCase())) m = n + ' ' + j++; seen.add(m.toLowerCase()); return { id: 'p' + k, name: m, team: (p.team | 0) % S.teams } });
  const team = S.mode === 'team';
  let players = team ? fillBotTeams(people, S.bots, S.teams) : [...people, ...Array.from({ length: S.bots }, (_, k) => ({ id: 'bot' + k, name: BOTS[k], bot: true }))];
  if (team && new Set(players.map(p => p.team)).size < 2) return toast('Put people in at least two different teams.');
  begin({ kind: 'pass', me: null, players, mode: S.mode, target: S.target, timer: S.timer, tw: S.tw });
}
function begin(o) {
  const s = E.newGame({ mode: o.mode, players: o.players, target: o.target, timer: o.timer, tw: o.tw, seed: (Math.random() * 2 ** 31) | 0 });
  G = { kind: o.kind, s, host: true, me: o.me, seen: seen0(s), rewarded: '', lastTurnKey: '', deadline: 0, gid: N.uid() };
  if (o.kind === 'pass') { G.me = s.seats[s.turn].bot ? s.seats.find(x => !x.bot).id : s.seats[s.turn].id; G.cover = G.me }
  openTable(); sfx('deal'); commit();
}

/* ---------- the table ---------- */
function openTable() { show('table'); closeModal(); $('tChat').classList.toggle('hidden', !(G && G.kind === 'room')); $('tName').textContent = 'Last Card · ' + MODES[G.s.mode].name }
const seatOf = id => G && G.s ? G.s.seats.findIndex(x => x.id === id) : -1;
const meIdx = () => seatOf(G.me);
const isMyTurn = () => { const i = meIdx(); return i >= 0 && G.s.turn === i && !G.s.over && !G.cover };
const teamCol = (s, i) => s.mode === 'team' ? s.teams[s.seats[i].team].col : null;
function cardHtml(id, cls = '', attrs = '') {
  const k = E.card(id), c = k.c || 'w', s = sym(id), small = k.v === 'wild' ? '✦' : s;
  return `<button class="card ${c}${k.v === 'echo' ? ' echo' : ''} ${cls}" ${attrs} aria-label="${esc(E.cardName(id))}">${c === 'w' ? '<i class="gem"></i>' : ''}<span class="big">${k.v === 'wild' ? '' : s}</span><span class="cs tl">${small}</span><span class="cs br">${small}</span><i class="sh"></i></button>`;
}
const backHtml = (cls = '') => `<div class="card back ${cls}"><i class="gem"></i><span class="lc">LC</span><i class="sh"></i></div>`;
// the Blind card: face down, even to you
const blindHtml = (cls = '', attrs = '') => `<button class="card back blind ${cls}" ${attrs} aria-label="Your blind card (face down)"><i class="gem"></i><span class="lc">?</span><i class="sh"></i></button>`;
const faceHtml = (id, cls, attrs) => E.isBlind(G.s, id) ? blindHtml(cls, attrs) : cardHtml(id, cls, attrs);
const fogged = () => G && G.s && G.s.weather === 'fog' && !G.s.over;
const ORDER = { r: 0, y: 1, g: 2, b: 3, null: 4 }, VORD = v => /^\d$/.test(v) ? +v : { skip: 10, rev: 11, d2: 12, wild: 13, wd4: 14 }[v];
const VORD2 = v => v === 'echo' ? 12.5 : VORD(v);
const sortHand = h => h.slice().sort((a, b) => (E.isBlind(G.s, a) - E.isBlind(G.s, b)) || ORDER[E.card(a).c] - ORDER[E.card(b).c] || VORD2(E.card(a).v) - VORD2(E.card(b).v) || a - b);

function paint() {
  if (!G || screen !== 'table') return;
  const s = G.s, mi = meIdx(), L = s.seats.length, my = mi >= 0 ? s.seats[mi] : null;
  // the others, in turn order after you
  const order = mi >= 0 ? Array.from({ length: L - 1 }, (_, k) => (mi + 1 + k) % L) : s.seats.map((_, k) => k);
  $('opps').innerHTML = order.map(i => {
    const x = s.seats[i], n = x.hand.length, tc = teamCol(s, i), turn = s.turn === i && !s.over;
    const tag = x.out ? '<span class="ltag" style="background:#c3ccd8">🧢 Coach</span>' : n === 1 ? '<span class="ltag">Last card!</span>' : '';
    return `<div class="opp${turn ? ' turn' : ''}${x.out ? ' out' : ''}" data-seat="${esc(x.id)}" style="--tc:${tc || 'transparent'}"${tc ? ` title="Team ${esc(s.teams[x.team].name)}"` : ''}>${tag}
      <div class="av">${esc((x.name[0] || '?').toUpperCase())}</div><div class="nm">${tc ? `<span class="tsym" style="color:${tc}">${s.teams[x.team].sym}</span> ` : ''}${esc(x.name)}${x.bot ? ' 🤖' : ''}</div>
      <div class="backs">${'<i></i>'.repeat(Math.min(n, 8))}</div><div class="cnt">${x.out ? 'out' : n + (n === 1 ? ' card' : ' cards')}</div>${turn && G.deadline ? '<div class="ring" data-ring></div>' : ''}</div>`;
  }).join('');
  for (const el of $('opps').querySelectorAll('.opp')) el.onclick = () => { const i = seatOf(el.dataset.seat); if (s.open === i) act({ act: 'catch', who: el.dataset.seat }) };
  // piles
  const myTurn = isMyTurn(), canDraw = myTurn && s.drew == null;
  $('deck').innerHTML = backHtml(); $('deck').classList.toggle('can', canDraw && !E.playable(s, mi).length || !!(canDraw && s.pile));
  $('deck').setAttribute('aria-label', s.pile ? `Take ${s.pile.n} cards` : 'Draw a card');
  const tops = s.discard.slice(-3);
  $('disc').innerHTML = `<div class="colorRing" style="--cc:${COLHEX[s.color] || '#fff'}"></div>` + (fogged() ? `<div class="card back fogCard" style="--cc:${COLHEX[s.color] || '#fff'}"><i class="gem"></i><span class="lc">🌫️</span><i class="sh"></i></div>` : '') + (fogged() ? [] : tops).map((id, k) => cardHtml(id, '', `tabindex="-1" style="transform:rotate(${((id * 37) % 21) - 10}deg) translate(${(k - tops.length + 1) * 3}px,${(k - tops.length + 1) * 2}px)"`)).join('') + (s.pile ? `<div class="pileTag">+${s.pile.n}</div>` : '');
  $('dir').classList.toggle('ccw', s.dir < 0);
  const W = s.weather && E.WEATHER[s.weather];
  $('tInfo').innerHTML = (s.mode === 'team' && my ? badge(my.team) + ' ' : '') + (s.target ? `Round ${s.round} · to ${s.target}` : '') +
    (W ? ` <button class="wchip" id="wChip" title="${esc(W.tip)}">${W.e} ${W.name}${s.weather === 'wind' ? ` · ${3 - (s.wt % 3)}` : ''}</button>` : '');
  if ($('wChip')) $('wChip').onclick = () => toast(`${W.e} ${W.name}: ${W.tip}`);
  // what's happening
  const who = s.seats[s.turn], tl = G.deadline ? Math.max(0, Math.ceil((G.deadline - Date.now()) / 1000)) : 0;
  let st = '', sub = '';
  if (s.over) st = E.winnerName(s) + (s.over.why === 'left' ? ' win: everyone else left.' : ' won the round!');
  else if (G.cover) st = 'Pass the device…';
  else if (myTurn) {
    st = 'Your turn' + (tl ? ` · ⏱ ${tl}` : '');
    sub = s.pile ? `Add a ${s.pile.top === 'd2' ? '+2 or +4' : '+4'}, or take the ${s.pile.n} cards.` : s.drew != null ? 'Play the card you drew, or tap Pass.'
      : my.hand.length && my.hand.every(id => E.isBlind(s, id)) ? 'Only your blind card is left: tap it to flip it. If it fits, you score double!'
      : fogged() ? `Fog: match ${E.CNAME[s.color]}, or guess the hidden card (a wrong guess costs a card).`
      : `Match ${E.CNAME[s.color]}${/^\d$/.test(E.card(E.top(s)).v) || E.card(E.top(s)).c ? ' or ' + sym(E.top(s)) : ''}, or draw a card.`;
  } else if (my && my.out) { st = `🧢 You're out: you're a coach now.`; sub = `${esc(who.name)} is playing.` }
  else st = `${who.name} is playing…` + (tl && !who.bot ? ` ⏱ ${tl}` : '');
  $('status').innerHTML = `${esc(st)}${sub ? `<small>${esc(sub)}</small>` : ''}`;
  // buttons
  const acts = [];
  if (myTurn) {
    if (s.drew != null) acts.push('<button class="btn" data-a="pass">Pass</button>');
    else acts.push(`<button class="btn" data-a="draw">${s.pile ? `Take ${s.pile.n}` : 'Draw'}</button>`);
  }
  if (my && !my.out && !s.over && ((my.hand.length === 2 && myTurn && !my.called) || s.open === mi)) acts.push('<button class="btn call" data-a="call">Last card!</button>');
  if (s.open != null && s.open !== mi && mi >= 0 && !E.mates(s, mi, s.open) && !s.over) acts.push(`<button class="btn catch" data-a="catch" data-who="${esc(s.seats[s.open].id)}">Catch ${esc(s.seats[s.open].name)}!</button>`);
  $('acts').innerHTML = acts.join('');
  for (const b of $('acts').querySelectorAll('[data-a]')) b.onclick = () => act(b.dataset.a === 'catch' ? { act: 'catch', who: b.dataset.who } : { act: b.dataset.a });
  // your hand
  const hand = $('hand');
  if (my && !G.cover) {
    const hint = s.hint && s.hint[my.id];
    const looks = id => fogged() && !E.isBlind(s, id) && !s.pile && s.drew == null ? !E.card(id).c || E.card(id).c === s.color : E.canPlay(s, mi, id);   // in Fog you only know the colour
    hand.innerHTML = sortHand(my.hand).map(id => faceHtml(id, (myTurn ? (looks(id) ? 'can' : 'dim') : '') + (hint && hint.card === id ? ' tip' : ''), `data-id="${id}"`)).join('') || '<span class="muted">No cards left!</span>';
    hand.classList.toggle('few', my.hand.length <= 5);
    for (const b of hand.querySelectorAll('[data-id]')) b.onclick = () => tapCard(+b.dataset.id, b);
  } else hand.innerHTML = '';
  paintCoach();
  if (G.tut) tutFocus();
}
$('deck').onclick = () => { if (G && isMyTurn()) act({ act: 'draw' }) };

// a coach: a player who is out sees their teammates' cards, suggests one, and once a round takes two away
function paintCoach() {
  const s = G.s, mi = meIdx(), box = $('coach');
  if (mi < 0 || s.mode !== 'team' || !s.seats[mi].out || s.over || G.kind === 'pass') { box.innerHTML = ''; return }
  const me = s.seats[mi], mates = s.seats.map((x, i) => i).filter(i => i !== mi && E.mates(s, mi, i) && !s.seats[i].out);
  const pick = G.take || null;
  box.innerHTML = `<div class="coach"><h4>🧢 Coach your team ${pick ? '<span class="muted">Tap two cards to take, then tap Take</span>' : `<button class="btn s" id="take2" ${me.took ? 'disabled' : ''}>${me.took ? 'Take two: used' : '✋ Take two'}</button>`}
    ${pick ? `<button class="btn s main" id="take2go" ${pick.ids.length === 2 ? '' : 'disabled'}>Take</button><button class="btn s" id="take2x">Cancel</button>` : ''}</h4>
    ${mates.map(i => { const x = s.seats[i], turn = s.turn === i, h = s.hint && s.hint[x.id];
      return `<div><b>${esc(x.name)}</b> <span class="muted" style="font-size:12px">${turn ? '· their turn: tap a card to suggest it' : ''}</span><div class="mates">${sortHand(x.hand).map(id => faceHtml(id, (h && h.card === id ? 'tip ' : '') + (pick && pick.who === x.id && pick.ids.includes(id) ? 'pick' : ''), `data-mate="${esc(x.id)}" data-c="${id}"`)).join('')}</div></div>` }).join('')}</div>`;
  if ($('take2')) $('take2').onclick = () => { G.take = { who: null, ids: [] }; paint() };
  if ($('take2x')) $('take2x').onclick = () => { G.take = null; paint() };
  if ($('take2go')) $('take2go').onclick = () => { const t = G.take; G.take = null; act({ act: 'take2', who: t.who, cards: t.ids }) };
  for (const b of box.querySelectorAll('[data-c]')) b.onclick = () => {
    const id = +b.dataset.c, who = b.dataset.mate;
    if (G.take) { const t = G.take; if (t.who !== who) { t.who = who; t.ids = [] } const k = t.ids.indexOf(id); if (k >= 0) t.ids.splice(k, 1); else if (t.ids.length < 2) t.ids.push(id); paint(); return }
    if (s.seats[s.turn].id === who) act({ act: 'suggest', who, card: id }); else toast('You can suggest a card when it\'s their turn.');
  };
}

let lastRect = null;
function tapCard(id, el) {
  const s = G.s, mi = meIdx();
  if (!isMyTurn()) { toast(s.over ? 'The round is over.' : 'Wait for your turn.'); return }
  if (E.isBlind(s, id)) { if (!E.canPlay(s, mi, id)) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); sfx('bad'); toast('Your blind card can only be played last, when it\'s the only card you have.'); return }
    lastRect = el.getBoundingClientRect(); return act({ act: 'play', card: id }) }
  // Fog: a coloured card that might match the hidden number is a guess (a wrong one costs a card and your turn)
  if (fogged() && !E.canPlay(s, mi, id) && !s.pile && s.drew == null && E.card(id).c && E.card(id).c !== s.color) { lastRect = el.getBoundingClientRect(); return act({ act: 'play', card: id }) }
  if (!E.canPlay(s, mi, id)) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); sfx('bad');
    const k = E.card(id); toast(s.pile ? `Add a ${s.pile.top === 'd2' ? '+2 or +4' : '+4'}, or take the cards.` : k.v === 'wd4' && !s.rules.d4Any ? 'Wild Draw Four only works when you have no ' + E.CNAME[s.color] + ' card.' : s.drew != null ? 'You can only play the card you just drew.' : 'That card doesn\'t match.'); return }
  lastRect = el.getBoundingClientRect();
  if (E.isWild(id)) return pickColour(c => act({ act: 'play', card: id, color: c }));
  act({ act: 'play', card: id });
}
function pickColour(done) {
  modal(`<h2>Choose a colour</h2><p class="muted">Which colour should the next player match?</p><div class="colors">${E.COLORS.map(c => `<button class="${c}" data-c="${c}">${E.CNAME[c]}</button>`).join('')}</div><button class="btn" id="cBack">Keep the card</button>`,
    b => { for (const x of b.querySelectorAll('[data-c]')) x.onclick = () => { closeModal(); done(x.dataset.c) }; b.querySelector('#cBack').onclick = closeModal });
}

/* ---------- doing things: on the host's device the rules run here; anyone else sends it to the host ---------- */
function act(a) {
  if (!G) return;
  if (G.tut && !tutAllow(a)) return;
  if (!G.host) { R.gch.send('a', a); return }
  const r = doAct(meIdx(), a);
  if (!r.ok) { sfx('bad'); toast(r.err); return }
  commit();
}
function doAct(i, a) {
  const s = G.s; if (i < 0) return { ok: false, err: 'You\'re watching this game.' };
  switch (a.act) {
    case 'play': return E.play(s, i, +a.card, a.color);
    case 'draw': return E.drawCard(s, i);
    case 'pass': return E.pass(s, i);
    case 'call': return E.call(s, i);
    case 'catch': return E.catchOut(s, i, seatOf(a.who));
    case 'suggest': return E.suggest(s, i, seatOf(a.who), +a.card);
    case 'take2': return E.takeTwo(s, i, seatOf(a.who), (a.cards || []).map(Number));
  }
  return { ok: false, err: 'Not now.' };
}
// after every change on the host: send it, show it, and set up what happens next (computer players, the timer)
function commit() {
  const s = G.s;
  // a new turn: the timer starts again
  const key = s.round + ':' + s.turn + ':' + !!s.over;
  if (key !== G.lastTurnKey) { G.lastTurnKey = key; G.deadline = s.timer && !s.over && !s.seats[s.turn].bot && !G.tut ? Date.now() + s.timer * 1000 : 0 }
  if (G.kind === 'pass' && !s.over) { const x = s.seats[s.turn]; if (!x.bot && x.id !== G.me) { G.me = x.id; G.cover = x.id } }
  if (G.kind === 'room' && G.host) R.gch.send('st', { s, gid: G.gid, left: G.deadline ? G.deadline - Date.now() : 0 });
  view();
  schedule();
}
// show the newest state: sounds and moving cards for what just happened, then the table
function view() {
  const s = G.s, fresh = s.ev.filter(e => e.n > G.seen);
  const wasMine = G.wasMine;
  paint();
  if (fresh.length) effects(fresh);
  G.seen = s.n;
  G.wasMine = isMyTurn(); if (G.wasMine && !wasMine && !fresh.some(e => e.t === 'deal')) sfx('turn');
  if (G.cover) showCover(); else $('cover').classList.add('hidden');
  if (s.over && G.shownOver !== s.n) { G.shownOver = s.n; setTimeout(() => G && G.s === s && s.over && endOfRound(), 900) }
}

/* ---------- moving cards and little bursts ---------- */
const rectOf = id => { const el = id === G.me ? $('hand') : document.querySelector(`.opp[data-seat="${CSS.escape(id)}"]`); return el ? el.getBoundingClientRect() : null };
function fly(html, from, to, ms = 380) {
  if (!from || !to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const d = document.createElement('div'); d.innerHTML = html; const el = d.firstElementChild; el.classList.add('fly'); document.body.appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight, fx = from.left + from.width / 2 - w / 2, fy = from.top + from.height / 2 - h / 2, tx = to.left + to.width / 2 - w / 2, ty = to.top + to.height / 2 - h / 2;
  el.style.left = '0'; el.style.top = '0';
  const a = el.animate([{ transform: `translate(${fx}px,${fy}px) rotate(-8deg) scale(.9)` }, { transform: `translate(${tx}px,${ty}px) rotate(4deg) scale(1)` }], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' });
  a.onfinish = () => el.remove(); setTimeout(() => el.remove(), ms + 200);
}
function burst(text, rect, col) {
  if (!rect) return; const b = document.createElement('div'); b.className = 'burst'; b.textContent = text; if (col) b.style.color = col;
  b.style.left = rect.left + rect.width / 2 + 'px'; b.style.top = rect.top + rect.height / 2 + 'px'; document.body.appendChild(b); setTimeout(() => b.remove(), 1000);
}
function ripple(col) { const r = $('disc').getBoundingClientRect(), d = document.createElement('div'); d.className = 'ripple'; d.style.setProperty('--cc', col); d.style.left = r.left + r.width / 2 + 'px'; d.style.top = r.top + r.height / 2 + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1000) }
function confetti() { const cs = Object.values(COLHEX); for (let k = 0; k < 70; k++) { const c = document.createElement('i'); c.className = 'confetti'; c.style.left = Math.random() * 100 + 'vw'; c.style.background = cs[k % 4]; c.style.animationDuration = 1.6 + Math.random() * 1.6 + 's'; c.style.animationDelay = Math.random() * .5 + 's'; document.body.appendChild(c); setTimeout(() => c.remove(), 4000) } }
function effects(evs) {
  const s = G.s, seat = i => s.seats[i] ? s.seats[i].id : null, disc = $('disc').getBoundingClientRect(), deck = $('deck').getBoundingClientRect();
  let delay = 0;
  for (const e of evs.slice(-8)) {
    const later = fn => setTimeout(fn, delay);
    if (e.t === 'play') {
      const from = seat(e.seat) === G.me && lastRect ? lastRect : rectOf(seat(e.seat)); lastRect = null;
      later(() => fly(cardHtml(e.card), from, disc)); const v = E.card(e.card).v;
      later(() => { sfx(v === 'wild' || v === 'wd4' ? 'wild' : 'play'); if (!E.card(e.card).c) ripple(COLHEX[e.color]) }); delay += 160;
    } else if (e.t === 'draw') { const to = rectOf(seat(e.seat)); for (let k = 0; k < Math.min(e.n, 6); k++) setTimeout(() => fly(backHtml(), deck, to, 320), delay + k * 70); later(() => { sfx(e.forced ? 'plus' : 'draw'); if (e.forced) burst('+' + e.n, rectOf(seat(e.seat)), '#ff6b7a') }); delay += 120 }
    else if (e.t === 'skip') later(() => { sfx('skip'); burst('⊘', rectOf(seat(e.seat))) });
    else if (e.t === 'rev') later(() => { sfx('rev'); burst('⇄', disc) });
    else if (e.t === 'pile') later(() => { sfx('plus'); burst('+' + e.n, disc, '#ffd66e') });
    else if (e.t === 'call') later(() => { sfx('call'); burst('Last card!', rectOf(seat(e.seat)), '#ffd66e') });
    else if (e.t === 'catch') later(() => { sfx('catch'); burst('Caught!', rectOf(seat(e.seat)), '#ff6b7a'); toast(`${s.seats[e.by] ? s.seats[e.by].name : 'Someone'} caught ${s.seats[e.seat] ? s.seats[e.seat].name : 'someone'}: +2 cards!`) });
    else if (e.t === 'out' && s.mode === 'team') later(() => { sfx('out'); toast(seat(e.seat) === G.me ? 'You\'re out of cards! Now coach your team.' : `${s.seats[e.seat].name} is out and can coach the team!`) });
    else if (e.t === 'deal') later(() => sfx('deal'));
    else if (e.t === 'hint' && seat(e.seat) === G.me) later(() => toast(`🧢 ${s.seats[e.coach].name} suggests a card (it glows).`));
    else if (e.t === 'take2') later(() => { sfx('pop'); toast(`✋ ${s.seats[e.coach].name} took two cards out of ${s.seats[e.seat].name}'s hand!`) });
    else if (e.t === 'leave') later(() => toast(`${e.name} left. Their cards went back in the deck.`));
    else if (e.t === 'timeout') later(() => toast(`⏱ Time's up for ${s.seats[e.seat] ? s.seats[e.seat].name : 'them'}: a card was drawn.`));
    else if (e.t === 'reshuffle') later(() => toast('The played cards were shuffled into a new draw pile.'));
    else if (e.t === 'weather') later(() => { const W = E.WEATHER[e.w]; sfx('rev'); burst(W.e + ' ' + W.name, disc, '#bfe3ff'); toast(`${W.e} ${W.name} this round: ${W.tip}`) });
    else if (e.t === 'wind') later(() => { sfx('rev'); burst('🌬️', disc); toast('🌬️ The wind turned the table round!') });
    else if (e.t === 'swap') later(() => { sfx('catch'); burst('🔥', rectOf(seat(e.seat)), '#ff9f43'); toast(`🔥 Heatwave! ${s.seats[e.seat] ? s.seats[e.seat].name : 'Someone'} swapped hands with ${s.seats[e.with] ? s.seats[e.with].name : 'someone'}.`) });
    else if (e.t === 'echo') later(() => { sfx('pop'); burst(e.v ? '↻ ' + ({ skip: 'Skip', rev: 'Reverse', d2: '+2', wd4: '+4' })[e.v] : '↻', disc, '#c9b6ff'); if (e.v) toast(`↻ Echo copied the ${({ skip: 'Skip', rev: 'Reverse', d2: 'Draw Two', wd4: 'Wild Draw Four' })[e.v]}!`) });
    else if (e.t === 'blind') later(() => { sfx('wild'); burst('🂠 Fits!', disc, '#ffd66e'); toast(`🂠 ${seat(e.seat) === G.me ? 'Your' : (s.seats[e.seat] ? s.seats[e.seat].name + '’s' : 'A')} blind card was ${E.cardName(e.card)}, and it fits!`) });
    else if (e.t === 'blindmiss') later(() => { sfx('bad'); toast(`🂠 ${seat(e.seat) === G.me ? 'Your' : (s.seats[e.seat] ? s.seats[e.seat].name + '’s' : 'A')} blind card was ${E.cardName(e.card)}. It doesn’t fit: it stays in the hand, plus one card.`) });
    else if (e.t === 'fogmiss') later(() => { sfx('bad'); burst('🌫️ +1', rectOf(seat(e.seat)), '#ff6b7a'); toast(`🌫️ ${seat(e.seat) === G.me ? 'Your' : (s.seats[e.seat] ? s.seats[e.seat].name + '’s' : 'A')} guess in the fog didn’t match: +1 card.`) });
  }
}

/* ---------- computer players and the timer (on the host's device only) ---------- */
let botT = 0, catchT = 0, clockT = 0;
const D = ms => FAST ? Math.min(ms, 60) : ms;
function schedule() {
  clearTimeout(botT); clearTimeout(catchT);
  if (!G || !G.host || G.tut) return;
  const s = G.s; if (s.over) return;
  const x = s.seats[s.turn];
  if (x.bot) botT = setTimeout(botMove, D(s.drew != null ? 650 : 900 + Math.random() * 500));
  // a computer player catches someone who forgot to call (after a moment, so people get a chance first)
  if (s.open != null) { const who = s.open, by = s.seats.findIndex((y, i) => y.bot && i !== who && !E.mates(s, i, who));
    if (by >= 0) catchT = setTimeout(() => { if (G && G.s === s && s.open === who && !s.over) { E.catchOut(s, by, who); commit() } }, D(1700 + Math.random() * 1200)) }
  // computer coaches help a teammate whose turn it is
  if (s.mode === 'team' && !x.bot) for (let c = 0; c < s.seats.length; c++) { const y = s.seats[c];
    if (y.bot && y.out && E.mates(s, c, s.turn) && !(s.hint && s.hint[x.id])) { const id = AI.tip(s, s.turn); if (id != null) setTimeout(() => { if (G && G.s === s && s.seats[s.turn] === x && !s.over) { E.suggest(s, c, s.turn, id); commit() } }, D(1200)); break } }
}
function botMove() {
  if (!G || !G.host) return; const s = G.s, i = s.turn, x = s.seats[i]; if (!x.bot || s.over) return;
  // a computer coach may take two cards out of this teammate's hand first
  if (s.mode === 'team' && x.hand.length >= 4) for (let c = 0; c < s.seats.length; c++) if (s.seats[c].bot && s.seats[c].out && !s.seats[c].took && E.mates(s, c, i)) { const two = AI.takePick(s, i); if (two) E.takeTwo(s, c, i, two); break }
  if (x.hand.length === 2 && !x.called && Math.random() < .85) E.call(s, i);
  const h = s.hint && s.hint[x.id];
  let m = h && E.canPlay(s, i, h.card) ? { t: 'play', card: h.card, color: AI.bestColour(x.hand, h.card) } : AI.choose(s, i);
  const r = m.t === 'play' ? E.play(s, i, m.card, m.color) : m.t === 'draw' ? E.drawCard(s, i) : E.pass(s, i);
  if (!r.ok) { if (s.drew != null) E.pass(s, i); else E.drawCard(s, i) }
  commit();
}
// the timer: when it runs out, the game draws a card for that player and moves on
clockT = setInterval(() => {
  if (!G || screen !== 'table' || !G.deadline || G.s.over) return;
  const left = G.deadline - Date.now();
  for (const r of document.querySelectorAll('[data-ring]')) r.style.boxShadow = `0 0 0 3px ${left < 5000 ? '#ff6b7a' : '#ffd66e'}`;
  if (isMyTurn() && left > 0 && left < 5200 && Math.floor(left / 1000) !== G.lastTick) { G.lastTick = Math.floor(left / 1000); sfx('tick') }
  const st = $('status'); if (st.firstChild && st.firstChild.nodeType === 3) st.firstChild.textContent = st.firstChild.textContent.replace(/⏱ \d+/, '⏱ ' + Math.max(0, Math.ceil(left / 1000)));
  if (left <= 0 && G.host && !G.cover) { const i = G.s.turn; G.deadline = 0; E.timeout(G.s, i); commit() }
}, 250);

/* ---------- pass and play: a cover between players ---------- */
function showCover() {
  const x = G.s.seats[seatOf(G.cover)]; if (!x) { G.cover = null; return }
  $('cover').innerHTML = `<div class="box"><p class="muted">PASS AND PLAY</p><h2>Pass to ${esc(x.name)}</h2><p class="muted">Only ${esc(x.name)} should look now.</p><button class="btn main" id="coverGo">I'm ${esc(x.name)}: show my cards</button></div>`;
  $('cover').classList.remove('hidden'); $('coverGo').onclick = () => { G.cover = null; G.lastTurnKey = ''; commit() };
}

/* ---------- the end of a round ---------- */
function endOfRound() {
  const s = G.s, o = s.over, mi = meIdx(); if (!o) return;
  const mine = mi >= 0 && (s.mode === 'team' ? s.seats[mi] && s.seats[mi].team === o.team : o.id === G.me);
  if (G.kind !== 'pass' && G.kind !== 'tut') { if (mine) { confetti(); sfx('win') } else sfx('lose') } else { confetti(); sfx('win') }
  // coins: only for your own win, once per round, not in pass and play or the tutorial
  const rk = s.round + ':' + s.n;
  // across the games (nx/across.js): a round played to the end, and your own win
  if (G.kind !== 'tut' && G.across !== rk && o.why !== 'left' && o.why !== 'empty' && window.NX && NX.did) { G.across = rk; NX.did('round'); if (mine && G.kind !== 'pass') NX.did('win') }
  if (mine && G.rewarded !== rk && (G.kind === 'solo' || G.kind === 'room') && o.why !== 'left') {
    G.rewarded = rk;
    if (s.target) { if (o.match) reward(40, 'for winning to ' + s.target + '!') }
    else if (s.mode === 'team') reward(15, 'for your team\'s win!');
    else reward(G.kind === 'solo' ? 10 : 20, 'for winning!');
  }
  if (G.tut) return tutEnd();
  const rows = E.scoreRows(s), host = G.host, title = o.why === 'empty' ? 'Everyone left' : mine && G.kind !== 'pass' ? (s.mode === 'team' ? 'Your team won! 🎉' : 'You won! 🎉') : E.winnerName(s) + (s.mode === 'team' || /^You$/.test(E.winnerName(s)) ? ' won!' : ' wins!');
  const next = o.match ? (host ? `<button class="btn main" id="again">Play again</button>` : '<p class="muted">Waiting for the host to start a new game…</p>') : (host ? `<button class="btn main" id="nextR">Next round</button>` : '<p class="muted">Waiting for the host to start the next round…</p>');
  modal(`<h2>${esc(title)}</h2><p class="muted">${o.blind ? '🂠 Went out on the blind card: double points! ' : ''}${o.pts ? `+${o.pts} points from the cards left in the other hands.` : ''}${s.target && !o.match ? ` First to ${s.target} wins.` : ''}</p>
    <table class="score">${rows.map(r => `<tr><td>${r.team != null ? badge(r.team) : esc(r.name)}</td><td>${r.pts}</td></tr>`).join('')}</table>
    ${next}<button class="btn" id="endHome">${G.kind === 'room' ? 'Back to the room' : 'Menu'}</button>`, b => {
    if (b.querySelector('#again')) b.querySelector('#again').onclick = () => { closeModal(); playAgain() };
    if (b.querySelector('#nextR')) b.querySelector('#nextR').onclick = () => { closeModal(); E.nextRound(G.s); if (G.kind === 'pass') { G.me = null; const x = G.s.seats[G.s.turn]; G.me = x.bot ? G.s.seats.find(y => !y.bot).id : x.id; G.cover = G.me } commit() };
    b.querySelector('#endHome').onclick = () => { closeModal(); if (G.kind === 'room') backToRoom(); else { G = null; show('home') } };
  });
}
function playAgain() {
  if (G.kind === 'room' && R && R.match) {
    const s = E.newGame({ mode: 'team', players: G.s.seats.map(x => ({ id: x.id, name: x.name, team: x.team })), target: G.s.target, timer: G.s.timer, tw: G.s.tw, seed: (Math.random() * 2 ** 31) | 0 });
    G = { kind: 'room', s, host: true, me: N.ME, seen: seen0(s), rewarded: '', lastTurnKey: '', gid: N.uid() }; openTable(); return commit();
  }
  if (G.kind === 'room') return hostStart();
  const s = G.s, players = s.seats.map(x => ({ id: x.id, name: x.name, bot: x.bot, team: x.team }));
  begin({ kind: G.kind, me: G.kind === 'solo' ? 'you' : null, players, mode: s.mode, target: s.target, timer: s.timer, tw: s.tw });
}
$('tScore').onclick = () => { if (!G) return; const rows = E.scoreRows(G.s); modal(`<h2>🏆 Scores</h2><p class="muted">${G.s.target ? `First to ${G.s.target} points wins. ` : 'One round: the winner scores the cards left in the other hands. '}Numbers count their number, action cards 20, wild cards 50.</p><table class="score">${rows.map(r => `<tr><td>${r.team != null ? badge(r.team) : esc(r.name)}</td><td>${r.pts}</td></tr>`).join('')}</table><button class="btn" id="mx">Close</button>`, b => b.querySelector('#mx').onclick = closeModal) };
$('tLeave').onclick = () => modal(`<h2>Leave this game?</h2><p class="muted">${G && G.kind === 'room' ? 'Your cards go back into the deck and the game goes on without you.' : 'This game will end.'}</p><button class="btn main" id="lv">Leave</button><button class="btn" id="st">Stay</button>`,
  b => { b.querySelector('#st').onclick = closeModal; b.querySelector('#lv').onclick = () => { closeModal(); if (G && G.kind === 'room') leaveRoom(); else { clearTimeout(botT); G = null; show('home') } } });

/* ==================================================================================================================
   Online rooms
   ================================================================================================================== */
let R = null;
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 5 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join('');
const byJoin = list => [...list].sort((a, b) => (a.at || 0) - (b.at || 0) || (a.key < b.key ? -1 : 1));

async function openLobby() {
  if (lobby) return paintLobbyList();
  lobby = 'opening';
  const ch = await N.open('lobby', { meta: { at: Date.now() }, onRoster: () => paintLobbyList(), onMsg: lobbyMsg });
  if (lobby !== 'opening') { if (ch) ch.leave(); return }
  lobby = ch; if (!ch) { const l = $('roomList'); if (l) l.innerHTML = '<p class="muted">Couldn\'t reach the room list. Check the internet and try again.</p>' } else { paintLobbyList(); if (R && R.host) R.advertise() }
}
function closeLobby() { if (lobby && lobby !== 'opening' && !(R && R.host && R.kind !== 'nearby')) { lobby.leave(); lobby = null } else if (lobby === 'opening') lobby = null }
function listRooms() { if (!lobby || lobby === 'opening') return []; return lobby.roster().map(p => p.room).filter(r => r && r.code) }
function paintLobbyList() {
  const l = $('roomList'); if (!l || screen !== 'setup') return;
  const rooms = listRooms().filter(r => r.pub && r.state === 'wait' && r.n < r.max);
  l.innerHTML = rooms.length ? rooms.map(r => `<button class="roomRow" data-code="${esc(r.code)}"><span>${r.mode === 'team' ? '🤝' : '🃏'}</span><b>${esc(r.name)}'s room</b><span class="muted">${r.mode === 'team' ? 'Team' : 'Classic'} · ${r.n}/${r.max}</span><span class="btn s">Join</span></button>`).join('')
    : '<p class="muted">No public rooms right now. Make one and others can join!</p>';
  for (const b of l.querySelectorAll('[data-code]')) b.onclick = () => joinRoom(b.dataset.code);
}

// a room: one channel for its players. The host (whoever joined first) runs the game and keeps the room's settings.
function newRoom(kind, code, pub) {
  return {
    kind, code, pub, ch: null, gch: null, joinedAt: Date.now(), hostKey: null, cfg: null, roster: [], chat: [], unread: 0, muted: new Set(), tab: 'table',
    links: [], linkedTo: null, match: null, team: 0, lastSent: 0, gone: new Map(),
    get host() { return this.hostKey === N.ME },
    meta() { return { name: myName(), at: this.joinedAt, team: this.team } },
    advertise() { if (this.kind !== 'online' || !this.host || !this.cfg || this.joining || !lobby || lobby === 'opening') return; const c = this.cfg;
      lobby.track({ at: this.joinedAt, room: { code: this.code, name: myName(), mode: c.mode, n: humans().length + c.bots, max: E.MAX[c.mode], state: c.state, pub: this.pub, seek: !!c.seek && c.mode === 'team' && !this.linkedTo && c.state === 'wait' } }) },
  };
}
const humans = () => R ? R.roster : [];
const defaultCfg = () => ({ mode: S.mode, target: S.target, timer: R && R.pub ? 20 : 0, bots: 0, teams: 2, state: 'wait', seek: false, tw: { ...S.tw } });
async function makeRoom(pub) {
  if (!needName()) return;
  closeLobby(); R = newRoom('online', newCode(), pub); R.cfg = defaultCfg();
  const ok = await connectRoom(); if (!ok) return;
  if (!lobby) await openLobby(); R.advertise();
}
async function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (code.length < 4) return toast('Type the room code.');
  if (!needName()) return;
  if (R) return toast('You\'re already in a room.');
  R = newRoom('online', code, false); R.joining = true;
  const ok = await connectRoom(); if (!ok) return;
  await wait(1200);
  if (!R || R.code !== code) return;
  if (R.roster.length < 2) { toast('No room with that code. Check it and try again.'); leaveRoom(true); return }
  R.joining = false;
}
async function nearbyRoom(role) {
  if (!needName()) return;
  R = newRoom('nearby', null, false); if (role === 'host') R.cfg = defaultCfg();
  const ch = await N.nearby(role, { meta: R.meta(), onRoster: roomRoster, onMsg: roomMsg, onDrop: () => { toast('The connection was lost.'); leaveRoom(true) } });
  if (!ch) { R = null; return }
  R.ch = R.gch = ch; R.nbHost = ch.role === 'host'; roomRoster(); show('room'); paintRoom(); if (!R.nbHost) ch.send('need', {});
}
async function connectRoom() {
  toast('Connecting…');
  const ch = await N.open('r-' + R.code, { meta: R.meta(), onRoster: roomRoster, onMsg: roomMsg, onDrop: () => toast('The connection is shaky. Trying to keep going…') });
  if (!R) { if (ch) ch.leave(); return false }
  if (!ch) { toast('Couldn\'t connect. Check the internet and try again.'); R = null; return false }
  R.ch = R.gch = ch; roomRoster(); show('room'); paintRoom(); ch.send('need', {}); return true;
}
function roomRoster() {
  if (!R || !R.ch) return;
  const before = new Map(R.roster.map(p => [p.key, p.name]));
  const raw = R.ch.roster();
  R.roster = byJoin(raw).map(p => ({ key: p.key, name: N.cleanName(p.name) || 'Player', at: +p.at || 0, team: Math.min(4, Math.max(0, p.team | 0)) }));
  const was = R.hostKey;
  R.hostKey = R.kind === 'nearby' ? (R.nbHost ? N.ME : (raw[0] || {}).key || null) : (R.roster[0] || {}).key || null;
  const now = new Set(R.roster.map(p => p.key));
  if (!R.joining) { for (const p of R.roster) if (!before.has(p.key) && p.key !== N.ME && before.size) sysChat(`${p.name} joined.`); for (const [k, n] of before) if (!now.has(k)) sysChat(`${n} left.`) }
  if (R.host && was !== N.ME && was && !R.joining) { sysChat('You are the host now.'); if (!R.cfg) R.cfg = defaultCfg(); if (R.kind === 'online') { openLobby().then(() => R && R.advertise()) } }
  if (R.host && !R.joining) { sendCfg(); R.advertise() }
  else if (R.pending && R.pending.from === R.hostKey) { const p = R.pending; R.pending = null; roomMsg('cfg', p) }
  if (!R.match) watchSeats(R.roster);
  paintRoom();
}
function sendCfg() { if (R && R.host && R.cfg) R.ch.send('cfg', { cfg: R.cfg, links: R.links, linkedTo: R.linkedTo }) }
function roomMsg(ev, p) {
  if (!R) return;
  if (ev === 'need') { if (R.host) { sendCfg(); if (G && G.kind === 'room' && G.host && !R.match) commit() } return }
  if (ev === 'cfg') { if (p.from !== R.hostKey) { R.pending = p; return } R.cfg = p.cfg; R.links = p.links || []; R.linkedTo = p.linkedTo || null; paintRoom(); return }
  if (ev === 'shuf') { if (p.from !== R.hostKey) return; const t = p.teams && p.teams[N.ME]; if (t != null) { R.team = t; R.ch.track(R.meta()) } return }
  if (ev === 'c') return gotChat(p, 'room');
  if (ev === 'go') { if (p.from !== R.hostKey) return; if (p.match) enterMatch(p.match, p.lead); return }
  if (!R.match) gameMsg(ev, p);
}
// messages about the game, on the room's channel (or the match channel in room vs room)
function gameMsg(ev, p) {
  if (ev === 'need') { if (G && G.kind === 'room' && G.host) commit(); return }
  if (ev === 'st') {
    if (R.match && R.mch && p.from !== R.mhost) R.mhost = (byJoin(R.mch.roster())[0] || {}).key;
    const hostKey = R.match ? R.mhost : R.hostKey;
    if (p.from !== hostKey || !p.s) return;
    const same = G && G.kind === 'room' && G.gid === p.gid;
    if (same && p.s.n < G.s.n) return;
    if (!same) { closeModal(); G = { kind: 'room', s: p.s, host: false, me: N.ME, seen: seen0(p.s), rewarded: '', lastTurnKey: '', gid: p.gid }; openTable() }
    else if (G.s.over && !p.s.over) closeModal();
    G.s = p.s; G.host = false; G.deadline = p.left ? Date.now() + p.left : 0;
    if (screen !== 'table') openTable();
    view(); return;
  }
  if (ev === 'a') { if (!G || !G.host || G.kind !== 'room') return; const r = doAct(seatOf(p.from), p); if (r.ok) commit(); else R.gch.send('no', { to: p.from, err: r.err }); return }
  if (ev === 'no') { if (p.to === N.ME) { sfx('bad'); toast(p.err) } return }
  if (ev === 'bye') { (R.byes || (R.byes = new Set())).add(p.from);
    if (G && G.host && G.kind === 'room' && G.s && !G.s.over && seatOf(p.from) >= 0) { clearTimeout(R.gone.get(p.from)); R.gone.delete(p.from); E.leave(G.s, p.from); commit() } return }
  if (ev === 'back') { if (p.from === (R.match ? R.mhost : R.hostKey)) backToRoom(true); return }
}
// players who disappear: after a short wait their cards go back into the deck (host only); a new host carries on
// Someone who leaves (the Leave button, closing the tab) says bye first, so their cards go back at once. Someone who only
// drops out (a shaky connection, or a phone switching to another app for a moment) gets DROP_MS to come back to their seat.
const DROP_MS = 45000;
function sayBye() { try { if (R && R.gch && G && G.kind === 'room' && G.s && !G.s.over) R.gch.send('bye', {}) } catch (e) {} }
addEventListener('pagehide', sayBye);
function watchSeats(list) {
  if (!G || G.kind !== 'room' || !G.s) return;
  const here = new Set(list.map(p => p.key)), hostKey = R.match ? R.mhost : R.hostKey, byes = R.byes || (R.byes = new Set());
  if (hostKey === N.ME && !G.host) { G.host = true; G.lastTurnKey = ''; sysChat('You are running the game now.'); commit() }
  if (!G.host) return;
  for (const [id, t] of R.gone) if (here.has(id)) { clearTimeout(t); R.gone.delete(id); const x = G.s.seats[seatOf(id)]; if (x) sysChat(`${x.name} is back.`) }
  for (const x of G.s.seats) if (!x.bot && !here.has(x.id) && !R.gone.has(x.id)) {
    const bye = byes.has(x.id); if (!bye) sysChat(`${x.name} lost connection. Waiting up to ${DROP_MS / 1000} s for them to come back…`);
    R.gone.set(x.id, setTimeout(() => {
      R && R.gone.delete(x.id); if (!G || !G.host) return; const now = new Set((R.gch.roster() || []).map(p => p.key));
      if (!now.has(x.id) && seatOf(x.id) >= 0) { E.leave(G.s, x.id); commit() } }, bye ? 0 : DROP_MS)) }
}

function paintRoom() {
  if (!R || screen !== 'room') return;
  const c = R.cfg, box = $('roomBox'), host = R.host, team = c && c.mode === 'team';
  if (!c) { box.innerHTML = '<div class="panel"><p class="muted">Joining the room…</p></div>'; return }
  const hostName = (R.roster.find(p => p.key === R.hostKey) || {}).name || 'the host';
  const n = R.roster.length + c.bots, max = E.MAX[c.mode];
  const people = R.roster.map(p => `<div class="pl"><span>${p.key === R.hostKey ? '👑' : '🙂'}</span><b>${esc(p.name)}${p.key === N.ME ? ' (you)' : ''}</b>${team ? badge(p.team % c.teams) : ''}${p.key !== N.ME ? `<button class="btn s" data-mute="${esc(p.key)}">${R.muted.has(p.key) ? '🔇 Muted' : 'Mute'}</button>` : ''}</div>`).join('');
  const teamsHtml = team ? `<h3>Teams</h3><p class="muted" style="margin:0 0 6px">Tap a team to join it.</p><div class="teams">${Array.from({ length: c.teams }, (_, t) => { const T = E.TEAMS[t], who = R.roster.filter(p => p.team % c.teams === t);
    return `<button class="teamBox${R.team % c.teams === t ? ' mine' : ''}" data-team="${t}" style="--tc:${T.col}"><h4>${badge(t)}</h4><span class="who">${who.map(p => esc(p.name)).join(', ') || '<span class="muted">Nobody yet</span>'}</span></button>` }).join('')}</div>` : '';
  const vs = R.linkedTo ? `<p>🤝 Your room is teamed up with room <b>${esc(R.linkedTo)}</b>. Their host will start the game.</p>` : R.links.length ? `<p>🤝 Teamed up with ${R.links.map(l => `room <b>${esc(l.code)}</b> (${l.n})`).join(', ')}. Each room is one team.</p>` : '';
  box.innerHTML = `<div class="panel"><div class="row"><div class="grow"><div class="muted" style="font-weight:700">${R.kind === 'nearby' ? '📶 Nearby game' : R.pub ? '🌍 Public room' : '🔒 Private room'} · ${MODES[c.mode].name}</div>
      ${R.code ? `<div class="code">${esc(R.code)}</div><div class="muted" style="font-size:13px">${R.pub ? 'Anyone can join from the list.' : 'Share this code with friends.'}</div>` : ''}</div>
      ${R.kind === 'nearby' && R.nbHost ? '<button class="btn s" id="nbAdd">➕ Add a player</button>' : ''}</div>
    <h3 style="margin-top:12px">Players ${n}/${max}</h3><div class="plist">${people}${c.bots ? `<div class="pl"><span>🤖</span><b>${c.bots} computer player${c.bots > 1 ? 's' : ''}</b></div>` : ''}</div>
    ${teamsHtml}${vs}
    ${host ? `<h3>Settings</h3>
      <div class="field"><label>Mode</label>${seg('mode', [['classic', 'Classic'], ['team', 'Team']], c.mode)}</div>
      ${team ? `<div class="field"><label>Teams</label>${seg('teams', [[2, '2'], [3, '3'], [4, '4'], [5, '5']], c.teams)}</div>` : ''}
      <div class="field"><label>Computer players</label>${seg('bots', Array.from({ length: Math.max(0, Math.min(R.links.length || R.linkedTo ? 0 : 9, max - R.roster.length)) + 1 }, (_, k) => [k, String(k)]), c.bots)}</div>
      <div class="field"><label>Game length</label>${seg('target', LENGTHS, c.target)}</div>
      <div class="field"><label>Turn timer</label>${seg('timer', TIMERS, c.timer)}</div>
      ${twistsField(c.tw || (c.tw = { weather: false, echo: false, blind: false }))}
      ${team ? `<div class="row"><button class="btn" id="shuf">🔀 Shuffle teams</button>${R.kind === 'online' && !R.linkedTo ? '<button class="btn blue" id="vsBtn">🤝 Team up against another room</button>' : ''}</div>` : ''}
      ${R.linkedTo ? '' : `<button class="btn main" id="startBtn" style="width:100%;margin-top:12px">▶ Start the game</button>`}`
    : `${c.tw && (c.tw.weather || c.tw.echo || c.tw.blind) ? `<p style="margin-top:12px">Table twists: <b>${TWISTS.filter(([k]) => c.tw[k]).map(([, t]) => t).join(', ')}</b></p>` : ''}<p class="muted" style="margin-top:12px">${c.state === 'play' ? 'A game is on. You\'ll see the table in a moment.' : `Waiting for ${esc(hostName)} to start…`}</p>`}
  </div>`;
  for (const b of box.querySelectorAll('[data-mute]')) b.onclick = () => { const k = b.dataset.mute; R.muted.has(k) ? R.muted.delete(k) : R.muted.add(k); paintRoom() };
  for (const b of box.querySelectorAll('[data-team]')) b.onclick = () => { R.team = +b.dataset.team; R.ch.track(R.meta()); sfx('pop'); setTimeout(roomRoster, 150) };
  for (const g of box.querySelectorAll('.seg[data-key]')) for (const b of g.querySelectorAll('button')) b.onclick = () => { const k = g.dataset.key; c[k] = k === 'mode' ? b.dataset.v : +b.dataset.v;
    if (c.mode === 'classic' && c.bots > E.MAX.classic - R.roster.length) c.bots = Math.max(0, E.MAX.classic - R.roster.length); sendCfg(); R.advertise(); paintRoom() };
  if (host) bindTwists(box, c.tw, () => { sendCfg(); paintRoom() });
  if ($('shuf')) $('shuf').onclick = () => { const keys = R.roster.map(p => p.key).sort(() => Math.random() - .5), teams = {}; keys.forEach((k, j) => teams[k] = j % c.teams); R.ch.send('shuf', { teams }); R.team = teams[N.ME]; R.ch.track(R.meta()); sfx('deal'); setTimeout(roomRoster, 200) };
  if ($('vsBtn')) $('vsBtn').onclick = openVs;
  if ($('startBtn')) $('startBtn').onclick = hostStart;
  if ($('nbAdd')) $('nbAdd').onclick = () => R.ch.addPlayer && R.ch.addPlayer();
}
$('rLeave').onclick = () => leaveRoom();
function leaveRoom(quiet) {
  if (!R) return show('home');
  sayBye();
  for (const t of R.gone.values()) clearTimeout(t);
  if (R.mch) R.mch.leave(); if (R.ch) R.ch.leave(); R = null;
  if (lobby && lobby !== 'opening') { lobby.leave(); lobby = null }
  clearTimeout(botT); G = null; chatLog = []; show(quiet ? 'setup' : 'home'); if (quiet) paintSetup();
}
function backToRoom(fromHost) {
  if (!R) return show('home');
  if (G && G.host && !fromHost) R.gch.send('back', {});
  if (R.match) { if (R.mch) R.mch.leave(); R.mch = null; R.match = null; R.gch = R.ch; R.mhost = null }
  clearTimeout(botT); G = null;
  if (R.host && R.cfg) { R.cfg.state = 'wait'; sendCfg(); R.advertise() }
  show('room'); paintRoom();
}

// the host starts: everyone in the room gets a seat (plus computer players); in team mode each keeps the team they chose
function hostStart() {
  if (!R || !R.host) return;
  const c = R.cfg;
  if (R.links.length) return startMatch();
  const people = R.roster.map(p => ({ id: p.key, name: p.name, team: c.mode === 'team' ? p.team % c.teams : undefined }));
  const total = people.length + c.bots;
  if (total < 2) return toast('You need at least 2 players. Add a computer player or wait for friends.');
  if (total > E.MAX[c.mode]) return toast(`Too many players for ${MODES[c.mode].name} (${E.MAX[c.mode]} at most).`);
  const seen = new Map(); for (const p of people) { const k = p.name.toLowerCase(), m = (seen.get(k) || 0) + 1; seen.set(k, m); if (m > 1) p.name += ' #' + m }
  let players = c.mode === 'team' ? fillBotTeams(people, c.bots, c.teams) : [...people, ...Array.from({ length: c.bots }, (_, k) => ({ id: 'bot' + k, name: BOTS[k], bot: true }))];
  if (c.mode === 'team' && new Set(players.map(p => p.team)).size < 2) return toast('Everyone is in one team. Tap Shuffle teams, or add a computer player.');
  c.state = 'play'; sendCfg(); R.advertise();
  const s = E.newGame({ mode: c.mode, players, target: c.target, timer: c.timer, tw: c.tw, seed: (Math.random() * 2 ** 31) | 0 });
  G = { kind: 'room', s, host: true, me: N.ME, seen: seen0(s), rewarded: '', lastTurnKey: '', gid: N.uid() };
  openTable(); commit();
}

/* ---------- room vs room: each room is one team; up to 5 rooms and 10 players ---------- */
function lobbyMsg(ev, p) {
  if (!R || !R.host || R.kind !== 'online' || p.to !== R.code) return;
  if (ev === 'ask') {
    if (R.cfg.state !== 'wait' || R.linkedTo || R.cfg.mode !== 'team') return lobby.send('vsno', { to: p.code, code: R.code, why: 'busy' });
    modal(`<h2>🤝 Team up?</h2><p><b>${esc(N.cleanName(p.name))}</b>'s room (<b>${esc(p.code)}</b>, ${p.n | 0} player${p.n === 1 ? '' : 's'}) wants to play against your room. Each room will be one team.</p>
      <button class="btn main" id="vsYes">Team up</button><button class="btn" id="vsNo">No thanks</button>`, b => {
      b.querySelector('#vsYes').onclick = () => { closeModal(); R.linkedTo = p.code; R.cfg.mode = 'team'; lobby.send('vsyes', { to: p.code, code: R.code, n: R.roster.length }); sendCfg(); R.advertise(); paintRoom() };
      b.querySelector('#vsNo').onclick = () => { closeModal(); lobby.send('vsno', { to: p.code, code: R.code }) } });
  } else if (ev === 'vsyes') {
    if (R.links.some(l => l.code === p.code)) return;
    const total = R.roster.length + R.links.reduce((a, l) => a + l.n, 0) + (p.n | 0);
    if (R.links.length >= 4 || total > 10) { lobby.send('vsgo', { to: p.code, code: R.code, cancel: true }); return toast('That would be too many players (10 at most).') }
    R.links.push({ code: p.code, n: p.n | 0 }); R.cfg.bots = 0; sfx('call'); toast(`Room ${p.code} teamed up with you!`); sendCfg(); R.advertise(); paintRoom(); closeModal();
  } else if (ev === 'vsno') { toast(p.why === 'busy' ? `Room ${p.code} can't team up right now.` : `Room ${p.code} said no thanks.`) }
  else if (ev === 'vsgo') {   // the other host starts the match (or calls it off)
    if (R.linkedTo !== p.code) return;
    if (p.cancel) { R.linkedTo = null; sendCfg(); paintRoom(); return toast('The other room called it off.') }
    R.ch.send('go', { match: p.match, lead: false }); enterMatch(p.match, false);
  }
}
function openVs() {
  const seekers = listRooms().filter(r => r.seek && r.code !== R.code && r.state === 'wait');
  modal(`<h2>🤝 Team up against another room</h2><p class="muted">Your room plays as one team against the other room${''}. 2 to 5 rooms, 10 players at most.</p>
    <div class="field"><label for="vsCode">Their room code</label><div class="row"><input id="vsCode" class="grow" maxlength="6" placeholder="Room code" style="text-transform:uppercase;min-height:46px;border-radius:12px;border:1px solid var(--line);background:var(--panel2);padding:8px 12px"><button class="btn main" id="vsAsk">Ask</button></div></div>
    <h3>Rooms looking for a match</h3><div class="rooms">${seekers.length ? seekers.map(r => `<button class="roomRow" data-vs="${esc(r.code)}"><b>${esc(r.name)}'s room</b><span class="muted">${r.n} player${r.n === 1 ? '' : 's'}</span><span class="btn s">Ask</span></button>`).join('') : '<p class="muted">None right now.</p>'}</div>
    <label class="row" style="margin-top:12px;justify-content:center"><input type="checkbox" id="vsSeek" ${R.cfg.seek ? 'checked' : ''}> Let other rooms find us</label>
    <button class="btn" id="vsX">Close</button>`, b => {
    const ask = code => { code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length < 4 || code === R.code) return toast('Type the other room\'s code.'); if (!lobby || lobby === 'opening') return toast('Still connecting… try again.');
      lobby.send('ask', { to: code, code: R.code, name: myName(), n: R.roster.length }); toast(`Asked room ${code}. Waiting for their host…`) };
    b.querySelector('#vsAsk').onclick = () => ask(b.querySelector('#vsCode').value);
    for (const x of b.querySelectorAll('[data-vs]')) x.onclick = () => ask(x.dataset.vs);
    b.querySelector('#vsSeek').onchange = e => { R.cfg.seek = e.target.checked; R.cfg.mode = 'team'; sendCfg(); R.advertise(); paintRoom() };
    b.querySelector('#vsX').onclick = closeModal });
}
function startMatch() {
  const match = R.code + newCode();
  R.matchRooms = [R.code, ...R.links.map(l => l.code)]; R.expect = R.roster.length + R.links.reduce((a, l) => a + l.n, 0);
  R.cfg.state = 'play'; sendCfg(); R.advertise();
  for (const l of R.links) lobby.send('vsgo', { to: l.code, code: R.code, match });
  R.ch.send('go', { match, lead: false }); enterMatch(match, true);
}
async function enterMatch(match, lead) {
  if (!R || R.match === match) return;
  R.match = match; const lead0 = lead && R.host;
  let ch = null;
  ch = await N.open('m-' + match, { meta: { name: myName(), at: Date.now() + (lead0 ? -1e12 : 0), room: R.code, team: 0 },
    onRoster: () => { if (!R || !ch || R.mch !== ch) return; const L = byJoin(ch.roster()); R.mhost = (L[0] || {}).key; watchSeats(L) }, onMsg: (ev, p) => { if (!R || !ch || R.mch !== ch) return; if (ev === 'c') gotChat(p, 'match'); else gameMsg(ev, p) } });
  if (!R || R.match !== match) { if (ch) ch.leave(); return }
  if (!ch) { toast('Couldn\'t join the match.'); R.match = null; return }
  R.mch = R.gch = ch; R.mhost = (byJoin(ch.roster())[0] || {}).key;
  if (lead0) {   // the starting host waits for everyone, then deals: one team per room
    for (let k = 0; k < 40 && ch.roster().length < R.expect; k++) await wait(150);
    const L = byJoin(ch.roster()), rooms = R.matchRooms;
    const players = L.filter(p => rooms.includes(p.room)).map(p => ({ id: p.key, name: N.cleanName(p.name) || 'Player', team: rooms.indexOf(p.room) }));
    if (new Set(players.map(p => p.team)).size < 2) { toast('The other room didn\'t arrive. Try again.'); return backToRoom() }
    const s = E.newGame({ mode: 'team', players, target: R.cfg.target, timer: R.cfg.timer, tw: R.cfg.tw, seed: (Math.random() * 2 ** 31) | 0 });
    G = { kind: 'room', s, host: true, me: N.ME, seen: seen0(s), rewarded: '', lastTurnKey: '', gid: N.uid() }; openTable(); commit();
  } else { toast('Joining the match…'); ch.send('need', {}) }
}

/* ---------- chat: the table for everyone, and a private tab for your team ---------- */
let chatLog = [];
function myTeam() { if (G && G.s && G.s.mode === 'team') { const i = meIdx(); return i >= 0 ? G.s.seats[i].team : null } return R && R.cfg && R.cfg.mode === 'team' ? R.team % R.cfg.teams : null }
function sysChat(t) { chatLog.push({ sys: true, t, tab: 'table' }); paintChat() }
function gotChat(p, via) {
  if (R.muted.has(p.from)) return;
  const t = Number.isInteger(p.q) ? (p.tab === 'team' ? N.TEAM_PHRASES : N.PHRASES)[p.q] : typeof p.t === 'string' ? N.maskWords(N.cleanText(p.t)) : '';
  if (!t) return;
  if (p.tab === 'team') { if (R.match ? via !== 'room' : p.team !== myTeam()) return }
  else if (R.match && via === 'room') return;
  chatLog.push({ from: p.from, name: N.cleanName(p.name) || 'Player', t, tab: p.tab === 'team' ? 'team' : 'table' }); if (chatLog.length > 80) chatLog.shift();
  if ($('chat').classList.contains('hidden') || R.tab !== chatLog[chatLog.length - 1].tab) { R.unread++; sfx('pop') }
  paintChat();
}
function paintChat() {
  if (!R) return;
  const teamOn = myTeam() != null;
  $('teamTab').classList.toggle('hidden', !teamOn); if (!teamOn) R.tab = 'table';
  for (const b of document.querySelectorAll('#chat [data-tab]')) b.setAttribute('aria-pressed', String(b.dataset.tab === R.tab));
  $('chatLog').innerHTML = chatLog.filter(m => m.tab === R.tab).map(m => m.sys ? `<div class="sys">${esc(m.t)}</div>` : `<div><b>${esc(m.name)}${m.from === N.ME ? ' (you)' : ''}:</b>${esc(m.t)}</div>`).join('') || `<div class="sys">${R.tab === 'team' ? 'Only your team sees this tab.' : 'Say hi to the table!'}</div>`;
  $('chatLog').scrollTop = 1e6;
  $('phr').innerHTML = (R.tab === 'team' ? N.TEAM_PHRASES : N.PHRASES).map((t, k) => `<button data-q="${k}">${esc(t)}</button>`).join('');
  for (const b of $('phr').querySelectorAll('[data-q]')) b.onclick = () => sendChat({ q: +b.dataset.q });
  const dot = R.unread && $('chat').classList.contains('hidden') ? '<i class="dot"></i>' : '';
  $('tDot').innerHTML = dot; $('rDot').innerHTML = dot;
}
function sendChat(m) {
  if (!R) return; const now = Date.now(); if (now - R.lastSent < N.CHAT_RATE) return toast('Slow down a little!');
  let t = ''; if (m.q == null) { t = N.maskWords(N.cleanText(m.t)); if (!t) return }
  R.lastSent = now;
  const p = { ...m, t: m.q == null ? t : undefined, tab: R.tab, team: myTeam(), name: myName() };
  (R.tab === 'team' && R.match ? R.ch : R.gch).send('c', p);
  chatLog.push({ from: N.ME, name: myName(), t: m.q != null ? (R.tab === 'team' ? N.TEAM_PHRASES : N.PHRASES)[m.q] : t, tab: R.tab }); paintChat();
}
const openChat = () => { if (!R) return; $('chat').classList.toggle('hidden'); R.unread = 0; paintChat(); if (!$('chat').classList.contains('hidden') && matchMedia('(min-width:641px)').matches) $('chatIn').focus() };
$('tChat').onclick = openChat; $('rChat').onclick = openChat; $('chatX').onclick = () => $('chat').classList.add('hidden');
for (const b of document.querySelectorAll('#chat [data-tab]')) b.onclick = () => { R.tab = b.dataset.tab; paintChat() };
$('chatForm').onsubmit = e => { e.preventDefault(); const v = $('chatIn').value; if (!v.trim()) return; sendChat({ t: v }); $('chatIn').value = '' };

/* ==================================================================================================================
   How to Play, and the tutorial
   ================================================================================================================== */
let howFrom = 'home';
function openHow(from) {
  howFrom = from; show('how');
  const C = (c, v) => { for (let id = 0; id < 108; id++) { const k = E.card(id); if (k.c === c && k.v === v) return id } };
  const row = (id, t) => `<div class="cardInfo">${cardHtml(id, 'mini', 'tabindex="-1"')}<p>${t}</p></div>`;
  $('howBox').innerHTML = `
  <p>Be the first to play every card in your hand. Each card you play must match the card on top of the pile by <b>colour</b> or by <b>number or symbol</b>.</p>
  <h2>🃏 The cards</h2><div class="cardsRow">
    ${row(C('r', '7'), '<b>Number cards (0–9)</b>: match the colour or the number.')}
    ${row(C('b', 'skip'), '<b>Skip</b>: the next player misses their turn.')}
    ${row(C('g', 'rev'), '<b>Reverse</b>: play goes the other way. With 2 players it works like Skip.')}
    ${row(C('y', 'd2'), '<b>Draw Two</b>: the next player draws 2 cards and misses their turn.')}
    ${row(C(null, 'wild'), '<b>Wild</b>: play it on anything and choose the next colour.')}
    ${row(C(null, 'wd4'), '<b>Wild Draw Four</b>: choose the colour; the next player draws 4 and misses their turn.')}</div>
  <h2>🔁 Your turn</h2><ul><li>Play one card that matches, <b>or</b> tap the draw pile to take a card (you may draw even if you could play).</li>
    <li>If the card you drew fits, you can play it right away, or keep it and tap <b>Pass</b>. If it doesn't fit, your turn ends.</li>
    <li>When the turn timer is on and runs out, the game draws a card for you and moves on.</li></ul>
  <h2>📣 “Last card!” and catching</h2><ul><li>When you have 2 cards and are about to play one, tap <b>Last card!</b> (you can also tap it right after playing, before anyone catches you).</li>
    <li>If someone forgets, anyone can tap <b>Catch!</b> before the next player plays. The one who forgot draws 2 cards.</li></ul>
  <h2>🃏 Classic</h2><ul><li>2 to 5 players, 7 cards each.</li><li>Wild Draw Four can only be played when you have no card of the current colour.</li><li>Draw cards don't pile up: the next player just draws.</li><li>The first player with no cards wins the round.</li></ul>
  <h2>🤝 Team</h2><ul><li>2 to 5 teams, up to 10 players. Teammates sit apart. With more than 6 players we play with two decks.</li>
    <li><b>Piling up:</b> put a +2 on a +2, or a +4 on a +2 or +4. The first player who can't add one draws the whole pile.</li>
    <li>Wild Draw Four can be played any time.</li><li>You can't catch your own teammate.</li>
    <li><b>Coaches:</b> when you run out of cards you're out of the turns, but you can see your teammates' cards, tap one to suggest it (it glows for them), and chat. Once each round you can use <b>Take two</b> to lift 2 cards out of a teammate's hand.</li>
    <li>Your team wins when <b>every</b> teammate is out. ${badge(0)} ${badge(1)} ${badge(2)} ${badge(3)} ${badge(4)}</li></ul>
  <h2>🌦️ Table twists</h2><p>Turn any of them on before the game (or in a room's settings).</p><ul>
    <li><b>Weather:</b> each round a weather card changes one rule. 🔥 <b>Heatwave</b>: play a 7 to swap hands with the opponent who has the fewest cards. 🌫️ <b>Fog</b>: the top card is hidden, only its colour shows; play the colour, or guess, but a wrong guess costs you a card and your turn. 🌬️ <b>Wind</b>: the direction of play turns round every 3 turns. The weather shows at the top of the table.</li>
    <li><b>Echo cards</b> ${(() => { const k = 1000; return `<span style="display:inline-block;vertical-align:middle">${cardHtml(k, 'mini', 'tabindex="-1"')}</span>` })()}: four extra cards, one in each colour. Play one on its colour (or on another Echo) and it copies the last action card played by someone else: Skip, Reverse, Draw Two or even Wild Draw Four. After a number or a Wild it's just a card of its colour.</li>
    <li><b>Blind card:</b> you get 6 cards you can see and 1 face down that even you can't see. You can only play it last: when it's your only card, tap it to flip it. If it fits, you go out and score <b>double</b>. If not, you keep it (now face up) and draw a card.</li></ul>
  <h2>🏆 Points</h2><ul><li><b>Quick round:</b> one round, the winner takes the points.</li><li><b>Play to 500:</b> rounds go on until someone (or a team) reaches 500.</li>
    <li>The winner scores the cards left in the other hands: numbers count their number, action cards 20, wild cards 50.</li>
    <li>Coins: win against the computers 10 🪙, win online 20 🪙, team win 15 🪙 each, win a game to 500 40 🪙 (up to 10 coin games a day).</li></ul>
  <h2>👥 Playing together</h2><ul><li><b>Vs computers:</b> play against friendly computer players.</li><li><b>Pass and play:</b> share one device. Your cards are hidden while you pass it.</li>
    <li><b>Online room:</b> make a <b>public</b> room (it shows in the list; others tap it and wait for the host to start) or a <b>private</b> room (friends join with its code). The host can add computer players and choose the timer. If the host leaves, the next player becomes the host. If someone leaves, their cards go back in the deck and the game goes on.</li>
    <li><b>Team up against another room:</b> in Team mode, the host can type another room's code or pick a room that's looking for a match. Each room is one team, and your room's Team chat stays private.</li>
    <li><b>Chat:</b> tap 💬 for the table chat, and the Team tab for your team only. Be kind: rude words are hidden, and you can mute anyone.</li>
    <li><b>Nearby:</b> phones next to each other play with no internet (same Wi-Fi or hotspot).</li></ul>
  <div class="panel" style="text-align:center;margin-top:20px"><h2>🎓 Try it!</h2><p class="muted">Play a short practice game. Nexellant tells you what to do at every step.</p><button class="btn green" id="howTut" style="min-width:220px">Start the Tutorial</button></div>`;
  $('howTut').onclick = startTutorial;
}
$('howBack').onclick = () => { show(howFrom); if (howFrom === 'setup') paintSetup() };

// the tutorial: a set game against Nova, step by step
let TUT = null;
function startTutorial() {
  const s = E.newGame({ mode: 'classic', players: [{ id: 'you', name: 'You' }, { id: 'nova', name: 'Nova', bot: true }], seed: 1 });
  const used = new Set(), C = (c, v) => { for (let id = 0; id < 108; id++) { const k = E.card(id); if (k.c === c && k.v === v && !used.has(id)) { used.add(id); return id } } };
  const k = { R5: C('r', '5'), R2: C('r', '2'), Bs: C('b', 'skip'), Bd: C('b', 'd2'), W: C(null, 'wild'), Rr: C('r', 'rev'), R9: C('r', '9'), G3: C('g', '3'), B2: C('b', '2'), Y4: C('y', '4'),
    Y9: C('y', '9'), B8: C('b', '8'), Y1: C('y', '1'), B3: C('b', '3'), G9a: C('g', '9'), G9b: C('g', '9') };
  s.seats[0].hand = [k.R2, k.Bs, k.Bd, k.W, k.Rr, k.R9, k.G3]; s.seats[1].hand = [k.B2, k.Y4];
  s.discard = [k.R5]; s.color = 'r'; s.turn = 0;
  const order = [k.G9b, k.G9a, k.B3, k.Y1, k.B8, k.Y9];          // drawn from the end
  s.deck = [...Array.from({ length: 108 }, (_, i) => i).filter(i => !used.has(i)), ...order];
  G = { kind: 'tut', s, host: true, me: 'you', seen: s.n, rewarded: '', lastTurnKey: '', tut: true };
  TUT = { i: 0, k, steps: [
    { say: 'Hi, I\'m Nexellant! Let\'s learn Last Card. The card in the middle is the top of the pile: a <b>Red 5</b>. Your cards are at the bottom.', next: true },
    { say: 'Play a card that matches the <b>colour</b> or the <b>number</b>. Tap your <b>Red 2</b>: it\'s red, like the 5.', want: { act: 'play', card: k.R2 } },
    { bot: { act: 'play', card: k.B2 }, say: 'Nova played a <b>Blue 2</b>: the same number! Now the colour is blue.' },
    { say: 'Nova has one card left and forgot to call “Last card!”. Quick: tap <b>Catch Nova!</b> before anyone plays.', want: { act: 'catch' } },
    { say: 'Caught! Nova draws 2 cards. Now play your <b>Blue Skip</b>: the next player misses a turn. With two players, you go again!', want: { act: 'play', card: k.Bs } },
    { say: 'Your turn again! Play the <b>Blue Draw Two</b>: Nova draws 2 cards and misses a turn.', want: { act: 'play', card: k.Bd } },
    { say: 'Now play your <b>Wild</b> card. It goes on anything, and you choose the next colour. Pick <b>Red</b>.', want: { act: 'play', card: k.W, color: 'r' } },
    { bot: { act: 'draw' }, say: 'Nova has no red card, so Nova drew one. It didn\'t fit, so Nova\'s turn is over.' },
    { say: 'Play the <b>Red Reverse</b>. It turns the direction around. With two players it works like Skip, so you go again.', want: { act: 'play', card: k.Rr } },
    { say: 'You have <b>2 cards</b>. Before you play one, tap <b>Last card!</b> so nobody can catch you.', want: { act: 'call' } },
    { say: 'Now play the <b>Red 9</b>.', want: { act: 'play', card: k.R9 } },
    { bot: { act: 'play', card: k.Y9 }, say: 'Nova played a <b>Yellow 9</b>.' },
    { say: 'Your Green 3 doesn\'t match yellow or 9. Tap the <b>draw pile</b> (or Draw) to take a card.', want: { act: 'draw' } },
    { say: 'You drew a <b>Green 9</b>. It matches the 9, so you may play it now (or keep it and tap Pass). You have 2 cards again: tap <b>Last card!</b> first.', want: { act: 'call' } },
    { say: 'Play the <b>Green 9</b>.', want: { act: 'play', card: k.G9b } },
    { bot: { act: 'play', card: k.G9a }, say: 'Nova matched with another 9.' },
    { say: 'Last step: play your <b>Green 3</b> to empty your hand and win!', want: { act: 'play', card: k.G3 } },
  ] };
  openTable(); $('tName').textContent = 'Last Card · Tutorial'; sfx('deal'); commit(); tutShow();
}
function tutShow() {
  if (!TUT || !G || !G.tut) return; const st = TUT.steps[TUT.i]; if (!st) return;
  const g = $('guide'); g.classList.remove('hidden');
  g.innerHTML = `<div class="nx">N</div><div><p>${st.say}</p>${st.next ? '<button class="btn s main" id="gNext">Next</button>' : ''}<button class="btn s" id="gQuit" style="margin-left:6px">Leave</button></div>`;
  if ($('gNext')) $('gNext').onclick = () => tutGo();
  $('gQuit').onclick = () => { TUT = null; G = null; show('home') };
  if (st.bot) setTimeout(() => { if (!TUT || TUT.steps[TUT.i] !== st) return; const s = G.s, a = st.bot;
    if (a.act === 'play') E.play(s, 1, a.card, a.color); else E.drawCard(s, 1); commit(); setTimeout(() => TUT && TUT.steps[TUT.i] === st && tutGo(), D(1500)) }, D(1300));
  tutFocus();
}
function tutGo() { if (!TUT) return; TUT.i++; tutShow() }
function tutFocus() {
  for (const el of document.querySelectorAll('.focus')) el.classList.remove('focus');
  const st = TUT && TUT.steps[TUT.i]; if (!st || !st.want) return; const w = st.want;
  const el = w.act === 'play' ? document.querySelector(`#hand [data-id="${w.card}"]`) : w.act === 'draw' ? $('deck') : document.querySelector(`#acts [data-a="${w.act}"]`);
  if (el) el.classList.add('focus');
}
function tutAllow(a) {
  const st = TUT && TUT.steps[TUT.i]; if (!st || !st.want) { toast('Follow Nexellant\'s steps at the top.'); return false }
  const w = st.want;
  if (a.act !== w.act || (w.card != null && +a.card !== w.card)) { sfx('bad'); toast('Not that one yet: follow the tip at the top.'); return false }
  if (w.color && a.color !== w.color) { sfx('bad'); toast(`For this lesson, pick ${E.CNAME[w.color]}.`); return false }
  setTimeout(() => tutGo(), 400); return true;
}
function tutEnd() {
  $('guide').classList.add('hidden'); TUT = null;
  modal(`<h2>You did it! 🎉</h2><p class="muted">You know how to match cards, use Skip, Reverse, Draw Two and Wild, draw a card, call “Last card!” and catch someone who forgot.</p>
    <button class="btn main" id="tc">Play Classic</button><button class="btn blue" id="tt">Play Team</button><button class="btn" id="th">Menu</button>`, b => {
    b.querySelector('#tc').onclick = () => { closeModal(); G = null; openSetup('classic') };
    b.querySelector('#tt').onclick = () => { closeModal(); G = null; openSetup('team') };
    b.querySelector('#th').onclick = () => { closeModal(); G = null; show('home') } });
}

/* ---------- start ---------- */
paintAudio();
addEventListener('resize', () => paint());
if (window.NX && NX.ads) NX.ads.slot($('adSlot'));
const h = location.hash.slice(1);
if (/^room=[A-Z0-9]{4,6}$/i.test(h)) { S.way = 'online'; openSetup(S.mode); setTimeout(() => joinRoom(h.slice(5)), 300) }
else if (h === 'how') openHow('home'); else if (h === 'tutorial') startTutorial();
// for the tests
window.__lc = { get G() { return G }, get R() { return R }, E, AI, N, show, act, startTutorial, openSetup, get screen() { return screen } };
