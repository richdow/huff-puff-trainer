/* ==========================================================================
 * MACHINE CONFIG: HUFF N' LOTS OF PUFF (Light & Wonder)
 * Two different games share this name (Lost Cabin): the ONLINE build is a
 * Super Wheel game (fully documented rules), the LAND build on the Cosmic
 * Dual Screen adds three "pots" (Multi Hat, Unlock Palace, Mega Hat) and
 * diamond "Palace" houses whose rules are not published. This config models
 * the documented Super Wheel rules and uses the LAND figures that are
 * published (denominations, max bets, RTP range, hit frequency, jackpot
 * resets). See the About screen for the gap.
 * Tags: C(...) confirmed with source id, E(...) estimated. See more.js for how to edit.
 * ======================================================================== */
import { C, E } from './tags.js';
import CAL from './calibration.json' with { type: 'json' };

export default {
  id: 'lots',
  name: "Huff N' Lots of Puff",
  short: 'Lots of Puff',
  cabinet: C('Cosmic Dual Screen (land); also online', 'ggbLots'),
  layout: C('5 reels x 3 rows (6 rows in Super features), 243 ways', 'aboutLots'),
  baseBetCredits: E(100, 'Not published for Lots of Puff; assumed equal to Huff N\' Even More Puff\'s 100-credit standard (Flip The Switch).'),
  pays: [
    E([0.02, 0.05, 0.10], '9 (5-kind 0.10x reported by AboutSlots)'), E([0.02, 0.05, 0.10], '10'), E([0.03, 0.06, 0.15], 'J'), E([0.03, 0.06, 0.15], 'Q'), E([0.04, 0.08, 0.20], 'K'), E([0.04, 0.08, 0.20], 'A (5-kind 0.20x reported)'),
    E([0.10, 0.20, 0.50], 'Toolbox (0.10-0.50x reported)'), E([0.10, 0.20, 0.50], 'Tape'),
    E([0.15, 0.30, 0.75], 'Piggy 3'), E([0.20, 0.40, 1.00], 'Piggy 2'),
    { v: [0.30, 0.60, 1.50], s: 'estimated', src: 'aboutLots', note: 'Piggy 1: 5-kind 1.5x bet as reported by AboutSlots (secondary, online build); 3/4-kind estimated.' },
  ],
  wildReels: { v: [2, 4], s: 'confirmed', src: 'aboutLots', note: 'Wolf WILD on reels 2 and 4 (secondary source); substitutes except Hard Hat, Buzz Saw, Wheel.' },
  rules: {
    freeSpinsTrigger: C(6, 'lnwLots', 'Land 6 hard hats to trigger free spins.'),
    freeSpins: C(6, 'aboutLots', '6 free spins.'),
    retriggerHats: E(3, 'Assumed same as Huff N\' More Puff help screen (3+ hats = +1 spin).'),
    wheelTrigger: C(3, 'lnwLots', 'Land 3+ Buzz Saw symbols for a spin of the Wheel.'),
    brickOverflowX: E(10, 'Assumed same as Huff N\' More Puff (10x).'),
  },
  jackpots: {
    MINI: C(20, 'lnwLots', '$20 at $1 bet (L&W official screenshot).'),
    MINOR: C(100, 'lnwLots', '$100 at $1 bet.'),
    MAJOR: C(1000, 'lnwLots', '$1,000 at $1 bet; land: Major progressive resets at $1,000 (GGB).'),
    GRAND: C(5000, 'lnwLots', '$5,000 at $1 bet.'),
    SUPER: C(7500, 'lnwLots', '$7,500 at $1 bet; land top award progressive resets at $7,500 (GGB).'),
  },
  houses: {
    straw: { v: [[0.5, 30], [0.75, 26], [1, 22], [1.25, 14]], s: 'estimated', src: 'aboutLots', note: 'Straw 0.5-1.25x (range from AboutSlots, secondary); steps & weights estimated.' },
    stick: { v: [[1.5, 30], [2, 26], [2.5, 18], [3, 14], [4, 9], [5, 6], ['MINI', 2.2], ['MINI2', 0.6], ['MINOR', 0.12]], s: 'estimated', src: 'aboutLots', note: 'Wood 1.5-5x, Mini, Mini x2, Minor (range from AboutSlots); weights estimated.' },
    brick: { v: [[5, 30], [6, 24], [8, 20], [10, 16], [12, 12], [15, 10], [20, 8], [25, 6], [30, 5], [40, 3.5], [50, 2.5], [75, 1.5], [100, 1], [125, 0.6], [150, 0.4], [180, 0.3], ['MINI', 3], ['MINI2', 1.2], ['MINOR', 0.6], ['MAJOR', 0.03], ['GRAND', 0.003]], s: 'estimated', src: 'aboutLots', note: 'Brick 5-180x, Mini..Grand (range from AboutSlots); weights estimated.' },
  },
  wheel: {
    slots: E([
      { label: 'MINI', w: 9 }, { label: 'BUZZ', w: 10 }, { label: 'MINOR', w: 3 }, { label: 'MEGA', w: 10 },
      { label: 'MINI', w: 9 }, { label: 'MANSION', w: 6 }, { label: 'MAJOR', w: 0.35 }, { label: 'BUZZ', w: 10 },
      { label: 'MINI', w: 9 }, { label: 'MEGA', w: 10 }, { label: 'GRAND', w: 0.05 }, { label: 'MANSION', w: 6 },
    ], 'Wedge labels from L&W/AboutSlots; count of wedges and odds estimated. An upgraded wedge keeps the same odds.'),
    upgrade: C({ MINI: 'MINOR', MINOR: 'MAJOR', MAJOR: 'GRAND', GRAND: 'SUPER', MEGA: 'SUPER_MEGA', MANSION: 'SUPER_MANSION' }, 'aboutLots', 'Wedge upgrade ladder (AboutSlots); "upgrade to the super wheel where all features are supersized" (L&W).'),
  },
  // Mystery replacement symbols and their odds (mechanic confirmed by the help screen; odds estimated)
  mystery: { v: [['P1', 14], ['P2', 18], ['P3', 22], ['TOOL', 23], ['TAPE', 23]], s: 'confirmed', src: 'alcHelpMore', note: 'Reel positions randomly replaced with PIGGY1/2/3, TOOLBOX or TAPE (help screen); which symbol and how often are estimated.' },
  wheelSymbol: { reels: C([2, 4], 'aboutLots', 'Wheel symbols land on reels 2 and 4 and upgrade a wedge.'), persistence: E('Upgrades stay until the next wheel spin, separately for each bet level', 'Not stated in any public rules we found. Modeled this way because the upgrades must carry across spins to matter; per-bet storage is typical of L&W persistence but unconfirmed.') },
  megaHat: { sizes: { v: [{ cols: 2, rows: 2, w: 55 }, { cols: 3, rows: 3, w: 35 }, { cols: 5, rows: 3, w: 10 }], s: 'confirmed', src: 'lnwLots', note: '2x2, 3x3 or 3x5 Mega Hats (L&W); odds estimated.' } },
  mansion: { start: C('random', 'aboutLots', '3 Hard Hats randomly placed create Brick Frames.'), count: 3 },
  strips: E({
    base: [
      { N: 13, T: 13, J: 9, Q: 9, K: 8, A: 8, TOOL: 6, TAPE: 6, P3: 5, P2: 4, P1: 4, MYST: 24, HAT: 16, SAW: 2, stack: { MYST: 3 } },
      { N: 13, T: 13, J: 9, Q: 9, K: 8, A: 8, TOOL: 6, TAPE: 6, P3: 5, P2: 4, P1: 4, MYST: 24, WILD: 13, HAT: 16, SAW: 3, WHEEL: 1, stack: { MYST: 3 } },
      { N: 13, T: 13, J: 9, Q: 9, K: 8, A: 8, TOOL: 6, TAPE: 6, P3: 5, P2: 4, P1: 4, MYST: 24, HAT: 16, SAW: 3, stack: { MYST: 3 } },
      { N: 13, T: 13, J: 9, Q: 9, K: 8, A: 8, TOOL: 6, TAPE: 6, P3: 5, P2: 4, P1: 4, MYST: 24, WILD: 13, HAT: 16, SAW: 3, WHEEL: 1, stack: { MYST: 3 } },
      { N: 13, T: 13, J: 9, Q: 9, K: 8, A: 8, TOOL: 6, TAPE: 6, P3: 5, P2: 4, P1: 4, MYST: 24, HAT: 16, SAW: 3, stack: { MYST: 3 } },
    ],
    feature: [
      { N: 13, T: 13, J: 9, Q: 9, K: 8, A: 8, TOOL: 5, TAPE: 5, P3: 4, P2: 3, P1: 3, HAT: 9 },
      { N: 13, T: 13, J: 9, Q: 9, K: 8, A: 8, TOOL: 5, TAPE: 5, P3: 4, P2: 3, P1: 3, WILD: 3, HAT: 9 },
      { N: 13, T: 13, J: 9, Q: 9, K: 8, A: 8, TOOL: 5, TAPE: 5, P3: 4, P2: 3, P1: 3, HAT: 9 },
      { N: 13, T: 13, J: 9, Q: 9, K: 8, A: 8, TOOL: 5, TAPE: 5, P3: 4, P2: 3, P1: 3, WILD: 3, HAT: 9 },
      { N: 13, T: 13, J: 9, Q: 9, K: 8, A: 8, TOOL: 5, TAPE: 5, P3: 4, P2: 3, P1: 3, HAT: 9 },
    ],
  }, 'Par sheets are confidential. Modeled strips.'),
  rtpSettings: [
    { key: '86.5', rtp: C(0.865, 'ggbLots', 'Bottom of the published land range.'), alpha: CAL.lots?.['86.5'] ?? 0.5, label: '86.5% (lowest land setting)' },
    { key: '88', rtp: E(0.88, 'Typical penny-slot return.'), alpha: CAL.lots?.['88'] ?? 0.45, label: '88%' },
    { key: '90', rtp: E(0.90, 'Middle of the land range; default because Red Hawk does not publish returns.'), alpha: CAL.lots?.['90'] ?? 0.4, label: '90% (default estimate)' },
    { key: '92', rtp: C(0.92, 'lnwLots', 'Published version 92%.'), alpha: CAL.lots?.['92'] ?? 0.3, label: '92%' },
    { key: '94', rtp: C(0.94, 'ggbLots', 'Top of the published land range.'), alpha: CAL.lots?.['94'] ?? 0.2, label: '94% (best land setting)' },
    { key: '96', rtp: C(0.96, 'lnwLots', 'Online 96% version. Not a land setting.'), alpha: CAL.lots?.['96'] ?? 0.1, label: '96% (online only)' },
  ],
  defaultRtp: '90',
  rtpNote: C('Land RTP range 86.5%-94% (GGB); online 87/90/92/94/96% (L&W)', 'ggbLots'),
  denoms: [
    { d: 0.01, bets: { v: [1.00, 2.00, 3.00, 4.00, 5.00, 6.00, 7.50], s: 'confirmed', src: 'ggbLots', note: 'Max $7.50 confirmed (GGB); min $1 (100 credits) and steps estimated.' } },
    { d: 0.02, bets: { v: [2.00, 4.00, 6.00, 8.00, 10.00, 12.00, 15.00], s: 'confirmed', src: 'ggbLots', note: 'Max $15 confirmed; min and steps estimated.' } },
    { d: 0.05, bets: { v: [5.00, 7.50, 10.00, 15.00, 20.00, 25.00], s: 'confirmed', src: 'ggbLots', note: 'Max $25 confirmed; min and steps estimated.' } },
    { d: 0.10, bets: { v: [10.00, 15.00, 20.00, 30.00, 40.00], s: 'confirmed', src: 'ggbLots', note: 'Max $40 confirmed; min and steps estimated.' } },
    { d: 0.25, bets: { v: [25.00, 37.50, 50.00, 62.50], s: 'confirmed', src: 'ggbLots', note: 'Max $62.50 confirmed (GGB lists max bets 7.50/15/25/40/62.50; the mapping to denominations is our reading).' } },
  ],
  betEffect: 'All features and jackpots are available at every bet and pays scale with bet, so the RTP is the same at every bet level. The one bet-level effect: wheel upgrades (modeled) are stored per bet level, so switching bets shows you a different wheel. On land, the Major ($1,000 reset) and top award ($7,500 reset) are progressives; how their odds scale with bet is not published.',
  persistence: E('Wheel-wedge upgrades persist across spins (modeled per bet level). Land pots (Multi Hat / Unlock Palace / Mega Hat) are not documented to carry value to the next player.', 'Lost Cabin found no documented player-to-player board state on this title; only progressive meter values outlive a player.'),
  targets: { hit: C(0.2331, 'ggbLots', 'Land hit frequency 23.31% (GGB spec).'), freeSpins: E(1 / 183, 'Design target: not published.'), wheel: E(1 / 447, 'Design target: not published. Lower than More Puff because upgraded wheels pay more.') },
  art: {
    logo: { file: 'art/lots-logo.png', src: 'https://igaming.lnw.com/wp-content/uploads/2025/09/Huff-N-Lots-Of-Puff_Button-1000x1000-1.png' },
    shot: { file: 'art/lots-shot.png', src: 'https://igaming.lnw.com/wp-content/uploads/2025/09/Untitled-design-16-960x540.png' },
  },
};
