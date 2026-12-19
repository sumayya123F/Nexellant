// Last Card — the rules, with no screen and no network. One game state (plain data, so it can be sent to everyone in a
// room as it is); the host's device changes it with the functions below and everyone else copies it.
// Classic: the official rules (Wild Draw Four only with no card of the current colour, draw cards don't pile up).
// Team: the wild style (Wild Draw Four any time; +2 on +2, +4 on +2 or +4), teams win when every teammate is out, and a
// teammate who is out becomes a coach (suggests cards; once per round lifts 2 cards out of a teammate's hand).

export const COLORS = ['r', 'y', 'g', 'b'];
export const CNAME = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue' };
// team badges: a name, a symbol and a colour that never looks like a card colour
export const TEAMS = [
  { name: 'Comet', sym: '☄', col: '#9b6bff' }, { name: 'Bloom', sym: '✿', col: '#ff6fb5' }, { name: 'Moon', sym: '☾', col: '#c3ccd8' },
  { name: 'Acorn', sym: '❖', col: '#b07a45' }, { name: 'Night', sym: '★', col: '#2b2940' }];
export const HAND = 7, CATCH_DRAW = 2, MAX = { classic: 5, team: 10 }, MIN = 2;

// the 108 cards of one deck: in each colour one 0, two of 1–9, two Skip, two Reverse, two Draw Two; 4 Wild, 4 Wild Draw Four
const BASE = [];
for (const c of COLORS) {
  BASE.push({ c, v: '0' });
  for (let k = 0; k < 2; k++) for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'rev', 'd2']) BASE.push({ c, v });
}
for (let k = 0; k < 4; k++) BASE.push({ c: null, v: 'wild' });
for (let k = 0; k < 4; k++) BASE.push({ c: null, v: 'wd4' });
// Table twists (optional, chosen before a game): Weather, Echo cards and the Blind card.
// Echo cards: four extra coloured cards per deck (ids from 1000). An Echo copies the last action card played at the table
// (Skip, Reverse, Draw Two or Wild Draw Four) by someone else; after a number or a wild it is just a card of its colour.
const ECHO = COLORS.map(c => ({ c, v: 'echo' })), ECHO0 = 1000;
export const card = id => id >= ECHO0 ? ECHO[(id - ECHO0) % 4] : BASE[id % 108];
// Weather: each round one weather card changes one rule. Heatwave: playing a 7 swaps your hand with the opponent who has
// the fewest cards. Fog: the top card is hidden (only its colour shows); a wrong guess costs a card and your turn.
// Wind: the direction of play turns round every 3 turns.
export const WEATHER = { heat: { name: 'Heatwave', e: '🔥', tip: 'Play a 7 to swap hands with the opponent who has the fewest cards.' },
  fog: { name: 'Fog', e: '🌫️', tip: 'The top card is hidden: only its colour shows. A wrong guess costs a card and your turn.' },
  wind: { name: 'Wind', e: '🌬️', tip: 'The direction of play turns round every 3 turns.' } };
export const WKEYS = Object.keys(WEATHER);
// Blind card: everyone gets one card face down that even they can't see. It can only be played last: flip it, and if
// it fits you go out and score double. If it doesn't fit it stays in your hand (now face up) and you draw a card.
export const isBlind = (s, id) => !!(s.blinds && s.blinds.includes(id));
const ACTIONS = ['skip', 'rev', 'd2', 'wd4'];
export const isWild = id => !card(id).c;
export const points = id => { const v = card(id).v; return v === 'wild' || v === 'wd4' ? 50 : v === 'skip' || v === 'rev' || v === 'd2' || v === 'echo' ? 20 : +v };
export const cardName = id => { const k = card(id), n = { skip: 'Skip', rev: 'Reverse', d2: 'Draw Two', wild: 'Wild', wd4: 'Wild Draw Four', echo: 'Echo' }[k.v] || k.v; return k.c ? CNAME[k.c] + ' ' + n : n };

// a small random number generator kept inside the state, so a new host carries on with the same one
function rnd(s) { s.rs = (s.rs + 0x6D2B79F5) >>> 0; let t = s.rs; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }
function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }

// teammates sit apart: deal seats round-robin from the biggest team down
export function arrange(players) {
  const by = new Map(); for (const p of players) { const k = p.team ?? -1; if (!by.has(k)) by.set(k, []); by.get(k).push(p) }
  // biggest team first, then fill every other seat: teammates end up apart whenever that is possible
  const list = [...by.values()].sort((a, b) => b.length - a.length).flat(), L = list.length, out = new Array(L);
  const pos = []; for (let k = 0; k < L; k += 2) pos.push(k); for (let k = 1; k < L; k += 2) pos.push(k);
  list.forEach((p, k) => out[pos[k]] = p);
  return out;
}

/* o: { mode:'classic'|'team', players:[{id,name,bot,team}], target: 0 (one round) or 500, seed, teams:[{name,sym,col}],
        order: a fixed deck order (the tutorial), timer: seconds or 0 } */
export function newGame(o) {
  const mode = o.mode === 'team' ? 'team' : 'classic';
  const s = { v: 1, mode, rules: { d4Any: mode === 'team', pile: mode === 'team' }, target: o.target || 0, timer: o.timer || 0, rs: (o.seed >>> 0) || 1,
    teams: mode === 'team' ? (o.teams || TEAMS).slice(0, 5).map((t, i) => ({ ...TEAMS[i], ...t })) : [],
    seats: [], score: {}, round: 0, starter: -1, n: 0, ev: [], fixed: o.order || null,
    tw: { weather: !!(o.tw && o.tw.weather), echo: !!(o.tw && o.tw.echo), blind: !!(o.tw && o.tw.blind) }, blinds: [], weather: null, prev: null, wt: 0 };
  const ps = mode === 'team' ? arrange(o.players) : o.players.slice();
  s.seats = ps.map(p => ({ id: p.id, name: p.name, bot: !!p.bot, team: mode === 'team' ? (p.team | 0) : null, hand: [], out: false, called: false, took: false }));
  for (const k of scoreKeys(s)) s.score[k] = 0;
  deal(s);
  return s;
}
const scoreKeys = s => s.mode === 'team' ? [...new Set(s.seats.map(x => x.team))].map(String) : s.seats.map(x => x.id);
export const teamOf = (s, i) => s.seats[i].team;
export const mates = (s, i, j) => s.mode === 'team' && s.seats[i].team === s.seats[j].team;

function deal(s) {
  const decks = s.seats.length > 6 ? 2 : 1;
  s.decks = decks; s.round++; s.dir = 1; s.pile = null; s.drew = null; s.open = null; s.hint = {}; s.over = null; s.color = null;
  const ids = Array.from({ length: 108 * decks }, (_, i) => i);
  if (s.tw && s.tw.echo) for (let k = 0; k < 4 * decks; k++) ids.push(ECHO0 + k);
  s.deck = s.fixed ? s.fixed.slice() : shuffle(s, ids);
  s.discard = []; s.blinds = []; s.prev = null; s.wt = 0;
  for (const x of s.seats) { x.hand = []; x.out = false; x.called = false; x.took = false }
  const blind = !!(s.tw && s.tw.blind && !s.fixed);
  for (let k = 0; k < HAND - (blind ? 1 : 0); k++) for (const x of s.seats) x.hand.push(s.deck.pop());
  if (blind) for (const x of s.seats) { const id = s.deck.pop(); x.hand.push(id); s.blinds.push(id) }   // the Blind card: face down, even to you
  // the first face-up card is a number card (an action or wild card goes back into the deck)
  for (let tries = 0; tries < 300; tries++) {
    const id = s.deck.pop(); if (/^\d$/.test(card(id).v)) { s.discard.push(id); break }
    s.deck.unshift(id);
  }
  s.color = card(top(s)).c;
  s.starter = (s.starter + 1) % s.seats.length; s.turn = s.starter;
  s.phase = 'play'; s.turnAt = 0;
  say(s, { t: 'deal', round: s.round });
  s.weather = s.tw && s.tw.weather && !s.fixed ? WKEYS[Math.floor(rnd(s) * WKEYS.length)] : null;
  if (s.weather) say(s, { t: 'weather', w: s.weather });
}
export const top = s => s.discard[s.discard.length - 1];
function say(s, e) { s.n++; s.ev.push({ ...e, n: s.n }); if (s.ev.length > 40) s.ev.splice(0, s.ev.length - 40) }
export const active = s => s.seats.map((x, i) => i).filter(i => !s.seats[i].out);

// the next seat still playing, going round in the current direction
export function nextSeat(s, from, steps = 1) {
  const L = s.seats.length; let i = from;
  for (let k = 0; k < steps; k++) { for (let g = 0; g < L; g++) { i = (i + s.dir + L) % L; if (!s.seats[i].out) break } }
  return i;
}

// can this card go on the pile now?
export function canPlay(s, i, id) {
  if (isBlind(s, id)) return !s.pile && s.drew == null && s.seats[i].hand.every(h => isBlind(s, h));   // only when it's all you have left
  return fits(s, i, id);
}
function fits(s, i, id) {
  const k = card(id), t = card(top(s)), hand = s.seats[i].hand;
  if (s.pile) return (k.v === 'd2' && s.pile.top === 'd2') || k.v === 'wd4';
  if (s.drew != null && id !== s.drew) return false;
  if (k.v === 'wd4') return s.rules.d4Any || !hand.some(h => h !== id && card(h).c === s.color && !isBlind(s, h));
  if (k.v === 'wild') return true;
  return k.c === s.color || k.v === t.v;
}
// what an Echo card would copy right now for seat i (null: nothing, it's just a coloured card)
export const echoOf = (s, i) => s.prev && s.prev.seat !== i && ACTIONS.includes(s.prev.v) ? s.prev.v : null;
export const playable = (s, i) => s.seats[i].hand.filter(id => canPlay(s, i, id));

function drawOne(s, i) {
  if (!s.deck.length) {   // the draw pile ran out: shuffle the played cards (all but the top one) back in
    const keep = s.discard.pop(); s.deck = shuffle(s, s.discard); s.discard = [keep];
    if (s.deck.length) say(s, { t: 'reshuffle' });
  }
  const id = s.deck.pop(); if (id == null) return null;
  s.seats[i].hand.push(id); s.seats[i].called = false; return id;
}
function draw(s, i, n) { const got = []; for (let k = 0; k < n; k++) { const id = drawOne(s, i); if (id == null) break; got.push(id) } return got }

function err(m) { return { ok: false, err: m } }
const OK = { ok: true };
// anything that happens closes the chance to catch someone who forgot to call (except calling or catching itself)
function closeCatch(s, by) { if (s.open != null && s.open !== by) s.open = null }

function endTurn(s, steps = 1) {
  s.drew = null;
  s.wt = (s.wt || 0) + 1;
  if (s.weather === 'wind' && s.wt % 3 === 0 && active(s).length > 2) { s.dir *= -1; say(s, { t: 'wind', dir: s.dir }) }   // Wind: every 3 turns the direction turns round
  s.turn = nextSeat(s, s.turn, steps); s.turnAt = 0; s.hint = {};
}

/* ---------- the actions ---------- */
export function play(s, i, id, color) {
  if (s.over) return err('The round is over.');
  if (s.turn !== i) return err('It isn\'t your turn.');
  const x = s.seats[i], at = x.hand.indexOf(id);
  if (at < 0) return err('That card isn\'t in your hand.');
  let blindPlay = false;
  if (isBlind(s, id)) {   // flipping the Blind card
    if (!canPlay(s, i, id)) return err('Your blind card can only be played last, when it\'s the only card you have.');
    s.blinds = s.blinds.filter(b => b !== id); closeCatch(s, i);
    if (!fits(s, i, id)) { say(s, { t: 'blindmiss', seat: i, card: id }); const got = draw(s, i, 1); say(s, { t: 'draw', seat: i, n: got.length, forced: true }); endTurn(s); return { ok: true, blindMiss: true } }
    blindPlay = true; say(s, { t: 'blind', seat: i, card: id });
    if (!card(id).c && !COLORS.includes(color)) color = COLORS[Math.floor(rnd(s) * 4)];
  }
  if (!canPlay(s, i, id) && !blindPlay) {
    // Fog: playing a card that doesn't match the hidden top card costs a card and the turn
    const k0 = card(id);
    if (s.weather === 'fog' && !s.pile && s.drew == null && k0.c && k0.c !== s.color) { closeCatch(s, i); say(s, { t: 'fogmiss', seat: i, card: id }); const got = draw(s, i, 1); say(s, { t: 'draw', seat: i, n: got.length, forced: true }); endTurn(s); return { ok: true, fogMiss: true } }
    return err(s.pile ? `Add a ${s.pile.top === 'd2' ? 'Draw Two or Wild Draw Four' : 'Wild Draw Four'}, or take the ${s.pile.n} cards.` :
    card(id).v === 'wd4' ? 'Wild Draw Four can only be played when you have no card of the current colour.' : s.drew != null ? 'You can only play the card you just drew, or pass.' : 'That card doesn\'t match the colour or the number.');
  }
  const k0 = card(id), echo = k0.v === 'echo' ? echoOf(s, i) : null, k = k0.v === 'echo' ? { c: k0.c, v: echo || 'echo' } : k0;
  if (!k.c && !COLORS.includes(color)) return err('Choose a colour for the wild card.');
  closeCatch(s, i);
  x.hand.splice(at, 1); s.discard.push(id); s.color = k.c || color; s.drew = null;
  say(s, { t: 'play', seat: i, card: id, color: s.color });
  if (k0.v === 'echo') say(s, { t: 'echo', seat: i, v: echo });
  s.prev = { seat: i, v: k.v }; s.lastBlind = blindPlay;
  // down to one card: safe if you called, otherwise anyone can catch you until the next player acts
  if (x.hand.length === 1) { if (!x.called) s.open = i }
  else x.called = false;
  const L = active(s).length;
  if (x.hand.length === 0) {
    x.out = true; say(s, { t: 'out', seat: i });
    if (s.mode === 'classic') return finish(s, i, k);
  }
  // Heatwave: a 7 swaps your hand with the opponent who has the fewest cards
  if (s.weather === 'heat' && k.v === '7' && x.hand.length) {
    let j = -1; s.seats.forEach((y, q) => { if (q !== i && !y.out && !mates(s, i, q) && (j < 0 || y.hand.length < s.seats[j].hand.length)) j = q });
    if (j >= 0) { const y = s.seats[j];[x.hand, y.hand] = [y.hand, x.hand]; x.called = y.called = false; if (s.open === i || s.open === j) s.open = null; say(s, { t: 'swap', seat: i, with: j }) }
  }
  // what the card does
  if (k.v === 'rev') {
    s.dir *= -1; say(s, { t: 'rev', dir: s.dir });
    if (L === 2) { say(s, { t: 'skip', seat: nextSeat(s, i) }); return afterPlay(s, i, 2) }   // two players: Reverse works like Skip
    return afterPlay(s, i, 1);
  }
  if (k.v === 'skip') { say(s, { t: 'skip', seat: nextSeat(s, i) }); return afterPlay(s, i, 2) }
  if (k.v === 'd2' || k.v === 'wd4') {
    const n = k.v === 'd2' ? 2 : 4;
    if (s.rules.pile) { s.pile = { n: (s.pile ? s.pile.n : 0) + n, top: k.v }; say(s, { t: 'pile', n: s.pile.n, seat: nextSeat(s, i) }); return afterPlay(s, i, 1) }
    const v = nextSeat(s, i); const got = draw(s, v, n); say(s, { t: 'draw', seat: v, n: got.length, forced: true }); say(s, { t: 'skip', seat: v });
    return afterPlay(s, i, 2);
  }
  return afterPlay(s, i, 1);
}
function afterPlay(s, i, steps) {
  if (s.mode === 'team' && teamDone(s, s.seats[i].team)) return finish(s, i);
  if (s.seats[i].out && active(s).length === 0) return finish(s, i);
  // steps from a player who just went out still count from their seat
  s.turn = i; endTurn(s, steps); return OK;
}
const teamDone = (s, t) => s.seats.every(x => x.team !== t || x.out);

export function drawCard(s, i) {
  if (s.over) return err('The round is over.');
  if (s.turn !== i) return err('It isn\'t your turn.');
  if (s.drew != null) return err('You already drew: play that card or pass.');
  closeCatch(s, i);
  if (s.pile) {   // can't add to the pile: take it all, and the turn passes
    const n = s.pile.n, got = draw(s, i, n); s.pile = null; say(s, { t: 'draw', seat: i, n: got.length, forced: true }); endTurn(s); return OK;
  }
  const got = draw(s, i, 1); say(s, { t: 'draw', seat: i, n: got.length });
  if (got.length && canPlay(s, i, got[0])) { s.drew = got[0]; return { ok: true, drew: got[0], can: true } }
  endTurn(s); return { ok: true, drew: got[0] ?? null, can: false };
}
export function pass(s, i) {
  if (s.over) return err('The round is over.');
  if (s.turn !== i) return err('It isn\'t your turn.');
  if (s.drew == null) return err('Draw a card first.');
  closeCatch(s, i); say(s, { t: 'pass', seat: i }); endTurn(s); return OK;
}
// out of time: the game draws for you and moves on
export function timeout(s, i) {
  if (s.over || s.turn !== i) return err('Not now.');
  if (s.drew != null) return pass(s, i);
  const r = drawCard(s, i); if (s.turn === i && s.drew != null) pass(s, i); say(s, { t: 'timeout', seat: i }); return r;
}
// "Last card!": before playing your second-to-last card, or right after it while you can still be caught
export function call(s, i) {
  const x = s.seats[i]; if (s.over || x.out) return err('Not now.');
  if (x.hand.length === 1 && s.open === i) { s.open = null; x.called = true; say(s, { t: 'call', seat: i }); return OK }
  if (x.hand.length === 2 && s.turn === i && !x.called) { x.called = true; say(s, { t: 'call', seat: i }); return OK }
  if (x.hand.length <= 2 && x.called) return err('You already called.');
  return err('You can call "Last card!" when you are about to have one card left.');
}
export function catchOut(s, by, i) {
  if (s.over) return err('Not now.');
  if (s.open !== i || i === by) return err('Nobody to catch.');
  if (mates(s, by, i)) return err('That\'s your teammate!');
  s.open = null; const got = draw(s, i, CATCH_DRAW); say(s, { t: 'catch', by, seat: i, n: got.length }); return OK;
}
// a coach (a teammate who is out) points at a card for a teammate whose turn it is
export function suggest(s, c, i, id) {
  if (s.over || s.mode !== 'team' || !s.seats[c].out || !mates(s, c, i) || s.seats[i].out) return err('Not now.');
  if (!s.seats[i].hand.includes(id)) return err('That card isn\'t in their hand.');
  s.hint[s.seats[i].id] = { card: id, from: c }; say(s, { t: 'hint', coach: c, seat: i }); return OK;
}
// once per round a coach lifts two cards out of a teammate's hand (they go to the bottom of the draw pile)
export function takeTwo(s, c, i, ids) {
  if (s.over || s.mode !== 'team') return err('Not now.');
  const x = s.seats[c], m = s.seats[i];
  if (!x.out || !mates(s, c, i) || m.out) return err('Only a teammate who is out can do that, for a teammate still playing.');
  if (x.took) return err('"Take two" was already used this round.');
  if (!Array.isArray(ids) || ids.length !== 2 || ids[0] === ids[1] || !ids.every(id => m.hand.includes(id))) return err('Choose two of their cards.');
  if (m.hand.length < 3) return err('They need to keep at least one card.');
  for (const id of ids) { m.hand.splice(m.hand.indexOf(id), 1); s.deck.unshift(id) }
  s.blinds = (s.blinds || []).filter(b => !ids.includes(b));
  x.took = true; if (m.hand.length === 1) m.called = true; if (s.open === i && m.hand.length > 1) s.open = null;
  say(s, { t: 'take2', coach: c, seat: i }); return OK;
}
// someone leaves: their cards go back into the deck and the game goes on without them
export function leave(s, id) {
  const i = s.seats.findIndex(x => x.id === id); if (i < 0) return err('Not at the table.');
  const x = s.seats[i], live = !s.over;
  if (live) { s.deck.push(...x.hand); s.blinds = (s.blinds || []).filter(b => !x.hand.includes(b)); shuffle(s, s.deck) }
  const idAt = k => (s.seats[k] || {}).id;
  const wasTurn = live && s.turn === i, turnId = wasTurn ? (s.seats.length > 1 ? idAt(nextSeat(s, i)) : null) : idAt(s.turn);
  const openId = s.open != null && s.open !== i ? idAt(s.open) : null, starterId = s.starter === i ? null : idAt(s.starter);
  if (wasTurn) { s.pile = null; s.drew = null }
  s.seats.splice(i, 1); delete s.score[id];
  const at = k => s.seats.findIndex(y => y.id === k);
  s.open = openId ? at(openId) : null; s.starter = starterId ? at(starterId) : i - 1;
  say(s, { t: 'leave', name: x.name });
  if (!s.seats.length) { s.over = { why: 'empty' }; return OK }
  if (!live) return OK;
  s.turn = turnId ? Math.max(0, at(turnId)) : 0; s.turnAt = 0;
  if (s.drew != null && !s.seats[s.turn].hand.includes(s.drew)) s.drew = null;
  // fewer than two players, or one team left: the game ends
  if (s.mode === 'classic' && s.seats.length < 2) return finish(s, 0, null, 'left');
  if (s.mode === 'team') {
    const teams = [...new Set(s.seats.map(y => y.team))];
    for (const t of teams) if (teamDone(s, t)) return finish(s, s.seats.findIndex(y => y.team === t));
    if (teams.length < 2) return finish(s, s.seats.findIndex(y => y.team === teams[0]), null, 'left');
  }
  if (s.seats[s.turn].out) s.turn = nextSeat(s, s.turn);
  return OK;
}

/* ---------- the end of a round ---------- */
function finish(s, i, lastCard, why) {
  // a Draw Two / Wild Draw Four as the last card still counts for the next player (classic)
  if (lastCard && (lastCard.v === 'd2' || lastCard.v === 'wd4') && s.mode === 'classic' && s.seats.length > 1) {
    const v = nextSeat(s, i); const got = draw(s, v, lastCard.v === 'd2' ? 2 : 4); say(s, { t: 'draw', seat: v, n: got.length, forced: true });
  }
  const w = s.seats[i], key = s.mode === 'team' ? String(w.team) : w.id;
  let pts = 0;
  for (const x of s.seats) if (s.mode === 'team' ? x.team !== w.team : x !== w) for (const id of x.hand) pts += points(id);
  const dbl = !!s.lastBlind && !why; if (dbl) pts *= 2;   // went out on the Blind card: double points
  s.score[key] = (s.score[key] || 0) + pts;
  const match = !s.target || s.score[key] >= s.target;
  s.over = { seat: i, id: w.id, team: s.mode === 'team' ? w.team : null, pts, match, why: why || 'won', blind: dbl };
  s.pile = null; s.drew = null; s.open = null; s.phase = 'over';
  say(s, { t: 'win', seat: i, team: s.over.team, pts, match });
  return OK;
}
export function nextRound(s) { if (!s.over || s.over.match) return err('Not now.'); deal(s); return OK }

// for the screen: whose seats can act now, and what a player sees
export const winnerName = s => !s.over ? '' : s.mode === 'team' ? 'Team ' + s.teams[s.over.team].name : (s.seats[s.over.seat] || {}).name || '';
export const handSize = (s, i) => s.seats[i].hand.length;
export function scoreRows(s) {
  if (s.mode === 'team') return Object.entries(s.score).map(([k, v]) => ({ team: +k, name: 'Team ' + s.teams[+k].name, sym: s.teams[+k].sym, col: s.teams[+k].col, pts: v })).sort((a, b) => b.pts - a.pts);
  return s.seats.map(x => ({ id: x.id, name: x.name, pts: s.score[x.id] || 0 })).sort((a, b) => b.pts - a.pts);
}
