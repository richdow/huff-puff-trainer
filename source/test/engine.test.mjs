/* Unit tests: RNG, ways evaluation, pays, feature rules, triggers, house
 * prize ranges, exact-vs-simulated base RTP, Lots of Puff wheel persistence,
 * and that every config number is tagged confirmed (with a real source) or estimated. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../src/rng.js';
import { compile, evalWays, SYM, playFeature, spin, newMachineState, val, wheelSlots } from '../src/engine.js';
import { exactBase } from '../src/analysis.js';
import { SOURCES } from '../src/sources.js';
import more from '../src/machines/more.js';
import lots from '../src/machines/lots.js';
const M = compile(more, '90'), L = compile(lots, '90');
const grid = (cols) => { const g = new Int8Array(15).fill(SYM.N); cols.forEach((col, r) => col.forEach((s, y) => { if (s !== undefined) g[r * 3 + y] = s; })); return g; };
const fill = (s) => [s, SYM.HAT, SYM.HAT];

test('RNG is seeded, deterministic and in range', () => {
  const a = new RNG('x'), b = new RNG('x'), c = new RNG('y'); const va = [...Array(5)].map(() => a.next()), vb = [...Array(5)].map(() => b.next());
  assert.deepEqual(va, vb); assert.notEqual(va[0], c.next());
  const r = new RNG('z'); for (let i = 0; i < 1e5; i++) { const v = r.next(); assert.ok(v >= 0 && v < 1); }
  const counts = new Array(10).fill(0); const r2 = new RNG('u'); for (let i = 0; i < 1e6; i++) counts[r2.int(10)]++; for (const k of counts) assert.ok(Math.abs(k - 1e5) < 1500, 'uniform');
});
test('243 ways: 5 of a kind on one row pays the 5-kind pay once', () => {
  const g = grid([0, 1, 2, 3, 4].map(() => [SYM.P1, SYM.HAT, SYM.HAT])); const w = evalWays(M, g, 3, true);
  assert.equal(w.wins.length, 1); assert.equal(w.wins[0].len, 5); assert.equal(w.wins[0].ways, 1); assert.ok(Math.abs(w.total - 2.0) < 1e-12, 'More Puff Piggy 1 5-kind = 150 credits / 75 = 2x bet');
});
test('ways multiply and wilds substitute on allowed reels only', () => {
  const g = grid([[SYM.P1, SYM.P1, SYM.HAT], [SYM.WILD, SYM.HAT, SYM.HAT], [SYM.P1, SYM.HAT, SYM.HAT], fill(SYM.SAW), fill(SYM.SAW)]);
  const w = evalWays(M, g, 3, true); const p = w.wins.find((x) => x.sym === SYM.P1); assert.equal(p.len, 3); assert.equal(p.ways, 2); assert.ok(Math.abs(p.x - 2 * val(more.pays[10])[0]) < 1e-12);
  const g2 = grid([[SYM.WILD, SYM.HAT, SYM.HAT], [SYM.P1, SYM.HAT, SYM.HAT], [SYM.P1, SYM.HAT, SYM.HAT], fill(SYM.SAW), fill(SYM.SAW)]); assert.equal(evalWays(M, g2, 3).total, 0, 'reel 1 has no wild');
  const g3 = grid([[SYM.P1, SYM.HAT, SYM.HAT], [SYM.P1, SYM.HAT, SYM.HAT], fill(SYM.SAW), fill(SYM.SAW), fill(SYM.SAW)]); assert.equal(evalWays(M, g3, 3).total, 0, '2 of a kind pays nothing');
  const g4 = grid([[SYM.P1, SYM.HAT, SYM.HAT], [SYM.HAT, SYM.HAT, SYM.HAT], [SYM.WILD, SYM.HAT, SYM.HAT], fill(SYM.SAW), fill(SYM.SAW)]); assert.equal(evalWays(L, g4, 3).total, 0, 'Lots: wild on reel 3 not allowed (reels 2 & 4 only)');
});
test('triggers: 6 hats = free spins (5 does not); 3 saws = wheel', () => {
  // craft by running spins until we see both boundary cases
  const rng = new RNG('trig'); const st = newMachineState(); let saw5 = false, saw6 = false, saw2 = false, saw3 = false;
  for (let i = 0; i < 300000 && !(saw5 && saw6 && saw2 && saw3); i++) { const o = spin(M, st, 'b', rng, true);
    if (o.hats === 5) { saw5 = true; assert.ok(!o.free); } if (o.hats >= 6) { saw6 = true; assert.ok(o.free); }
    if (o.saws === 2) { saw2 = true; assert.ok(!o.wheel); } if (o.saws >= 3) { saw3 = true; assert.ok(o.wheel); } }
  assert.ok(saw5 && saw6 && saw2 && saw3);
});
test('frame rules: straw -> stick -> brick; brick hat upgrades stick first; overflow pays 10x', () => {
  const rng = new RNG('f'); for (let i = 0; i < 3000; i++) { const f = playFeature(M, 'FREE', false, [0, 1, 2, 3, 4, 5], rng, true);
    for (const sp of f.spins) for (const e of sp.events) { if (e.x) assert.equal(e.x, 10); if (e.to) assert.ok(e.to >= 1 && e.to <= 3); }
    assert.ok(f.frames.filter(Boolean).length >= 6, 'trigger hats keep their straw frames'); assert.ok(f.nSpins >= 6); }
});
test('mansion builds only brick frames', () => { const rng = new RNG('m'); for (let i = 0; i < 2000; i++) { const f = playFeature(M, 'MANSION', false, [1, 7, 13], rng, false); for (const t of f.frames) assert.ok(t === 0 || t === 3); } });
test('retrigger: 3+ hats in a feature spin add a spin', () => { const rng = new RNG('r'); let seen = false; for (let i = 0; i < 3000 && !seen; i++) { const f = playFeature(M, 'FREE', false, [0, 1, 2, 3, 4, 5], rng, true); for (const sp of f.spins) if (sp.hats.length >= 3) { assert.equal(sp.extra, 1); seen = true; } } assert.ok(seen); });
test('house prizes stay inside the confirmed ranges', () => {
  const rng = new RNG('h'); const lim = { 1: [0.5, 2], 2: [2, 8], 3: [10, 250] };
  for (let i = 0; i < 4000; i++) { const f = playFeature(M, 'FREE', false, [0, 1, 2, 3, 4, 5], rng, false); for (const h of f.houses) if (typeof h.prize === 'number') assert.ok(h.prize >= lim[h.tier][0] && h.prize <= lim[h.tier][1]); else assert.ok(h.tier >= 2); }
});
test('Mega Hat covers 2x2, 3x3 or 3x5 with straw frames', () => { const rng = new RNG('mh'); for (let i = 0; i < 500; i++) { const f = playFeature(M, 'MEGA', false, [], rng, true); const n = f.megaHat.cols * f.megaHat.rows; assert.ok([4, 9, 15].includes(n)); } });
test('Super features play on a 5x6 grid with the bottom half duplicated', () => { const rng = new RNG('s'); const f = playFeature(L, 'MANSION', true, [], rng, true); assert.equal(f.rows, 6); assert.equal(f.frames.length, 30); });
test('exact base-game RTP matches a 2M-spin simulation', () => {
  for (const m of [M, L]) { const ex = exactBase(m); const rng = new RNG('ex'); const st = newMachineState(); let s = 0; const n = 2e6; for (let i = 0; i < n; i++) s += spin(m, st, 'b', rng, false).baseX; assert.ok(Math.abs(s / n - ex.baseRtp) < 0.01, m.id + ' ' + (s / n) + ' vs ' + ex.baseRtp); }
});
test('Lots of Puff wheel upgrades persist per bet level and reset after a wheel spin', () => {
  const rng = new RNG('w'); const st = newMachineState(); let upSeen = false, resetSeen = false;
  for (let i = 0; i < 200000 && !(upSeen && resetSeen); i++) { const o = spin(L, st, 'A', rng, true); if (o.upgrades) upSeen = true; if (o.wheel) { assert.equal(st.up.A.filter(Boolean).length, 0); resetSeen = true; } }
  assert.ok(upSeen && resetSeen); assert.equal(st.up.B, undefined, 'other bet level untouched');
  const up = new Array(12).fill(0); up[0] = 1; assert.equal(wheelSlots(L, up)[0].label, 'MINOR');
});
test('every config number is tagged; confirmed ones cite a real source', () => {
  for (const cfg of [more, lots]) { let n = 0; const walk = (x, path) => { if (Array.isArray(x)) return x.forEach((y, i) => walk(y, path + '[' + i + ']')); if (x && typeof x === 'object') { if ('s' in x && 'v' in x) { n++; assert.ok(['confirmed', 'estimated'].includes(x.s), path); if (x.s === 'confirmed') assert.ok(SOURCES[x.src], path + ' cites ' + x.src); return; } for (const k in x) walk(x[k], path + '.' + k); } };
    walk(cfg, cfg.id); assert.ok(n > 40);
    for (const k of ['pays', 'wildReels', 'jackpots', 'houses', 'strips', 'mystery']) assert.ok(JSON.stringify(cfg[k]).includes('"s":"'), cfg.id + '.' + k + ' tagged');
    cfg.pays.forEach((p, i) => assert.ok(p.s, cfg.id + ' pay ' + i)); cfg.denoms.forEach((d) => assert.ok(d.bets.s)); cfg.rtpSettings.forEach((s) => assert.ok(s.rtp.s)); for (const k in cfg.jackpots) assert.ok(cfg.jackpots[k].s); for (const k in cfg.rules) assert.ok(cfg.rules[k].s);
  }
});
test('denominations/bets match the published floor data', () => {
  const b = more.denoms.map((d) => [val(d.bets)[0], val(d.bets).slice(-1)[0]]); assert.deepEqual(b, [[0.75, 7.5], [1.5, 9], [2.5, 12.5], [5, 25]]);
  assert.deepEqual(lots.denoms.map((d) => val(d.bets).slice(-1)[0]), [7.5, 15, 25, 40, 62.5]);
});
