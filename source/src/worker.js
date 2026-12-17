/* ==========================================================================
 * WEB WORKER: Monte Carlo runs, the bankroll planner's session simulations
 * and persistent-state EV estimates run here so the UI stays smooth.
 * Messages: {type:'mc', id, key, n, seed} -> progress..., result
 *           {type:'plan', id, key, cands:[{d,bet}], bankroll, spins, sessions, stopWin, stopLoss}
 *           {type:'feat', id, key, n} -> mean value of each wheel outcome (x bet)
 * ======================================================================== */
import { compile, mcRun, mergeStats, emptyStats, summarize, sessionSim } from './sim.js';
import { playFeature, spinWheel, wheelSlots } from './engine.js';
import { RNG } from './rng.js';
import more from './machines/more.js';
import lots from './machines/lots.js';
const CFG = { more, lots };

self.onmessage = (e) => {
  const q = e.data; const m = compile(CFG[q.id], q.key);
  try {
    if (q.type === 'mc') {
      const chunk = 250000; let s = emptyStats(); const t0 = Date.now();
      for (let done = 0, k = 0; done < q.n; k++) { const n = Math.min(chunk, q.n - done); s = mergeStats(s, mcRun(m, n, q.seed + '-' + k)); done += n; self.postMessage({ type: 'progress', job: q.job, done, n: q.n, partial: summarize(s), ms: Date.now() - t0 }); }
      self.postMessage({ type: 'result', job: q.job, result: summarize(s), ms: Date.now() - t0 });
    } else if (q.type === 'plan') {
      const out = [];
      q.cands.forEach((c, i) => { out.push({ ...c, ...sessionSim(m, { bankroll: q.bankroll, bet: c.bet, spins: q.spins, sessions: q.sessions, seed: 'plan-' + i, stopWin: q.stopWin, stopLoss: q.stopLoss }) }); self.postMessage({ type: 'progress', job: q.job, done: i + 1, n: q.cands.length }); });
      self.postMessage({ type: 'result', job: q.job, result: out });
    } else if (q.type === 'feat') {
      // mean value (x bet) of each feature type, fresh vs supersized, used for wheel EV
      const rng = new RNG('feat'); const res = {};
      for (const [t, sup] of [['BUZZ', false], ['MEGA', false], ['MANSION', false], ['MEGA', true], ['MANSION', true], ['FREE', false]]) {
        let sum = 0; for (let i = 0; i < q.n; i++) { const trig = t === 'FREE' ? [0, 3, 6, 9, 12, 1] : [1, 7, 13]; sum += playFeature(m, t, sup, trig, rng, false).x; }
        res[(sup ? 'SUPER_' : '') + t] = sum / q.n;
      }
      self.postMessage({ type: 'result', job: q.job, result: res });
    }
  } catch (err) { self.postMessage({ type: 'error', job: q.job, error: String(err && err.message || err) }); }
};
