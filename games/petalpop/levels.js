// PetalPop levels. Each new mechanic or board shape arrives on its own, with a short demonstration (intro) the first time.
// board: the shape; colors: how many flower kinds; moves; stars: scores for 1, 2 and 3 stars (1 star = passed);
// goals: water drops, soil patches or Twistvines to clear; soil / vines: how many on the board; drop: chance a new flower
// carries a water drop; can: drops that fill the watering can (a full can grows a Water Lily); seed: where soil and vines go.

const SQ = (w, h = w) => ({ shape: 'square', w, h });
const HEX = R => ({ shape: 'hexagon', R });
const DIA = n => ({ shape: 'diamond', n });
const CIR = K => ({ shape: 'circle', N: 10, K });
const CRO = (W, arm) => ({ shape: 'cross', W, arm });

export const LEVELS = [
  { board: SQ(7), colors: 5, moves: 18, stars: [2200, 4900, 8500], intro: ['swap'] },
  { board: SQ(7), colors: 5, moves: 18, stars: [2300, 4900, 8700], intro: ['four'] },
  { board: SQ(8), colors: 5, moves: 18, stars: [3000, 6500, 11400], intro: ['lt'] },
  { board: SQ(8), colors: 5, moves: 18, stars: [3800, 6500, 12100], intro: ['five'] },
  { board: HEX(3), colors: 6, moves: 18, stars: [2700, 4600, 8900], intro: ['hexagon'] },
  { board: SQ(8), colors: 5, moves: 20, goals: { water: 10 }, drop: 0.12, can: 6, stars: [1700, 3900, 4900], intro: ['water', 'lily'] },
  { board: HEX(3), colors: 6, moves: 20, goals: { water: 12 }, drop: 0.12, can: 6, stars: [1700, 4400, 5500] },
  { board: SQ(8), colors: 5, moves: 20, goals: { soil: 10 }, soil: 12, seed: 8, stars: [2400, 6800, 8500], intro: ['soil'] },
  { board: DIA(6), colors: 5, moves: 20, stars: [3100, 5100, 7400], intro: ['diamond'] },
  { board: SQ(8), colors: 5, moves: 22, goals: { soil: 8, water: 8 }, soil: 10, drop: 0.14, can: 7, seed: 10, stars: [3100, 7100, 8900], intro: ['lotus'] },
  { board: SQ(8), colors: 5, moves: 25, goals: { vine: 'all' }, vines: 2, seed: 11, stars: [1800, 4500, 6500], intro: ['vine'] },
  { board: HEX(4), colors: 6, moves: 22, goals: { vine: 'all' }, vines: 4, seed: 12, stars: [2800, 7600, 10300] },
  { board: CIR(3), colors: 5, moves: 20, stars: [2100, 3800, 4900], intro: ['circle'] },
  { board: DIA(6), colors: 5, moves: 22, goals: { water: 12 }, drop: 0.13, can: 6, seed: 14, stars: [1700, 4100, 5100] },
  { board: CIR(3), colors: 5, moves: 22, goals: { soil: 8 }, soil: 9, seed: 15, stars: [1500, 3300, 4200] },
  { board: CRO(9, 3), colors: 5, moves: 22, stars: [3100, 4700, 7000], intro: ['cross'] },
  { board: HEX(4), colors: 6, moves: 24, goals: { soil: 10, water: 10 }, soil: 12, drop: 0.13, can: 7, seed: 17, stars: [3600, 8600, 10700] },
  { board: CRO(9, 3), colors: 5, moves: 26, goals: { vine: 'all' }, vines: 4, seed: 18, stars: [1900, 4700, 5900] },
  { board: CIR(4), colors: 5, moves: 24, goals: { water: 14 }, drop: 0.13, can: 6, seed: 19, stars: [1800, 4200, 5400] },
  { board: DIA(7), colors: 5, moves: 24, goals: { vine: 'all', soil: 8 }, vines: 3, soil: 10, seed: 20, stars: [2500, 5700, 7100] },
  { board: SQ(8), colors: 6, moves: 25, stars: [2900, 4200, 6300] },
  { board: HEX(4), colors: 6, moves: 25, goals: { water: 14 }, drop: 0.14, can: 7, seed: 22, stars: [2400, 6700, 8300] },
  { board: CRO(10, 4), colors: 5, moves: 25, goals: { soil: 12, water: 10 }, soil: 14, drop: 0.13, can: 7, seed: 23, stars: [3600, 9200, 11500] },
  { board: CIR(4), colors: 5, moves: 25, goals: { vine: 'all' }, vines: 4, seed: 24, stars: [2000, 4600, 5700] },
  { board: DIA(7), colors: 6, moves: 26, goals: { water: 12, soil: 10 }, soil: 12, drop: 0.14, can: 7, seed: 25, stars: [2600, 5900, 7400] },
  { board: HEX(4), colors: 6, moves: 28, goals: { vine: 'all', soil: 10 }, vines: 4, soil: 12, seed: 26, stars: [4600, 10300, 12900] },
  { board: SQ(8), colors: 5, moves: 28, goals: { vine: 'all', water: 10 }, vines: 3, drop: 0.14, can: 7, seed: 27, stars: [2800, 5900, 9600] },
  { board: CRO(10, 4), colors: 6, moves: 28, goals: { water: 12, vine: 'all' }, vines: 4, drop: 0.14, can: 7, seed: 28, stars: [2400, 5400, 6700] },
  { board: CIR(4), colors: 6, moves: 28, goals: { soil: 10, water: 12, vine: 'all' }, vines: 3, soil: 12, drop: 0.14, can: 7, seed: 29, stars: [2800, 5800, 7200] },
  { board: HEX(4), colors: 6, moves: 30, goals: { soil: 12, water: 14, vine: 'all' }, vines: 5, soil: 14, drop: 0.14, can: 7, seed: 30, stars: [4600, 10600, 13700] },
];
LEVELS.forEach((lv, i) => { lv.n = i + 1; if (!lv.seed) lv.seed = i + 1 });

export const SHAPE_NAMES = { square: 'Square', hexagon: 'Hexagon', diamond: 'Diamond', circle: 'Circle', cross: 'Cross' };
