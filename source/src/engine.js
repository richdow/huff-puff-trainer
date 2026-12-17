/* ==========================================================================
 * SHARED SLOT ENGINE (pure functions, no DOM) - used by the UI, the Monte
 * Carlo Web Worker, the calibration tool and the unit tests.
 *
 * Mechanics (both machines, from the official help screen - see config):
 *  - 5 reels x 3 rows, 243 REEL WAYS: a win needs the symbol (or WILD) on
 *    reels 1..L consecutively from the left, L >= 3; the pay is
 *    pay[L] x (number of combinations) x total bet. Only the longest
 *    (highest) win per symbol is paid. WILD substitutes for pay symbols only.
 *  - Mystery stacks: strip positions marked MYST are all replaced, each
 *    spin, by ONE of Piggy1/2/3, Toolbox or Tape (help screen: 'positions
 *    randomly replaced'). This is what makes the big multi-way base hits.
 *  - 6+ HARD HATs (scatter) in the base game -> FREE SPINS (6 spins); each
 *    triggering hat leaves a STRAW frame.
 *  - 3+ BUZZ SAWs (scatter) -> WHEEL: a jackpot (Mini/Minor/Major/Grand
 *    [/Super]) or the BUZZ SAW, MEGA HAT or MANSION feature (6 spins).
 *    If both trigger on one spin, the wheel plays first.
 *  - In every feature, a hat on an empty spot adds a frame / upgrades it
 *    (straw -> stick -> brick). A hat on brick upgrades a frame elsewhere
 *    (stick first, then straw, then a new straw), else pays 10x bet.
 *    Mansion: only brick frames. 3+ hats in one feature spin = +1 spin.
 *    At the end every frame becomes a house that reveals a prize.
 *  - Huff N' Lots of Puff adds WHEEL symbols on reels 2 & 4 that upgrade a
 *    wedge on the wheel; upgrades are kept until the next wheel spin, per
 *    bet level (persistence rule is an ESTIMATE - see config).
 *    Super features play on a 5x6 grid.
 *
 * Money: the engine works in multiples of the TOTAL BET (x). The UI converts
 * x to dollars with the chosen denomination and bet.
 * ======================================================================== */
export const SYM = { N: 0, T: 1, J: 2, Q: 3, K: 4, A: 5, TOOL: 6, TAPE: 7, P3: 8, P2: 9, P1: 10, WILD: 11, HAT: 12, SAW: 13, WHEEL: 14, MYST: 15 };
export const SYM_NAMES = ['9', '10', 'J', 'Q', 'K', 'A', 'Toolbox', 'Tape', 'Piggy 3', 'Piggy 2', 'Piggy 1', 'Wolf WILD', 'Hard Hat', 'Buzz Saw', 'Wheel', 'Mystery'];
export const NPAY = 11;
export const TIER = ['none', 'straw', 'stick', 'brick'];
export const REELS = 5;

/** Unwrap a tagged config value {v, s, src} (or a plain value). */
export const val = (x) => (x && typeof x === 'object' && 'v' in x && 's' in x ? x.v : x);
const deep = (x) => { if (Array.isArray(x)) return x.map(deep); if (x && typeof x === 'object') { if ('v' in x && 's' in x) return deep(x.v); const o = {}; for (const k in x) o[k] = deep(x[k]); return o; } return x; };

/** Build a reel strip from symbol counts, spread with a fixed seeded shuffle
 * that keeps scatters apart (a real strip is fixed; this just lays it out). */
export function buildStrip(counts, seed, stack = 1) {
  // Symbols are laid in runs ("stacks") of up to `stack` like real video strips;
  // scatters (saw, wheel) and wild stay single.
  let h = seed >>> 0; const rnd = () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; };
  const runs = [];
  for (const [s, n] of Object.entries(counts)) { if (s === 'stack') continue; const k = SYM[s] >= SYM.WILD && SYM[s] !== SYM.HAT && SYM[s] !== SYM.MYST ? 1 : typeof stack === 'object' ? (stack[s] || 1) : stack; let left = n; while (left > 0) { const len = Math.min(left, k); runs.push(new Array(len).fill(SYM[s])); left -= len; } }
  for (let i = runs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [runs[i], runs[j]] = [runs[j], runs[i]]; }
  const arr = runs.flat();
  // spread SAWs/WHEELs so a 3-row window never shows two of them on one reel
  for (const sp of [SYM.SAW, SYM.WHEEL]) for (let pass = 0; pass < 50; pass++) {
    let moved = false;
    for (let i = 0; i < arr.length; i++) if (arr[i] === sp) for (let d = 1; d <= 2; d++) { const j = (i + d) % arr.length; if (arr[j] === sp) { let k = Math.floor(rnd() * arr.length); for (let t = 0; t < arr.length; t++, k = (k + 1) % arr.length) { if (arr[k] !== sp && arr[(k + 1) % arr.length] !== sp && arr[(k + 2) % arr.length] !== sp && arr[(k - 1 + arr.length) % arr.length] !== sp && arr[(k - 2 + arr.length) % arr.length] !== sp) break; } [arr[j], arr[k]] = [arr[k], arr[j]]; moved = true; } }
    if (!moved) break;
  }
  return Int8Array.from(arr);
}

/** House prize weights for a calibration tilt alpha: w = base * value^-alpha.
 * Larger alpha shifts houses toward their low end (lower RTP). Jackpot
 * entries keep their base weight. */
export function houseTable(entries, alpha, jp) {
  // tilt the credit prizes, then rescale so their total weight (and so the
  // jackpot share of houses) is unchanged
  let s0 = 0, s1 = 0; for (const [p, w] of entries) if (typeof p !== 'string') { s0 += w; s1 += w * Math.pow(p, -alpha); }
  return entries.map(([prize, w]) => {
    const isJ = typeof prize === 'string';
    return { prize, x: isJ ? jp[prize] : prize, w: isJ ? w : (w * Math.pow(prize, -alpha) * s0) / s1 };
  });
}

/** Compile a machine config + RTP setting into the fast runtime form. */
export function compile(cfg, rtpKey) {
  const c = deep(cfg);
  const setting = c.rtpSettings.find((s) => s.key === rtpKey) || c.rtpSettings.find((s) => s.key === c.defaultRtp);
  const jp = c.jackpots; const jpx = { ...jp, MINI2: jp.MINI * 2 };
  const m = {
    id: c.id, name: c.name, rtpKey: setting.key, targetRtp: setting.rtp, alpha: setting.alpha,
    pays: c.pays.map((p) => Float64Array.from([0, 0, 0, p[0], p[1], p[2]])),
    wild: [0, 1, 2, 3, 4].map((r) => c.wildReels.includes(r + 1)),
    strips: { base: c.strips.base.map((cnt, i) => buildStrip(cnt, 1000 + i, cnt.stack || 1)), feature: c.strips.feature.map((cnt, i) => buildStrip(cnt, 2000 + i, cnt.stack || 1)) },
    fsTrigger: c.rules.freeSpinsTrigger, fsSpins: c.rules.freeSpins, wheelTrigger: c.rules.wheelTrigger,
    retrigHats: c.rules.retriggerHats, brickOverflowX: c.rules.brickOverflowX,
    jackpots: jpx, wheel: c.wheel, mega: c.megaHat, mansion: c.mansion, hasWheelSym: !!c.wheelSymbol,
    myst: c.mystery ? { syms: c.mystery.map((e) => SYM[e[0]]), w: c.mystery.map((e) => e[1]) } : null,
    wheelSymReels: c.wheelSymbol ? c.wheelSymbol.reels.map((r) => r - 1) : [],
    houses: {},
  };
  for (const t of [1, 2, 3]) {
    const tab = houseTable(c.houses[TIER[t]], setting.alpha, jpx);
    m.houses[t] = { tab, w: tab.map((e) => e.w), total: tab.reduce((a, e) => a + e.w, 0), ev: tab.reduce((a, e) => a + e.w * e.x, 0) / tab.reduce((a, e) => a + e.w, 0) };
  }
  m.wheelW = c.wheel.slots.map((s) => s.w); m.wheelTotal = m.wheelW.reduce((a, b) => a + b, 0);
  return m;
}

/** Draw a rows x 5 window from strips. Returns {grid, stops}. grid index = reel*rows + row. */
export function drawGrid(strips, rows, rng, out) {
  const g = out || new Int8Array(REELS * rows); const stops = [];
  for (let r = 0; r < REELS; r++) { const s = strips[r]; const st = rng.int(s.length); stops.push(st); for (let y = 0; y < rows; y++) g[r * rows + y] = s[(st + y) % s.length]; }
  return { grid: g, stops };
}
/** Replace every MYST position with one symbol chosen for this spin. Returns the symbol (or -1). */
export function resolveMystery(m, g, rng) {
  let any = false; for (let i = 0; i < g.length; i++) if (g[i] === SYM.MYST) { any = true; break; }
  if (!any || !m.myst) return -1;
  const s = m.myst.syms[rng.pick(m.myst.w)]; for (let i = 0; i < g.length; i++) if (g[i] === SYM.MYST) g[i] = s; return s;
}

/** 243-ways evaluation. Returns total x and (if rec) the list of wins. */
export function evalWays(m, g, rows, rec) {
  let total = 0; const wins = rec ? [] : null;
  for (let s = 0; s < NPAY; s++) {
    let prod = 1, L = 0;
    for (let r = 0; r < REELS; r++) {
      let cnt = 0; const wild = m.wild[r];
      for (let y = 0; y < rows; y++) { const v = g[r * rows + y]; if (v === s || (wild && v === SYM.WILD)) cnt++; }
      if (!cnt) break; prod *= cnt; L++;
    }
    if (L >= 3) { const p = m.pays[s][L] * prod; total += p; if (rec) wins.push({ sym: s, len: L, ways: prod, x: p }); }
  }
  return { total, wins };
}

const positionsOf = (g, sym) => { const a = []; for (let i = 0; i < g.length; i++) if (g[i] === sym) a.push(i); return a; };

/** Prize for a house of tier t. */
export function housePrize(m, t, rng) { const h = m.houses[t]; const e = h.tab[rng.pick(h.w, h.total)]; return e; }

/** Apply one hard-hat landing at position p (Mansion rules if mansion). Returns x awarded (10x overflow) */
function hatLand(m, frames, p, mansion, rng, ev) {
  if (mansion) {
    if (frames[p] === 0) { frames[p] = 3; ev && ev.push({ p, to: 3 }); return 0; }
    const empty = []; for (let i = 0; i < frames.length; i++) if (frames[i] === 0) empty.push(i);
    if (empty.length) { const q = empty[rng.int(empty.length)]; frames[q] = 3; ev && ev.push({ p: q, to: 3, via: p }); return 0; }
    ev && ev.push({ p, x: m.brickOverflowX }); return m.brickOverflowX;
  }
  if (frames[p] < 3) { frames[p]++; ev && ev.push({ p, to: frames[p] }); return 0; }
  for (const from of [2, 1, 0]) {
    const c = []; for (let i = 0; i < frames.length; i++) if (frames[i] === from) c.push(i);
    if (c.length) { const q = c[rng.int(c.length)]; frames[q] = from + 1; ev && ev.push({ p: q, to: from + 1, via: p }); return 0; }
  }
  ev && ev.push({ p, x: m.brickOverflowX }); return m.brickOverflowX;
}

/**
 * Play a feature. type: 'FREE' | 'BUZZ' | 'MEGA' | 'MANSION'; superSize: 5x6 grid.
 * trig: base-grid positions (3-row indices) of the triggering hats or saws.
 * Returns {x, waysX, instantX, houses:[{p,tier,prize,x}], spins:[...] (if rec), rows, frames}
 */
export function playFeature(m, type, superSize, trig, rng, rec) {
  const rows = superSize ? 6 : 3; const N = REELS * rows; const frames = new Int8Array(N);
  const mansion = type === 'MANSION';
  const map3 = (p) => { const r = Math.floor(p / 3), y = p % 3; return r * rows + (superSize ? y + 3 : y); }; // base pos -> bottom half
  let instantX = 0, waysX = 0; const setup = rec ? [] : null; let megaHat = null;
  if (type === 'FREE') for (const p of trig) { frames[map3(p)] = 1; setup && setup.push({ p: map3(p), to: 1 }); }
  else if (type === 'MANSION') {
    let ps = trig;
    if (m.mansion.start === 'random') { ps = []; const all = [...Array(15).keys()]; for (let i = 0; i < m.mansion.count; i++) ps.push(all.splice(rng.int(all.length), 1)[0]); }
    for (const p of ps) { frames[map3(p)] = 3; setup && setup.push({ p: map3(p), to: 3 }); }
  } else if (type === 'BUZZ') {
    // each saw travels right until off screen, rightmost first; every square it touches = a hat landing
    const saws = [...trig].sort((a, b) => b - a);
    for (const p of saws) { const r0 = Math.floor(p / 3), y = p % 3; for (let r = r0; r < REELS; r++) instantX += hatLand(m, frames, map3(r * 3 + y), false, rng, setup); }
  } else if (type === 'MEGA') {
    const sz = m.mega.sizes[rng.pick(m.mega.sizes.map((s) => s.w))]; // one Mega Hat spin on the 3-row area
    const c0 = rng.int(REELS - sz.cols + 1), r0 = rng.int(3 - sz.rows + 1);
    megaHat = { cols: sz.cols, rows: sz.rows, c0, r0 };
    for (let r = c0; r < c0 + sz.cols; r++) for (let y = r0; y < r0 + sz.rows; y++) { const q = map3(r * 3 + y); frames[q] = 1; setup && setup.push({ p: q, to: 1 }); }
  }
  if (superSize) for (let r = 0; r < REELS; r++) for (let y = 0; y < 3; y++) frames[r * rows + y] = frames[r * rows + y + 3]; // Super: bottom half duplicated on top
  let left = m.fsSpins; const spins = rec ? [] : null; const g = new Int8Array(N); let n = 0;
  while (left > 0 && n < 200) {
    left--; n++;
    drawGrid(m.strips.feature, rows, rng, g); const mys = resolveMystery(m, g, rng);
    const w = evalWays(m, g, rows, rec); waysX += w.total;
    const hats = positionsOf(g, SYM.HAT); const ev = rec ? [] : null;
    for (const p of hats) instantX += hatLand(m, frames, p, mansion, rng, ev);
    let extra = 0; if (hats.length >= m.retrigHats) { left++; extra = 1; }
    if (rec) spins.push({ mystery: mys, grid: Array.from(g), wins: w.wins, waysX: w.total, hats, events: ev, extra, frames: Array.from(frames) });
  }
  const houses = []; let houseX = 0;
  for (let p = 0; p < N; p++) if (frames[p]) { const e = housePrize(m, frames[p], rng); houseX += e.x; houses.push({ p, tier: frames[p], prize: e.prize, x: e.x }); }
  return { type, superSize, rows, x: waysX + instantX + houseX, waysX, instantX, houseX, houses, spins, setup, megaHat, frames: Array.from(frames), nSpins: n };
}

/** Wheel slots for this machine with persistent upgrades applied. */
export function wheelSlots(m, up) { return m.wheel.slots.map((s, i) => (up && up[i] ? { ...s, label: m.wheel.upgrade[s.label] || s.label, up: true } : { ...s })); }

/** Resolve a wheel spin. */
export function spinWheel(m, up, rng, trigSaws, rec) {
  const i = rng.pick(m.wheelW, m.wheelTotal); const slot = wheelSlots(m, up)[i];
  const L = slot.label; const res = { slot: i, label: L, x: 0 };
  if (m.jackpots[L] !== undefined) { res.x = m.jackpots[L]; res.jackpot = L; }
  else { const sup = L.startsWith('SUPER_'); const type = sup ? L.slice(6) : L; res.feature = playFeature(m, type, sup, trigSaws, rng, rec); res.x = res.feature.x; }
  return res;
}

/** New persistent machine state (per bet level for wheel upgrades). */
export const newMachineState = () => ({ up: {} });

/**
 * One base-game spin. st = persistent machine state (mutated: wheel upgrades),
 * betKey = which bet level's upgrade set applies. rec = build a full record for the UI.
 */
export function spin(m, st, betKey, rng, rec, g) {
  const { grid, stops } = drawGrid(m.strips.base, 3, rng, g);
  const raw = rec ? Array.from(grid) : null; const mys = resolveMystery(m, grid, rng);
  const w = evalWays(m, grid, 3, rec);
  let x = w.total; const out = rec ? { raw, mystery: mys, grid: Array.from(grid), stops, wins: w.wins, baseX: w.total } : { baseX: w.total };
  const hats = positionsOf(grid, SYM.HAT), saws = positionsOf(grid, SYM.SAW);
  let up = null;
  if (m.hasWheelSym) {
    up = st.up[betKey] || (st.up[betKey] = new Array(m.wheel.slots.length).fill(0));
    const ws = []; for (const r of m.wheelSymReels) for (let y = 0; y < 3; y++) if (grid[r * 3 + y] === SYM.WHEEL) ws.push(r * 3 + y);
    for (const p of ws) { const can = []; for (let i = 0; i < up.length; i++) if (!up[i] && m.wheel.upgrade[m.wheel.slots[i].label]) can.push(i); if (can.length) { const i = can[rng.int(can.length)]; up[i] = 1; if (rec) (out.upgrades || (out.upgrades = [])).push({ p, slot: i }); } }
  }
  out.hats = hats.length; out.saws = saws.length;
  if (saws.length >= m.wheelTrigger) {
    out.wheel = spinWheel(m, up, rng, saws, rec); x += out.wheel.x;
    if (rec && up) out.wheel.upAtSpin = up.slice();
    if (up) up.fill(0); // upgrades are used up by the wheel spin (estimated rule)
  }
  if (hats.length >= m.fsTrigger) { out.free = playFeature(m, 'FREE', false, hats, rng, rec); x += out.free.x; }
  out.x = x; out.hit = x > 0 || !!out.wheel || !!out.free;
  return out;
}
