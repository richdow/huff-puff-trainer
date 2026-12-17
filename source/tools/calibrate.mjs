/* Calibrate each RTP setting's house-prize tilt alpha.
 * RTP(alpha) = exact base-game ways RTP
 *            + per-spin expectation of feature/wheel value, where the
 *              house prizes enter only through E[house | tier, alpha].
 * Feature structure (how many houses of each tier, ways & instant pays) is
 * sampled once with 40M base spins (8 threads); wheel jackpots use their exact
 * expected value given the wheel state; then alpha is solved by bisection.
 * Writes src/machines/calibration.json.  Usage: node tools/calibrate.mjs [spinsPerThread] */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, readFileSync } from 'node:fs';
import { compile, drawGrid, resolveMystery, playFeature, wheelSlots, SYM, houseTable, val, TIER } from '../src/engine.js';
import { exactBase } from '../src/analysis.js';
import { RNG } from '../src/rng.js';

async function loadCfg(id) { return (await import('../src/machines/' + id + '.js')).default; }

if (!isMainThread) {
  const { id, n, seed } = workerData; const cfg = await loadCfg(id); const m = compile(cfg, cfg.defaultRtp);
  const rng = new RNG(seed); const g = new Int8Array(15); const up = new Array(m.wheel.slots.length).fill(0);
  const acc = { fixed: 0, cnt: [0, 0, 0, 0], fs: 0, wh: 0 };
  const addF = (f, wgt) => { acc.fixed += wgt * (f.waysX + f.instantX); for (const t of f.frames) if (t) acc.cnt[t] += wgt; };
  const pos = (s) => { const a = []; for (let i = 0; i < 15; i++) if (g[i] === s) a.push(i); return a; };
  for (let i = 0; i < n; i++) {
    drawGrid(m.strips.base, 3, rng, g); resolveMystery(m, g, rng);
    const hats = pos(SYM.HAT), saws = pos(SYM.SAW);
    if (m.hasWheelSym) for (const r of m.wheelSymReels) for (let y = 0; y < 3; y++) if (g[r * 3 + y] === SYM.WHEEL) { const can = []; for (let k = 0; k < up.length; k++) if (!up[k] && m.wheel.upgrade[m.wheel.slots[k].label]) can.push(k); if (can.length) up[can[rng.int(can.length)]] = 1; }
    if (saws.length >= m.wheelTrigger) {
      acc.wh++; const slots = wheelSlots(m, up); let jp = 0, fw = 0; const fIdx = [], fW = [];
      slots.forEach((s, k) => { if (m.jackpots[s.label] !== undefined) jp += s.w * m.jackpots[s.label]; else { fw += s.w; fIdx.push(k); fW.push(s.w); } });
      acc.fixed += jp / m.wheelTotal;
      if (fw > 0) { const L = slots[fIdx[rng.pick(fW)]].label; const sup = L.startsWith('SUPER_'); addF(playFeature(m, sup ? L.slice(6) : L, sup, saws, rng, false), fw / m.wheelTotal); }
      up.fill(0);
    }
    if (hats.length >= m.fsTrigger) { acc.fs++; addF(playFeature(m, 'FREE', false, hats, rng, false), 1); }
  }
  parentPort.postMessage(acc);
} else {
  const perThread = +(process.argv[2] || 5e6); const out = {};
  for (const id of ['more', 'lots']) {
    const cfg = await loadCfg(id); const m = compile(cfg, cfg.defaultRtp); const ex = exactBase(m);
    const parts = await Promise.all([...Array(8).keys()].map((k) => new Promise((res, rej) => { const w = new Worker(new URL(import.meta.url), { workerData: { id, n: perThread, seed: 'cal-' + id + '-' + k } }); w.on('message', res); w.on('error', rej); })));
    const N = perThread * 8; const tot = parts.reduce((a, p) => ({ fixed: a.fixed + p.fixed, cnt: a.cnt.map((c, i) => c + p.cnt[i]), fs: a.fs + p.fs, wh: a.wh + p.wh }), { fixed: 0, cnt: [0, 0, 0, 0], fs: 0, wh: 0 });
    const jpx = { ...m.jackpots };
    const houses = { 1: val(cfg.houses.straw), 2: val(cfg.houses.stick), 3: val(cfg.houses.brick) };
    const evT = (t, a) => { const tab = houseTable(houses[t], a, jpx); const W = tab.reduce((s, e) => s + e.w, 0); return tab.reduce((s, e) => s + e.w * e.x, 0) / W; };
    const rtpAt = (a) => ex.baseRtp + (tot.fixed + [1, 2, 3].reduce((s, t) => s + tot.cnt[t] * evT(t, a), 0)) / N;
    out[id] = {}; const info = { base: ex.baseRtp, featFixed: tot.fixed / N, houses: tot.cnt.slice(1).map((c) => c / N), freeEvery: N / tot.fs, wheelEvery: N / tot.wh, rtpAlpha0: rtpAt(0), rtpAlpha3: rtpAt(3) };
    for (const s of cfg.rtpSettings) {
      const target = val(s.rtp); let lo = -1, hi = 6;
      if (rtpAt(hi) > target || rtpAt(lo) < target) { console.log('UNREACHABLE', id, s.key, rtpAt(lo), rtpAt(hi)); continue; }
      for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (rtpAt(mid) > target) lo = mid; else hi = mid; }
      out[id][s.key] = +((lo + hi) / 2).toFixed(6);
    }
    console.log(id, JSON.stringify(info), JSON.stringify(out[id]));
  }
  writeFileSync(new URL('../src/machines/calibration.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
}
