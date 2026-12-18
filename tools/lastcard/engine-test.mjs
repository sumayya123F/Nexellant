// Last Card rules and computer player. Run: node tools/lastcard/engine-test.mjs
import * as E from '../../games/lastcard/engine.js';
import * as AI from '../../games/lastcard/ai.js';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } };
const P = (n, team) => Array.from({ length: n }, (_, k) => ({ id: 'p' + k, name: 'P' + k, team: team ? team[k] : undefined }));
// card ids by name: find a free id of a kind in the deck
const ID = (c, v, s, skip = []) => { for (let id = 0; id < 108 * (s ? s.decks : 1); id++) { const k = E.card(id); if (k.c === c && k.v === v && !skip.includes(id)) return id } };
// set up a table by hand: hands are lists of [colour, value]; the top card and colour
function table(mode, hands, topC = ['r', '5'], opt = {}) {
  const s = E.newGame({ mode, players: opt.players || P(hands.length, opt.team), seed: 7, target: opt.target || 0 });
  const used = [];
  const pick = ([c, v]) => { const id = ID(c, v, s, used); used.push(id); return id };
  s.discard = [pick(topC)]; s.color = topC[0] || 'r';
  s.seats.forEach((x, i) => x.hand = (hands[i] || []).map(pick));
  s.deck = []; for (let id = 0; id < 108 * s.decks; id++) if (!used.includes(id)) s.deck.push(id);
  s.turn = 0; s.dir = 1; s.pile = null; s.drew = null; s.open = null;
  return s;
}
const total = s => s.deck.length + s.discard.length + s.seats.reduce((a, x) => a + x.hand.length, 0);
const has = (s, i, c, v) => s.seats[i].hand.find(id => E.card(id).c === c && E.card(id).v === v);

/* the deck */
{
  const s = E.newGame({ mode: 'classic', players: P(4), seed: 1 });
  const all = Array.from({ length: 108 }, (_, i) => E.card(i)), cnt = f => all.filter(f).length;
  ok(cnt(k => k.v === '0') === 4 && cnt(k => k.v === '7') === 8 && cnt(k => k.v === 'skip') === 8 && cnt(k => k.v === 'rev') === 8 && cnt(k => k.v === 'd2') === 8 && cnt(k => k.v === 'wild') === 4 && cnt(k => k.v === 'wd4') === 4, '108 cards: 0 ×4, 1–9 ×8, Skip/Reverse/Draw Two ×8, Wild ×4, Wild Draw Four ×4');
  ok(s.seats.every(x => x.hand.length === 7) && /^\d$/.test(E.card(E.top(s)).v) && s.color === E.card(E.top(s)).c && total(s) === 108, 'deal: 7 cards each, the first card is a number card, its colour is the current colour');
  const big = E.newGame({ mode: 'team', players: P(10, [0, 0, 0, 0, 1, 1, 1, 2, 2, 2]), seed: 2 });
  ok(big.decks === 2 && total(big) === 216 && big.seats.every(x => x.hand.length === 7), 'more than 6 players: two decks');
}
/* matching */
{
  let s = table('classic', [[['r', '2'], ['b', '5'], ['g', '7']], [['y', '1']]]);
  ok(E.canPlay(s, 0, has(s, 0, 'r', '2')) && E.canPlay(s, 0, has(s, 0, 'b', '5')) && !E.canPlay(s, 0, has(s, 0, 'g', '7')), 'match by colour or by number, not neither');
  ok(!E.play(s, 0, has(s, 0, 'g', '7')).ok && s.seats[0].hand.length === 3, 'a card that doesn\'t match is refused');
  ok(!E.play(s, 1, has(s, 1, 'y', '1')).ok, 'nobody can play out of turn');
  s = table('classic', [[[null, 'wild'], ['b', '1']], [['y', '1']]]);
  ok(!E.play(s, 0, has(s, 0, null, 'wild')).ok, 'a wild needs a colour');
  ok(E.play(s, 0, has(s, 0, null, 'wild'), 'g').ok && s.color === 'g' && s.turn === 1, 'Wild: any time, choose the colour');
}
/* turn order, Skip, Reverse */
{
  let s = table('classic', [[['r', '1'], ['r', '9']], [['r', '2'], ['b', '9']], [['r', '3'], ['b', '9']], [['r', '4'], ['b', '9']]]);
  E.play(s, 0, has(s, 0, 'r', '1')); ok(s.turn === 1, 'turns go round in order');
  s = table('classic', [[['r', 'skip'], ['r', '9']], [['r', '2'], ['b', '9']], [['r', '3'], ['b', '9']]]);
  E.play(s, 0, has(s, 0, 'r', 'skip')); ok(s.turn === 2, 'Skip: the next player misses a turn');
  s = table('classic', [[['r', 'rev'], ['r', '9']], [['r', '2'], ['b', '9']], [['r', '3'], ['b', '9']], [['r', '4'], ['b', '9']]]);
  E.play(s, 0, has(s, 0, 'r', 'rev')); ok(s.turn === 3 && s.dir === -1, 'Reverse: play goes the other way');
  E.play(s, 3, has(s, 3, 'r', '4')); ok(s.turn === 2, '…and keeps going that way');
  s = table('classic', [[['r', 'rev'], ['r', '9'], ['b', '3']], [['r', '2'], ['b', '9']]]);
  E.play(s, 0, has(s, 0, 'r', 'rev')); ok(s.turn === 0, 'two players: Reverse works like Skip (you go again)');
}
/* Draw Two and Wild Draw Four (classic: official) */
{
  let s = table('classic', [[['r', 'd2'], ['r', '9']], [['b', '2'], ['b', '9']], [['b', '3'], ['b', '9']]]);
  E.play(s, 0, has(s, 0, 'r', 'd2')); ok(s.seats[1].hand.length === 4 && s.turn === 2, 'Draw Two: the next player draws 2 and misses their turn');
  s = table('classic', [[[null, 'wd4'], ['r', '9']], [['b', '2']], [['b', '3']]]);
  ok(!E.play(s, 0, has(s, 0, null, 'wd4'), 'b').ok, 'Classic: Wild Draw Four is refused while you hold a card of the current colour');
  s = table('classic', [[[null, 'wd4'], ['b', '9']], [['b', '2']], [['b', '3']]]);
  ok(E.play(s, 0, has(s, 0, null, 'wd4'), 'b').ok && s.seats[1].hand.length === 5 && s.turn === 2 && s.color === 'b', '…allowed with none: the next player draws 4 and is skipped, the colour changes');
  s = table('classic', [[['r', 'd2'], ['r', '9']], [['b', 'd2'], ['b', '9']], [['b', '3']]]);
  E.play(s, 0, has(s, 0, 'r', 'd2')); ok(s.pile === null && s.seats[1].hand.length === 4, 'Classic: draw cards don\'t pile up');
}
/* drawing and passing */
{
  let s = table('classic', [[['b', '1']], [['y', '1']]]); s.deck.push(ID('g', '3', s, [...s.seats[0].hand, ...s.seats[1].hand, ...s.discard]));
  ok(!E.pass(s, 0).ok, 'you can\'t pass without drawing');
  let r = E.drawCard(s, 0); ok(r.ok && !r.can && s.turn === 1 && s.seats[0].hand.length === 2, 'drawing a card that doesn\'t fit ends your turn');
  s = table('classic', [[['b', '1'], ['r', '7']], [['y', '1']]]); const g = s.deck.splice(s.deck.indexOf(ID('r', '3', s, s.seats.flatMap(x => x.hand))), 1)[0]; s.deck.push(g);
  r = E.drawCard(s, 0); ok(r.ok && r.can && s.drew === g && s.turn === 0, 'you may draw even with a card that fits; a drawn card that fits can be played…');
  ok(!E.play(s, 0, has(s, 0, 'r', '7')).ok, '…but only that card');
  ok(E.pass(s, 0).ok && s.turn === 1, '…or keep it and pass');
  s = table('classic', [[['b', '1']], [['y', '1']]]); s.deck = []; s.discard = [ID('g', '4', s), ID('g', '6', s), ID('r', '5', s)];
  E.drawCard(s, 0); ok(s.discard.length === 1 && total(s) === 5, 'an empty draw pile is shuffled back from the played cards');
  s = table('classic', [[['b', '1'], ['b', '2']], [['y', '1']]]); E.timeout(s, 0); ok(s.turn === 1 && s.seats[0].hand.length === 3, 'out of time: a card is drawn for you and play moves on');
}
/* Last card! and catching */
{
  let s = table('classic', [[['r', '1'], ['r', '2']], [['y', '1'], ['y', '2']], [['g', '1'], ['b', '3']]]);
  ok(E.call(s, 0).ok, 'call "Last card!" with two cards on your turn');
  E.play(s, 0, has(s, 0, 'r', '1')); ok(s.open === null && !E.catchOut(s, 1, 0).ok, 'called: nobody can catch you');
  s = table('classic', [[['r', '1'], ['r', '2']], [['y', '1'], ['y', '2']], [['g', '1'], ['b', '3']]]);
  E.play(s, 0, has(s, 0, 'r', '1')); ok(s.open === 0, 'forgot to call: you can be caught');
  ok(E.catchOut(s, 2, 0).ok && s.seats[0].hand.length === 3, 'Catch! makes them draw 2');
  s = table('classic', [[['r', '1'], ['r', '2']], [['y', '1'], ['y', '2']], [['g', '1'], ['b', '3']]]);
  E.play(s, 0, has(s, 0, 'r', '1')); ok(E.call(s, 0).ok && !E.catchOut(s, 2, 0).ok, 'calling right after playing (before anyone catches you) keeps you safe');
  s = table('classic', [[['r', '1'], ['r', '2']], [['r', '3'], ['y', '2']], [['g', '1'], ['b', '3']]]);
  E.play(s, 0, has(s, 0, 'r', '1')); E.play(s, 1, has(s, 1, 'r', '3')); ok(!E.catchOut(s, 2, 0).ok, 'once the next player plays, it\'s too late to catch');
  s = table('team', [[['r', '1'], ['r', '2']], [['y', '1'], ['y', '2']], [['g', '1'], ['b', '3']], [['g', '2'], ['b', '4']]], ['r', '5'], { team: [0, 1, 0, 1] });
  E.play(s, 0, has(s, 0, 'r', '1')); ok(!E.catchOut(s, 2, 0).ok && E.catchOut(s, 1, 0).ok, 'you can\'t catch your own teammate, only the other team');
}
/* winning and points */
{
  let s = table('classic', [[['r', '1']], [['y', '9'], [null, 'wild']], [['g', 'skip']]]);
  E.play(s, 0, has(s, 0, 'r', '1')); ok(s.over && s.over.seat === 0 && s.over.pts === 9 + 50 + 20 && s.score.p0 === 79, 'going out wins the round and scores the cards left in the other hands');
  s = table('classic', [[['r', 'd2']], [['y', '9']], [['g', '1']]]);
  E.play(s, 0, has(s, 0, 'r', 'd2')); ok(s.seats[1].hand.length === 3 && s.over.pts > 10, 'a Draw Two as the last card still makes the next player draw, and those cards count');
  s = E.newGame({ mode: 'classic', players: P(2), seed: 3, target: 500 }); s.score.p0 = 480;
  s.seats[0].hand = [s.seats[0].hand[0]]; s.turn = 0; s.discard.push(s.seats[0].hand[0]); s.color = E.card(s.seats[0].hand[0]).c || 'r';
  const top = s.seats[0].hand[0]; if (!E.card(top).c) s.color = 'r';
  E.play(s, 0, top, 'r'); ok(s.over && s.over.match && s.score.p0 >= 500, 'Play to 500: reaching 500 wins the match');
  s = E.newGame({ mode: 'classic', players: P(3), seed: 4, target: 500 }); s.seats[0].hand = [ID('r', '3', s)]; s.turn = 0; s.color = 'r';
  E.play(s, 0, s.seats[0].hand[0]); ok(s.over && !s.over.match, 'under 500: the match goes on');
  ok(E.nextRound(s).ok && !s.over && s.round === 2 && s.seats.every(x => x.hand.length === 7) && s.turn === 1 && s.score.p0 > 0, 'next round: new cards, the next player starts, points are kept');
}
/* Team mode: wild style */
{
  const seats = E.arrange(P(6, [0, 0, 0, 1, 1, 2]));
  ok(seats.every((x, k) => x.team !== seats[(k + 1) % seats.length].team), 'teammates sit apart (uneven teams too)');
  let s = table('team', [[[null, 'wd4'], ['r', '9']], [['b', '2'], ['b', 'd2']], [['b', '3']], [['g', '3']]], ['r', '5'], { team: [0, 1, 0, 1] });
  ok(E.play(s, 0, has(s, 0, null, 'wd4'), 'b').ok, 'Team: Wild Draw Four any time');
  ok(s.pile && s.pile.n === 4 && s.turn === 1, 'the draw cards wait as a pile for the next player');
  ok(!E.play(s, 1, has(s, 1, 'b', 'd2')).ok, 'a +2 can\'t go on a +4');
  ok(E.drawCard(s, 1).ok && s.seats[1].hand.length === 6 && s.turn === 2 && !s.pile, 'can\'t add: take the whole pile and the turn passes');
  s = table('team', [[['r', 'd2'], ['r', '9']], [['r', 'd2'], ['b', '1']], [[null, 'wd4'], ['b', '3']], [['g', '3']]], ['r', '5'], { team: [0, 1, 0, 1] });
  E.play(s, 0, has(s, 0, 'r', 'd2')); ok(E.play(s, 1, has(s, 1, 'r', 'd2')).ok && s.pile.n === 4, '+2 on +2');
  ok(!E.play(s, 2, has(s, 2, 'b', '3')).ok && E.play(s, 2, has(s, 2, null, 'wd4'), 'g').ok && s.pile.n === 8, 'with a pile you must add (+4 on +2) or draw');
  E.drawCard(s, 3); ok(s.seats[3].hand.length === 9, 'the next one takes all 8');
}
/* Team mode: coaches and winning together */
{
  let s = table('team', [[['r', '1']], [['y', '1'], ['y', '2'], ['y', '3']], [['r', '2'], ['r', '3'], ['g', '4'], ['b', '6']], [['g', '1'], ['g', '7']]], ['r', '5'], { team: [0, 1, 0, 1] });
  s.seats[0].called = true; E.play(s, 0, has(s, 0, 'r', '1'));
  ok(s.seats[0].out && !s.over && s.turn === 1, 'Team: going out doesn\'t end the round until your whole team is out');
  E.drawCard(s, 1); if (s.drew != null) E.pass(s, 1);
  ok(s.turn === 2, '…play goes on with your teammate');
  ok(E.suggest(s, 0, 2, has(s, 2, 'r', '2')).ok && s.hint.p2 && s.hint.p2.card === has(s, 2, 'r', '2'), 'a coach can point at a card for a teammate');
  ok(!E.suggest(s, 0, 1, s.seats[1].hand[0]).ok, '…but not for the other team');
  const two = [has(s, 2, 'g', '4'), has(s, 2, 'b', '6')], before = total(s);
  ok(E.takeTwo(s, 0, 2, two).ok && s.seats[2].hand.length === 2 && total(s) === before, '"Take two" lifts 2 cards out of a teammate\'s hand (they go back in the deck)');
  ok(!E.takeTwo(s, 0, 2, s.seats[2].hand.slice(0, 2)).ok, '…once per round');
  E.call(s, 2); E.play(s, 2, has(s, 2, 'r', '2')); E.drawCard(s, 3); if (s.drew != null) E.pass(s, 3);
  ok(s.turn === 1, 'a player who is out is skipped in the turn order');
  s.seats[2].called = true; E.drawCard(s, 1); E.pass(s, 1);
  if (s.turn !== 2) { s.turn = 2 } s.color = 'r'; E.play(s, 2, has(s, 2, 'r', '3'));
  ok(s.over && s.over.team === 0 && s.over.pts === s.seats.filter(x => x.team === 1).flatMap(x => x.hand).reduce((a, id) => a + E.points(id), 0) && s.score['0'] === s.over.pts, 'the team wins when all its players are out, and scores the other team\'s cards');
}
/* leaving */
{
  let s = E.newGame({ mode: 'classic', players: P(4), seed: 9 }); s.turn = 1;
  E.leave(s, 'p1'); ok(s.seats.length === 3 && total(s) === 108 && s.seats[s.turn].id === 'p2', 'someone leaves on their turn: their cards go back in the deck, the next player goes');
  E.leave(s, 'p0'); ok(s.seats[s.turn].id === 'p2' && total(s) === 108, 'someone else leaves: the turn stays with the right player');
  E.leave(s, 'p3'); ok(s.over && s.over.why === 'left' && s.over.id === 'p2', 'only one player left: they win');
  s = E.newGame({ mode: 'team', players: P(4, [0, 0, 1, 1]), seed: 9 });
  E.leave(s, 'p2'); ok(!s.over, 'a team with someone left goes on');
  E.leave(s, 'p3'); ok(s.over && s.over.team === 0, 'a whole team gone: the other team wins');
}
/* the computer player */
{
  let s = table('classic', [[['r', '7'], ['r', 'skip'], ['b', '1']], [['y', '1']], [['g', '2'], ['g', '3']]]);
  let m = AI.choose(s, 0); ok(m.t === 'play' && E.card(m.card).v === 'skip', 'computer: stops a player who is about to go out');
  s = table('classic', [[['r', '7'], [null, 'wild'], ['b', '1'], ['b', '4']], [['y', '1'], ['y', '2'], ['y', '3'], ['y', '4']], [['g', '2'], ['g', '3']]]);
  m = AI.choose(s, 0); ok(E.card(m.card).v === '7', 'computer: keeps a wild for later when another card fits');
  s = table('classic', [[[null, 'wild'], ['b', '1'], ['b', '4'], ['g', '1']], [['y', '1'], ['y', '2'], ['y', '3']]]);
  m = AI.choose(s, 0); ok(m.color === 'b', 'computer: picks the colour it holds most of');
  s = table('team', [[['r', 'skip'], ['r', '7'], ['b', '1']], [['y', '1'], ['y', '2'], ['y', '5']], [['g', '2']], [['g', '3'], ['g', '4']]], ['r', '5'], { team: [0, 0, 1, 1] });
  s.seats = E.arrange(s.seats.map(x => ({ ...x }))); // keep as set: seat 1 is a teammate next
  s = table('team', [[['r', 'skip'], ['r', '7'], ['b', '1']], [['y', '1'], ['y', '2'], ['y', '5']], [['g', '2'], ['b', '9'], ['b', '8']]], ['r', '5'], { players: [{ id: 'a', name: 'A', team: 0 }, { id: 'b', name: 'B', team: 0 }, { id: 'c', name: 'C', team: 1 }] });
  s.seats.forEach((x, k) => x.team = [0, 0, 1][k]);
  m = AI.choose(s, 0); ok(E.card(m.card).v === '7', 'computer: doesn\'t skip its own teammate');
  s = table('team', [[['r', 'd2'], ['b', '1']], [['y', '1']], [['g', '2']]], ['r', '5']); s.seats.forEach((x, k) => x.team = [0, 0, 1][k]); s.pile = { n: 2, top: 'd2' };
  m = AI.choose(s, 0); ok(m.t === 'draw', 'computer: won\'t pass a pile to its own teammate');
}
/* many full games between computer players: every move legal, no card lost or doubled, every game ends */
{
  let games = 0, moves = 0, bad = 0, stuck = 0, lost = 0;
  const run = (mode, n, team, seed, target) => {
    const s = E.newGame({ mode, players: P(n, team), seed, target }); const T = total(s);
    for (let k = 0; k < 6000 && !(s.over && s.over.match); k++) {
      if (s.over) { E.nextRound(s); continue }
      const i = s.turn;
      if (s.seats[i].hand.length === 2 && k % 3) E.call(s, i);
      // a coach on the team helps now and then
      if (mode === 'team') s.seats.forEach((c, j) => { if (c.out && !c.took && k % 5 === 0) { const w = AI.helpWho(s, j); if (w != null) { const two = AI.takePick(s, w); if (two) E.takeTwo(s, j, w, two) } } });
      const m = AI.choose(s, i); const r = m.t === 'play' ? E.play(s, i, m.card, m.color) : m.t === 'draw' ? E.drawCard(s, i) : E.pass(s, i);
      if (!r.ok) { bad++; if (bad < 4) console.log('illegal move', m, r.err); break }
      moves++;
      if (s.open != null && k % 2) { const by = s.seats.findIndex((x, j) => j !== s.open && !E.mates(s, j, s.open)); if (by >= 0) E.catchOut(s, by, s.open) }
      if (total(s) !== T) { lost++; break }
    }
    if (!(s.over && s.over.match)) stuck++;
    games++;
  };
  for (let g = 0; g < 400; g++) run('classic', 2 + g % 4, null, 1000 + g, g % 3 ? 0 : 500);
  const T = [[0, 1], [0, 0, 1, 1], [0, 0, 0, 1, 1], [0, 1, 2], [0, 0, 1, 1, 2, 2, 3], [0, 0, 0, 0, 1, 1, 1, 2, 2, 2], [0, 1, 2, 3, 4, 0, 1, 2, 3, 4]];
  for (let g = 0; g < 400; g++) { const t = T[g % T.length]; run('team', t.length, t, 5000 + g, g % 4 ? 0 : 500) }
  ok(bad === 0, `computer players never make an illegal move (${moves} moves in ${games} games)`);
  ok(lost === 0, 'no card is ever lost or doubled');
  ok(stuck === 0, `every game ends (${stuck} didn't)`);
}
console.log(fail ? `${fail} of ${pass + fail} FAILED` : `ALL ${pass} PASS`);
process.exit(fail ? 1 : 0);
