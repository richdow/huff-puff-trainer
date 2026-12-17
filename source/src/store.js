/* ==========================================================================
 * PERSISTENCE (localStorage, keys "hpt.*.v1"): settings, play-money balance,
 * machine state (wheel upgrades), current session, session history,
 * long-term stats, session plans and the real-casino log.
 * Corrupt data falls back to defaults instead of throwing.
 * ======================================================================== */
import { START_BANKROLL } from './config.js';
const load = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? { ...def, ...v } : def; } catch (_) { return def; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* quota */ } };

export const DEFAULTS = {
  settings: { machine: 'more', rtp: { more: '90', lots: '90' }, denom: { more: 0, lots: 0 }, betIdx: { more: 0, lots: 0 }, fast: false, textScale: 1, contrast: false, art: null, seed: '', sound: false },
  wallet: { balance: START_BANKROLL, refills: 0 },
  machines: { more: { up: {}, spinNo: 0 }, lots: { up: {}, spinNo: 0 } },
  session: null,
  plan: { bankroll: 200, hours: 2, risk: 'med', stopWin: 0, stopLoss: 0, active: false, rec: null },
  history: { sessions: [] },
  stats: { more: null, lots: null },
  log: { entries: [] },
};
export const emptyMachineStats = () => ({ spins: 0, coinIn: 0, won: 0, expLoss: 0, bonuses: 0, expBonuses: 0, biggest: 0, biggestX: 0, sessions: 0, plansKept: 0, plansMade: 0 });

export const store = {
  get(k) { return load('hpt.' + k + '.v1', structuredClone(DEFAULTS[k])); },
  set(k, v) { save('hpt.' + k + '.v1', v); },
  resetAll() { for (const k of Object.keys(DEFAULTS)) localStorage.removeItem('hpt.' + k + '.v1'); },
};
