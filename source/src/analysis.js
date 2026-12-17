/* ==========================================================================
 * EXACT BASE-GAME MATH (no simulation): because reels stop independently,
 * the expected 243-ways pay and the scatter trigger odds can be computed
 * exactly from each reel strip's 3-symbol windows.
 *  - E[ways pay] = sum_symbols sum_L pay[L] * E[prod_{r<L} c_r * 1{c_L = 0}]
 *    where c_r = count of symbol-or-wild in reel r's window (independent reels).
 *  - P(k hats) / P(k saws): convolution of per-reel count distributions.
 * ======================================================================== */
import { SYM, NPAY, REELS } from './engine.js';

export function windowStats(strip, rows = 3) {
  const L = strip.length; const wins = [];
  for (let s = 0; s < L; s++) { const w = []; for (let y = 0; y < rows; y++) w.push(strip[(s + y) % L]); wins.push(w); }
  return wins;
}
export function exactBase(m) {
  const W = m.strips.base.map((s) => windowStats(s));
  // Mystery: condition on which symbol the MYST positions become (all reels share it)
  const opts = m.myst ? m.myst.syms.map((s, i) => [s, m.myst.w[i] / m.myst.w.reduce((a, b) => a + b, 0)]) : [[-1, 1]];
  let rtp = 0; const bySym = new Array(NPAY).fill(0);
  for (const [ms, pm] of opts)
  for (let s = 0; s < NPAY; s++) {
    // per reel: E[c], P(c=0)
    const Ec = [], P0 = [];
    for (let r = 0; r < REELS; r++) { let e = 0, z = 0; for (const w of W[r]) { let c = 0; for (const v0 of w) { const v = v0 === SYM.MYST ? ms : v0; if (v === s || (m.wild[r] && v === SYM.WILD)) c++; } e += c; if (!c) z++; } Ec.push(e / W[r].length); P0.push(z / W[r].length); }
    let e = 0, prefix = 1;
    for (let L = 1; L <= REELS; L++) { prefix *= Ec[L - 1]; if (L >= 3) e += m.pays[s][L] * prefix * (L < REELS ? P0[L] : 1); }
    bySym[s] += e * pm; rtp += e * pm;
  }
  const dist = (sym) => { let d = [1]; for (let r = 0; r < REELS; r++) { const pr = [0, 0, 0, 0]; for (const w of W[r]) { let c = 0; for (const v of w) if (v === sym) c++; pr[c] += 1 / W[r].length; } const nd = new Array(d.length + 3).fill(0); d.forEach((a, i) => pr.forEach((b, j) => { nd[i + j] += a * b; })); d = nd; } return d; };
  const hats = dist(SYM.HAT), saws = dist(SYM.SAW), wheels = dist(SYM.WHEEL);
  const tail = (d, k) => d.slice(k).reduce((a, b) => a + b, 0);
  return { baseRtp: rtp, bySym, pFree: tail(hats, m.fsTrigger), pWheel: tail(saws, m.wheelTrigger), hatDist: hats, sawDist: saws, wheelSymMean: wheels.reduce((a, p, i) => a + p * i, 0) };
}
