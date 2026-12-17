/* 10-million-spin Monte Carlo verification per machine and RTP setting
 * (8 worker threads x 1.25M spins each), plus session-survival odds.
 * Writes src/report.json (embedded in the app) and shots/sim-report.md.
 * Fails (exit 1) if any simulated RTP misses its target by more than its
 * 95% confidence interval + 0.25 points (jackpot-tail noise allowance). */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, mkdirSync } from 'node:fs';
import { compile, mcRun, mergeStats, emptyStats, summarize, sessionSim } from '../src/sim.js';
import { val } from '../src/engine.js';
const load = async (id) => (await import('../src/machines/' + id + '.js')).default;
if (!isMainThread) {
  const { id, key, n, seed, kind, sess } = workerData; const cfg = await load(id); const m = compile(cfg, key);
  if (kind === 'mc') parentPort.postMessage(mcRun(m, n, seed)); else parentPort.postMessage(sessionSim(m, sess));
} else {
  const N = +(process.env.MC_N || 1e7); const T = 8; const run = (wd) => new Promise((res, rej) => { const w = new Worker(new URL(import.meta.url), { workerData: wd }); w.on('message', res); w.on('error', rej); });
  const report = { generated: new Date().toISOString(), spinsPerSetting: N, machines: {} }; let fail = 0; const md = ['# Simulation report (' + N.toLocaleString() + ' spins per machine/setting)\n'];
  for (const id of ['more', 'lots']) {
    const cfg = await load(id); report.machines[id] = {}; md.push('\n## ' + cfg.name + '\n\n| Setting | Target RTP | Simulated RTP (95% CI) | Hit freq | Free spins | Wheel | Any bonus | SD/spin | Volatility | Max win | Jackpots (Mini/Minor/Major/Grand/Super) |\n|---|---|---|---|---|---|---|---|---|---|---|');
    for (const s of cfg.rtpSettings) {
      const t0 = Date.now(); const parts = await Promise.all([...Array(T).keys()].map((k) => run({ id, key: s.key, n: Math.ceil(N / T), seed: 'mc-' + id + '-' + s.key + '-' + k, kind: 'mc' })));
      const st = summarize(parts.reduce(mergeStats, emptyStats())); const target = val(s.rtp);
      const min = cfg.denoms[0]; const bet = val(min.bets)[0];
      const sess = await Promise.all([0, 1, 2, 3].map((k) => run({ id, key: s.key, kind: 'sess', sess: { bankroll: 100, bet, spins: 700, sessions: 2500, seed: 'sess-' + id + s.key + k } })));
      const surv = sess.reduce((a, r) => a + r.survive, 0) / 4, bon = sess.reduce((a, r) => a + r.bonus, 0) / 4, med = sess.reduce((a, r) => a + r.median, 0) / 4;
      st.session = { bankroll: 100, bet, spins: 700, survive: surv, bonus: bon, median: med };
      const ok = Math.abs(st.rtp - target) <= st.ci95 + 0.0025; if (!ok) fail++;
      report.machines[id][s.key] = st;
      const j = st.jp; const pct = (x) => (100 * x).toFixed(2) + '%';
      md.push('| ' + s.label + ' | ' + pct(target) + ' | ' + pct(st.rtp) + ' +/- ' + (100 * st.ci95).toFixed(2) + (ok ? '' : ' **MISS**') + ' | ' + pct(st.hit) + ' | 1 in ' + st.freeEvery.toFixed(0) + ' | 1 in ' + st.wheelEvery.toFixed(0) + ' | 1 in ' + st.bonusEvery.toFixed(0) + ' | ' + st.sd.toFixed(1) + 'x | ' + st.volatility + ' | ' + st.max.toFixed(0) + 'x | ' + ['MINI', 'MINOR', 'MAJOR', 'GRAND', 'SUPER'].map((k) => (j[k] || 0) + (k === 'MINI' ? '+' + (j.MINI2 || 0) + 'x2' : '')).join(' / ') + ' |');
      console.log(id, s.key, 'rtp', st.rtp.toFixed(4), '+/-', st.ci95.toFixed(4), 'target', target, ok ? 'OK' : 'MISS', 'hit', st.hit.toFixed(4), 'free 1/' + st.freeEvery.toFixed(0), 'wheel 1/' + st.wheelEvery.toFixed(0), 'sd', st.sd.toFixed(2), st.volatility, 'surv$100@$' + bet + 'x700', surv.toFixed(3), 'bonus', bon.toFixed(3), (Date.now() - t0) + 'ms');
    }
    md.push('\nSession column: $100 bankroll at the minimum bet for 700 spins (about 1 hour) - see report.json for values.');
  }
  writeFileSync(new URL('../src/report.json', import.meta.url), JSON.stringify(report));
  mkdirSync(new URL('../shots/', import.meta.url), { recursive: true }); writeFileSync(new URL('../shots/sim-report.md', import.meta.url), md.join('\n') + '\n');
  console.log(fail ? 'FAILED ' + fail : 'ALL SETTINGS WITHIN TOLERANCE'); process.exit(fail ? 1 : 0);
}
