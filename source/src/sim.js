/* ==========================================================================
 * MATH / SIMULATION MODULE
 *  - mcRun: Monte Carlo of N base spins -> RTP, hit frequency, bonus
 *    frequencies, standard deviation (volatility), jackpot counts.
 *    Results are mergeable so chunks can run in parallel.
 *  - sessionSim: many simulated sessions of a fixed length/bet/bankroll ->
 *    probability of lasting, of hitting a bonus, distribution of outcomes.
 * All amounts in multiples of total bet unless noted.
 * ======================================================================== */
import { compile, spin, newMachineState } from './engine.js';
import { RNG } from './rng.js';

export const SPH = 700; // spins per hour used for "per hour" figures (realistic 600-800)

export function emptyStats() { return { n: 0, sum: 0, sum2: 0, hits: 0, free: 0, wheel: 0, bonus: 0, baseSum: 0, featSum: 0, max: 0, jp: {}, wheelOut: {}, big: 0 }; }
export function mergeStats(a, b) {
  const o = { ...a, n: a.n + b.n, sum: a.sum + b.sum, sum2: a.sum2 + b.sum2, hits: a.hits + b.hits, free: a.free + b.free, wheel: a.wheel + b.wheel, bonus: a.bonus + b.bonus, baseSum: a.baseSum + b.baseSum, featSum: a.featSum + b.featSum, max: Math.max(a.max, b.max), big: a.big + b.big, jp: { ...a.jp }, wheelOut: { ...a.wheelOut } };
  for (const k in b.jp) o.jp[k] = (o.jp[k] || 0) + b.jp[k]; for (const k in b.wheelOut) o.wheelOut[k] = (o.wheelOut[k] || 0) + b.wheelOut[k];
  return o;
}
const countJp = (s, f) => { if (!f) return; for (const h of f.houses) if (typeof h.prize === 'string') s.jp[h.prize] = (s.jp[h.prize] || 0) + 1; };

/** Run n spins of machine m (compiled). Persistent wheel state carries across spins like a real cabinet. */
export function mcRun(m, n, seed, onProgress) {
  const rng = new RNG(seed); const st = newMachineState(); const s = emptyStats(); const g = new Int8Array(15);
  for (let i = 0; i < n; i++) {
    const o = spin(m, st, 'b', rng, false, g); const x = o.x;
    s.sum += x; s.sum2 += x * x; s.baseSum += o.baseX; if (o.hit) s.hits++; if (x > s.max) s.max = x; if (x >= 100) s.big++;
    if (o.free || o.wheel) { s.bonus++; s.featSum += x - o.baseX; }
    if (o.free) { s.free++; countJp(s, o.free); }
    if (o.wheel) { s.wheel++; const L = o.wheel.label; s.wheelOut[L] = (s.wheelOut[L] || 0) + 1; if (o.wheel.jackpot) s.jp[o.wheel.jackpot] = (s.jp[o.wheel.jackpot] || 0) + 1; countJp(s, o.wheel.feature); }
    if (onProgress && (i & 0x3ffff) === 0x3ffff) onProgress(i + 1);
  }
  s.n = n; return s;
}

/** Summarize merged stats. */
export function summarize(s) {
  const rtp = s.sum / s.n; const sd = Math.sqrt(Math.max(0, s.sum2 / s.n - rtp * rtp));
  return { n: s.n, rtp, ci95: (1.96 * sd) / Math.sqrt(s.n), sd, hit: s.hits / s.n, freeEvery: s.n / s.free, wheelEvery: s.n / s.wheel, bonusEvery: s.n / s.bonus, baseRtp: s.baseSum / s.n, featRtp: s.featSum / s.n, max: s.max, bigEvery: s.n / Math.max(1, s.big), jp: s.jp, wheelOut: s.wheelOut, volatility: volClass(sd) };
}
/** Volatility label from the per-spin standard deviation (x bet). Bands are our convention (estimated). */
export function volClass(sd) { return sd < 5 ? 'Low' : sd < 10 ? 'Medium' : sd < 20 ? 'High' : 'Very high'; }

/**
 * Simulate sessions. bankroll and bet in dollars. spins = planned spins.
 * stopWin/stopLoss in dollars (optional): the session ends early when net hits them.
 * Returns survival probability (completed planned spins without busting), P(at least one bonus),
 * percentiles of final net, mean net and expected net (= -edge * coin-in planned).
 */
export function sessionSim(m, { bankroll, bet, spins, sessions = 2000, seed = 'plan', stopWin = 0, stopLoss = 0 }) {
  const rng = new RNG(seed); const g = new Int8Array(15); const nets = new Float64Array(sessions); let survived = 0, bonused = 0, spinsPlayed = 0, hitWin = 0, hitLoss = 0;
  for (let k = 0; k < sessions; k++) {
    const st = newMachineState(); let bal = bankroll, i = 0, bonus = false;
    for (; i < spins; i++) {
      if (bal < bet - 1e-9) break;
      bal -= bet; const o = spin(m, st, 'b', rng, false, g); bal += o.x * bet; if (o.free || o.wheel) bonus = true;
      const net = bal - bankroll; if (stopWin && net >= stopWin) { hitWin++; i++; break; } if (stopLoss && -net >= stopLoss) { hitLoss++; i++; break; }
    }
    if (i >= spins || (stopWin && bal - bankroll >= stopWin)) survived++; if (bonus) bonused++; spinsPlayed += i; nets[k] = bal - bankroll;
  }
  const sorted = Array.from(nets).sort((a, b) => a - b); const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  return { survive: survived / sessions, bonus: bonused / sessions, p10: q(0.1), p25: q(0.25), median: q(0.5), p75: q(0.75), p90: q(0.9), mean: sorted.reduce((a, b) => a + b, 0) / sessions, avgSpins: spinsPlayed / sessions, bust: sorted.filter((v) => v <= -bankroll + bet).length / sessions, hitWin: hitWin / sessions, hitLoss: hitLoss / sessions, hist: histogram(sorted, bankroll) };
}
function histogram(sorted, bankroll) {
  const lo = Math.max(sorted[0], -bankroll), hi = Math.max(sorted[Math.floor(sorted.length * 0.98)], lo + 1); const B = 20; const w = (hi - lo) / B; const h = new Array(B).fill(0);
  for (const v of sorted) { const b = Math.min(B - 1, Math.max(0, Math.floor((v - lo) / w))); h[b]++; }
  return { lo, hi, w, counts: h };
}
export { compile };
