/* ==========================================================================
 * SEEDED, AUDITABLE RNG
 * sfc32 (Small Fast Counter, 128-bit state) seeded from a text seed via
 * cyrb128. Same seed => same spin sequence, so any session can be replayed
 * and audited (the seed and spin number are shown in the spin history).
 * Real cabinets use a certified hardware/software RNG that runs continuously;
 * the outcome is fixed the instant you press SPIN. Nothing about timing,
 * stopping the reels or bet changes can influence it - same here.
 * ======================================================================== */
export function cyrb128(str) {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0, k; i < str.length; i++) {
    k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067); h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213); h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067); h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213); h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}
export class RNG {
  constructor(seed = 'huffpuff') { this.seed = String(seed); const s = cyrb128(this.seed); this.a = s[0]; this.b = s[1]; this.c = s[2]; this.d = s[3]; this.n = 0; for (let i = 0; i < 12; i++) this.u32(); this.n = 0; }
  u32() { let { a, b, c, d } = this; const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; this.a = a; this.b = b; this.c = c; this.d = d; this.n++; return t >>> 0; }
  /** uniform float in [0,1) */
  next() { return this.u32() / 4294967296; }
  /** uniform integer in [0,n) */
  int(n) { return Math.floor(this.next() * n); }
  /** index chosen with probability proportional to weights[i] (total precomputed optional) */
  pick(weights, total) { if (total === undefined) { total = 0; for (let i = 0; i < weights.length; i++) total += weights[i]; } let x = this.next() * total; for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x < 0) return i; } return weights.length - 1; }
  state() { return { seed: this.seed, a: this.a, b: this.b, c: this.c, d: this.d, n: this.n }; }
  static from(st) { const r = new RNG(st.seed); r.a = st.a; r.b = st.b; r.c = st.c; r.d = st.d; r.n = st.n; return r; }
}
