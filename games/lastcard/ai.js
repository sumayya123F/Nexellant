// Last Card — the computer player: always legal, and sensible. It keeps wilds for later, picks the colour it holds most
// of, stops a player who is close to going out, never hurts its own teammate when it can help it, and coaches its team.
import { COLORS, card, canPlay, nextSeat, mates, points, echoOf, isBlind } from './engine.js';

const colourCount = (hand, skip) => { const n = { r: 0, y: 0, g: 0, b: 0 }; for (const id of hand) if (id !== skip && card(id).c) n[card(id).c]++; return n };
export function bestColour(hand, skip) { const n = colourCount(hand, skip); return COLORS.reduce((a, c) => n[c] > n[a] ? c : a, COLORS[0]) }

// how good a legal card is to play now (higher is better)
function worth(s, i, id) {
  const x = s.seats[i], k = card(id), hand = x.hand, nxt = nextSeat(s, i), friend = mates(s, i, nxt), them = s.seats[nxt];
  const danger = !friend && them.hand.length <= 2;                       // the next player is about to go out
  const v = k.v === 'echo' ? echoOf(s, i) : k.v;                         // an Echo card does what it copies
  const act = v === 'skip' || v === 'rev' || v === 'd2' || v === 'wd4';
  const n = colourCount(hand, id);
  let w = points(id) * .4;                                               // get rid of high cards first
  if (k.c) w += n[k.c] * 3;                                              // stay in the colour you hold most of
  if (k.v === 'wild') w -= hand.length > 2 ? 40 : 0;                     // keep wilds for when nothing else fits
  if (k.v === 'wd4') w -= danger ? -30 : hand.length > 2 ? 55 : 0;
  if (danger && act) w += 60;                                            // stop them
  if (friend && (v === 'skip' || v === 'd2' || v === 'wd4')) w -= 70;   // don't hit your own teammate
  if (friend && k.v === 'rev' && s.seats.filter(y => !y.out).length > 2) w -= 10;
  if (!friend && them.hand.length <= 4 && act) w += 12;
  return w;
}

// the move for seat i on its turn: {t:'play', card, color} | {t:'draw'} | {t:'pass'}
export function choose(s, i) {
  const x = s.seats[i];
  // in Fog the computer can't see the top card either: it only plays what it knows fits (the colour, a wild, its blind card)
  const legal = x.hand.filter(id => canPlay(s, i, id) && (s.weather !== 'fog' || s.pile || s.drew != null || !card(id).c || card(id).c === s.color || isBlind(s, id)));
  const mk = id => ({ t: 'play', card: id, color: card(id).c ? undefined : bestColour(x.hand, id) });
  if (s.drew != null) return legal.includes(s.drew) ? mk(s.drew) : { t: 'pass' };
  if (!legal.length) return { t: 'draw' };
  if (s.pile) {   // add to the pile, unless that only passes it to your own teammate
    if (mates(s, i, nextSeat(s, i))) return { t: 'draw' };
    const d2 = legal.find(id => card(id).v === 'd2'); return mk(d2 ?? legal[0]);
  }
  let best = legal[0], bw = -1e9;
  for (const id of legal) { const w = worth(s, i, id); if (w > bw) { bw = w; best = id } }
  return mk(best);
}

// a coach's tip for a teammate whose turn it is (the card the computer would play), or null
export function tip(s, i) { const m = choose(s, i); return m.t === 'play' ? m.card : null }
// which two cards a coach lifts out of a teammate's hand: the hardest to get rid of (big, odd colours; never a wild)
export function takePick(s, i) {
  const hand = s.seats[i].hand; if (hand.length < 3) return null;
  const n = colourCount(hand), score = id => card(id).c ? points(id) + (6 - n[card(id).c]) * 4 : -1000;
  const two = hand.slice().sort((a, b) => score(b) - score(a)).slice(0, 2);
  return two.length === 2 && two.every(id => card(id).c) ? two : null;
}
// the teammate a coach should help most (still playing, most cards)
export function helpWho(s, c) {
  let w = -1, best = null; s.seats.forEach((y, j) => { if (j !== c && !y.out && mates(s, c, j) && y.hand.length > w) { w = y.hand.length; best = j } });
  return best;
}
