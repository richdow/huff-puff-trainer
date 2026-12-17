// Quick strip tuner: node tools/tune.mjs <machine> '<json overrides>'  (exact base math + 300k-spin hit rate)
import { compile, spin, newMachineState } from '../src/engine.js';
import { RNG } from '../src/rng.js';
import { exactBase } from '../src/analysis.js';
const id = process.argv[2]; const cfg = (await import('../src/machines/' + id + '.js')).default;
const o = JSON.parse(process.argv[3] || '{}');
const mk = (base, r) => { const c = { ...base }; if (o.low) for (const s of ['N','T','J','Q','K','A']) c[s] = Math.round(c[s] * o.low); if (o.mid) for (const s of ['TOOL','TAPE','P3','P2','P1']) c[s] = Math.max(1, Math.round(c[s] * o.mid)); if (o.hat) c.HAT = o.hat; if (o.saw !== undefined) c.SAW = o.saw; if (o.wild !== undefined && c.WILD !== undefined) c.WILD = o.wild; if (o.stack) c.stack = o.stack; if (o.set) Object.assign(c, o.set); return c; };
const strips = { ...cfg.strips, v: { base: cfg.strips.v.base.map(mk), feature: cfg.strips.v.feature.map((c) => ({ ...c, ...(o.fhat ? { HAT: o.fhat } : {}), ...(o.fstack ? { stack: o.fstack } : {}) })) } };
const m = compile({ ...cfg, strips }, o.rtp || cfg.defaultRtp);
const ex = exactBase(m);
const rng = new RNG('tune'); const st = newMachineState(); const N = o.n || 300000; let hits = 0, x = 0, fsx = 0, fs = 0, whx = 0, wh = 0;
for (let i = 0; i < N; i++) { const r = spin(m, st, 'b', rng, false); if (r.hit) hits++; x += r.x; if (r.free) { fs++; fsx += r.free.x; } if (r.wheel) { wh++; whx += r.wheel.x; } }
console.log(JSON.stringify(o), 'len', m.strips.base.map((s) => s.length).join('/'), 'base', ex.baseRtp.toFixed(3), 'free 1/' + (1 / ex.pFree).toFixed(0), 'wheel 1/' + (1 / ex.pWheel).toFixed(0), 'hit', (hits / N).toFixed(3), 'rtp~', (x / N).toFixed(3), 'avgFS', (fsx / fs).toFixed(1), 'avgWh', (whx / wh).toFixed(1));
console.log(JSON.stringify(strips.v.base.map(c=>c)));
