/* ==========================================================================
 * MACHINE CONFIG: HUFF N' MORE PUFF (Light & Wonder)
 * Every number is tagged C(...) confirmed with a source id (see sources.js)
 * or E(...) estimated. Par sheets (true reel strips / weights) are NOT public:
 * strips, wheel weights and house-prize weights below are MODELED to match
 * observed behavior and the chosen RTP - not the manufacturer's par sheet.
 *
 * To change denominations / bet levels: edit "denoms".
 * To change RTP settings: edit "rtpSettings" then run  node tools/calibrate.mjs
 *   (it solves each setting's house-prize tilt "alpha" so the exact model RTP
 *   equals the target, then  npm run test:mc  verifies with 10M spins).
 * ======================================================================== */
import { C, E } from './tags.js';
import CAL from './calibration.json' with { type: 'json' };

const pays75 = (a, b, c) => [a / 75, b / 75, c / 75]; // land paytable is in credits at the 75-credit base bet

export default {
  id: 'more',
  name: "Huff N' More Puff",
  short: 'More Puff',
  cabinet: C('Kascada Dual Screen (land); also online', 'gateCity'),
  layout: C('5 reels x 3 rows, 243 REEL WAYS', 'alcHelpMore'),
  baseBetCredits: C(75, 'fts', 'Land More Puff kept the 75-credit base bet of the original.'),
  // Pay symbols in SYM order: 9,10,J,Q,K,A,Toolbox,Tape,Piggy3,Piggy2,Piggy1 -> [3,4,5 of a kind] in x total bet
  pays: [
    E(pays75(3, 6, 15), '9'), E(pays75(3, 6, 15), '10'), E(pays75(4, 8, 20), 'J'), E(pays75(4, 8, 20), 'Q'), E(pays75(5, 10, 25), 'K'), E(pays75(5, 10, 25), 'A'),
    E(pays75(10, 20, 40), 'Toolbox'), E(pays75(10, 20, 40), 'Tape'),
    E(pays75(15, 30, 75), 'Piggy 3 (lazy pig)'), E(pays75(20, 40, 100), 'Piggy 2 (builder pig)'),
    { v: pays75(25, 50, 150), s: 'confirmed', src: 'fts', note: 'Piggy 1 (suit pig): 5 of a kind = 150 credits on a 75-credit bet = 2x bet (confirmed). 3- and 4-of-a-kind (25, 50) estimated.' },
  ],
  wildReels: C([2, 3, 4], 'alcHelpMore', 'WILD appears only on reels 2-4 and substitutes for all symbols except HARD HAT and BUZZ SAW.'),
  rules: {
    freeSpinsTrigger: C(6, 'alcHelpMore', '6 or more scattered HARD HATs trigger FREE SPINS.'),
    freeSpins: C(6, 'alcHelpMore', '6 free spins; also 6 for each wheel feature.'),
    retriggerHats: C(3, 'alcHelpMore', '3+ HARD HATs in a feature spin award 1 extra spin.'),
    wheelTrigger: C(3, 'alcHelpMore', '3+ scattered BUZZ SAWs trigger the WHEEL.'),
    brickOverflowX: C(10, 'alcHelpMore', 'Hat on brick with no frame left to upgrade or add: 10x total bet.'),
  },
  jackpots: {
    MINI: C(20, 'lnwMore', '$20 at $1 bet on L&W official screenshot (static, x bet).'),
    MINOR: C(100, 'lnwMore', '$100 at $1 bet.'),
    MAJOR: C(1000, 'lnwMore', '$1,000 at $1 bet.'),
    GRAND: C(5000, 'lnwMore', '$5,000 at $1 bet. Land cabinets may run Major/Grand as progressives; their reset values are not published (estimate: same multiples).'),
  },
  // House prize menus. Ranges confirmed (help screen); the specific steps and all weights are estimated.
  houses: {
    straw: { v: [[0.5, 34], [0.75, 26], [1, 20], [1.25, 10], [1.5, 6], [2, 4]], s: 'confirmed', src: 'alcHelpMore', note: 'Straw house: 0.5-2x total bet (range confirmed; steps & weights estimated).' },
    stick: { v: [[2, 40], [3, 28], [4, 16], [5, 9], [6, 5], [8, 3], ['MINI', 2.2], ['MINI2', 0.6], ['MINOR', 0.12]], s: 'confirmed', src: 'alcHelpMore', note: 'Stick house: 2-8x, MINI, MINI x2 or MINOR (confirmed menu; weights estimated).' },
    brick: { v: [[10, 40], [12, 28], [15, 20], [20, 13], [25, 8], [30, 5], [40, 3], [50, 2], [75, 1], [100, 0.6], [150, 0.3], [200, 0.18], [250, 0.12], ['MINI', 3], ['MINI2', 1.2], ['MINOR', 0.6], ['MAJOR', 0.03], ['GRAND', 0.003]], s: 'confirmed', src: 'alcHelpMore', note: 'Brick house: 10-250x, MINI, MINI x2, MINOR, MAJOR or GRAND (confirmed menu; weights estimated).' },
  },
  wheel: {
    // 12 visible wedges (equal on screen); the weights are the hidden odds (estimated). Wedge list confirmed (help screen).
    slots: E([
      { label: 'MINI', w: 9 }, { label: 'BUZZ', w: 10 }, { label: 'MINOR', w: 3 }, { label: 'MEGA', w: 10 },
      { label: 'MINI', w: 9 }, { label: 'MANSION', w: 6 }, { label: 'MAJOR', w: 0.35 }, { label: 'BUZZ', w: 10 },
      { label: 'MINI', w: 9 }, { label: 'MEGA', w: 10 }, { label: 'GRAND', w: 0.05 }, { label: 'MANSION', w: 6 },
    ], 'Wheel outcomes (Buzz Saw, Mansion, Mega Hat features; Mini/Minor/Major/Grand) confirmed by the help screen; the number of wedges and their odds are estimated.'),
    upgrade: {},
  },
  megaHat: { sizes: { v: [{ cols: 2, rows: 2, w: 55 }, { cols: 3, rows: 3, w: 35 }, { cols: 5, rows: 3, w: 10 }], s: 'confirmed', src: 'alcHelpMore', note: 'Mega Hat sizes 2x2, 3x3, 3x5 confirmed; their odds estimated.' } },
  mansion: { start: C('sawPositions', 'alcHelpMore', 'BRICK FRAME added at the position of each BUZZ SAW.'), count: 0 },
  // Mystery replacement symbols and their odds (mechanic confirmed by the help screen; odds estimated)
  mystery: { v: [['P1', 14], ['P2', 18], ['P3', 22], ['TOOL', 23], ['TAPE', 23]], s: 'confirmed', src: 'alcHelpMore', note: 'Reel positions randomly replaced with PIGGY1/2/3, TOOLBOX or TAPE (help screen); which symbol and how often are estimated.' },
  wheelSymbol: null,
  // Reel strip symbol counts (estimated; tuned so hit frequency, bonus frequency and RTP match the targets).
  strips: E({
    base: [
      { N: 8, T: 8, J: 7, Q: 7, K: 6, A: 6, TOOL: 6, TAPE: 6, P3: 5, P2: 4, P1: 4, MYST: 15, HAT: 13, SAW: 2, stack: { MYST: 3 } },
      { N: 8, T: 8, J: 7, Q: 7, K: 6, A: 6, TOOL: 6, TAPE: 6, P3: 5, P2: 4, P1: 4, MYST: 15, WILD: 8, HAT: 13, SAW: 3, stack: { MYST: 3 } },
      { N: 8, T: 8, J: 7, Q: 7, K: 6, A: 6, TOOL: 6, TAPE: 6, P3: 5, P2: 4, P1: 4, MYST: 15, WILD: 8, HAT: 13, SAW: 2, stack: { MYST: 3 } },
      { N: 8, T: 8, J: 7, Q: 7, K: 6, A: 6, TOOL: 6, TAPE: 6, P3: 5, P2: 4, P1: 4, MYST: 15, WILD: 8, HAT: 13, SAW: 3, stack: { MYST: 3 } },
      { N: 8, T: 8, J: 7, Q: 7, K: 6, A: 6, TOOL: 6, TAPE: 6, P3: 5, P2: 4, P1: 4, MYST: 15, HAT: 13, SAW: 2, stack: { MYST: 3 } },
    ],
    feature: [
      { N: 10, T: 10, J: 9, Q: 9, K: 8, A: 8, TOOL: 5, TAPE: 5, P3: 4, P2: 3, P1: 3, HAT: 9 },
      { N: 10, T: 10, J: 9, Q: 9, K: 8, A: 8, TOOL: 5, TAPE: 5, P3: 4, P2: 3, P1: 3, WILD: 3, HAT: 9 },
      { N: 10, T: 10, J: 9, Q: 9, K: 8, A: 8, TOOL: 5, TAPE: 5, P3: 4, P2: 3, P1: 3, WILD: 3, HAT: 9 },
      { N: 10, T: 10, J: 9, Q: 9, K: 8, A: 8, TOOL: 5, TAPE: 5, P3: 4, P2: 3, P1: 3, WILD: 3, HAT: 9 },
      { N: 10, T: 10, J: 9, Q: 9, K: 8, A: 8, TOOL: 5, TAPE: 5, P3: 4, P2: 3, P1: 3, HAT: 9 },
    ],
  }, 'Par sheets are confidential. Modeled strips: not the manufacturer\'s.'),
  // RTP settings offered. alpha = house-prize tilt solved by tools/calibrate.mjs.
  rtpSettings: [
    { key: '88', rtp: E(0.88, 'Typical penny-slot return (NGCB statewide 1c hold ~9-12%).'), alpha: CAL.more?.['88'] ?? 0.5, label: '88% (typical penny floor)' },
    { key: '90', rtp: E(0.90, 'Middle of the typical land range; default because Red Hawk does not publish returns.'), alpha: CAL.more?.['90'] ?? 0.4, label: '90% (default estimate)' },
    { key: '92', rtp: C(0.92, 'lnwMore', 'Published online version 92%.'), alpha: CAL.more?.['92'] ?? 0.3, label: '92%' },
    { key: '94', rtp: C(0.94, 'lostCabin', 'Top of published land spec ranges (~94-94.25%); online 94% version.'), alpha: CAL.more?.['94'] ?? 0.2, label: '94% (best land setting)' },
    { key: '96', rtp: C(0.96, 'alcHelpMore', 'Online 96.00% (help screen). Not a land setting.'), alpha: CAL.more?.['96'] ?? 0.1, label: '96% (online only)' },
  ],
  defaultRtp: '90',
  rtpNote: C('Online versions 87/90/92/94/96%; land spec blocks 86.5-94.25%', 'lnwMore'),
  // Denominations and bet levels ($ per spin). Min/max per denom confirmed at Gate City Casino; steps between are estimated.
  denoms: [
    { d: 0.01, bets: { v: [0.75, 1.50, 2.25, 3.00, 3.75, 4.50, 6.00, 7.50], s: 'confirmed', src: 'gateCity', note: 'Min $0.75 & max $7.50 confirmed (Gate City); steps between estimated (multiples of 75 credits).' } },
    { d: 0.02, bets: { v: [1.50, 3.00, 4.50, 6.00, 7.50, 9.00], s: 'confirmed', src: 'gateCity', note: 'Min $1.50 & max $9 confirmed; steps estimated.' } },
    { d: 0.05, bets: { v: [2.50, 3.75, 5.00, 7.50, 10.00, 12.50], s: 'confirmed', src: 'gateCity', note: 'Min $2.50 & max $12.50 confirmed; steps estimated.' } },
    { d: 0.10, bets: { v: [5.00, 7.50, 10.00, 15.00, 20.00, 25.00], s: 'confirmed', src: 'gateCity', note: 'Min $5 & max $25 confirmed; steps estimated.' } },
  ],
  betEffect: 'On this model every feature and jackpot is available at every bet and all pays scale with the bet, so the RTP is the same at every bet level (official screenshots show the jackpots as fixed multiples of the bet). A bigger bet only makes every swing bigger. On land cabinets that run Major/Grand as progressives, how the meters link to bet size is not published.',
  persistence: C('None between players. Frames and houses exist only inside a feature ("A frame appearing on a position is held for the remainder of the feature").', 'alcHelpMore'),
  targets: { hit: E(0.28, 'Land Huff N\' Puff spec hit frequencies run 23.31-32% (Lost Cabin); 28% chosen.'), freeSpins: E(1 / 128, 'Design target (about 1 in 130): not published; chosen so bonuses come roughly every 1.5-2 hours of... about every 10-15 minutes at 700 spins/h, in line with recorded play.'), wheel: E(1 / 330, 'Design target: not published.') },
  art: {
    logo: { file: 'art/more-logo.jpg', src: 'https://igaming.lnw.com/wp-content/uploads/2025/02/Huff-N-More-Puff-760-x-640.jpg' },
    shot: { file: 'art/more-shot.jpg', src: 'https://igaming.lnw.com/wp-content/uploads/2025/02/Huff-N-More-Puff-Basegame-1-960x540.jpg' },
  },
};
