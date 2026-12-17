/* ==========================================================================
 * UI: app shell, title screens, the playable cabinet, sessions & limits.
 * Other screens live in ui/screens.js; lessons in learn.js.
 * ======================================================================== */
import { compile, spin, SYM, SYM_NAMES, wheelSlots, val, REELS } from './engine.js';
import { RNG } from './rng.js';
import { store, emptyMachineStats } from './store.js';
import { ART_MODE, BUILD, START_BANKROLL } from './config.js';
import { SYMBOL_SVG, FRAME_CLASS, HOUSE_SVG } from './ui/symbols.js';
import { $, $$, esc, money, signed, pct, oneIn, denomLabel, sleep, h, modal, toast } from './ui/util.js';
import more from './machines/more.js';
import lots from './machines/lots.js';
import REPORT from './report.json';
import { renderMath, renderPlan, renderScout, renderLog, renderAbout, renderLearn } from './ui/screens.js';

export const CFG = { more, lots };
export const S = store.get('settings');
export const W = store.get('wallet');
export const MS = store.get('machines');
export let plan = store.get('plan');
export const hist = store.get('history');
export const stats = store.get('stats');
export const save = () => { store.set('settings', S); store.set('wallet', W); store.set('machines', MS); store.set('plan', plan); store.set('history', hist); store.set('stats', stats); };
export const setPlan = (p) => { plan = p; save(); };
let session = store.get('session');
const ART = (typeof window !== 'undefined' && window.__ART__) || null;
export const artMode = () => (ART && (S.art || ART_MODE) === 'official' ? 'official' : 'original');
export const artData = () => ART;
export { REPORT };

const cache = {};
export function machine(id = S.machine, key) { key = key || S.rtp[id]; const k = id + key; return cache[k] || (cache[k] = compile(CFG[id], key)); }
export const cfg = (id = S.machine) => CFG[id];
export const report = (id = S.machine, key = S.rtp[id]) => (REPORT.machines[id] || {})[key];
export const bets = (id = S.machine) => { const d = CFG[id].denoms[S.denom[id]] || CFG[id].denoms[0]; return { d: d.d, list: val(d.bets) }; };
export const curBet = (id = S.machine) => { const b = bets(id); return b.list[Math.min(S.betIdx[id], b.list.length - 1)]; };
export const rtpOf = (id = S.machine) => val(CFG[id].rtpSettings.find((s) => s.key === S.rtp[id]).rtp);

/* -------------------------------- shell -------------------------------- */
let screen = 'home';
export function go(name) {
  if (busy && name !== 'play') { toast('Finish the spin first'); return; }
  screen = name; $$('.screen').forEach((s) => s.classList.toggle('on', s.dataset.screen === name));
  $$('.tabs button').forEach((b) => b.setAttribute('aria-current', b.dataset.go === name ? 'page' : 'false'));
  const R = { home: renderHome, play: renderPlay, math: renderMath, plan: renderPlan, scout: renderScout, learn: renderLearn, log: renderLog, about: renderAbout }[name];
  R && R($('[data-screen="' + name + '"]'));
  $('main').scrollTop = 0; window.scrollTo(0, 0);
}
function applyA11y() { document.documentElement.style.setProperty('--ts', S.textScale); document.body.classList.toggle('hc', !!S.contrast); }
export { applyA11y };

function tick() {
  const t = $('#sTimer'), n = $('#sNet'), b = $('#sBal');
  if (!t) return;
  if (session) { const sec = Math.floor((Date.now() - session.start) / 1000); t.textContent = Math.floor(sec / 3600) + ':' + String(Math.floor(sec / 60) % 60).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); const net = session.won - session.coinIn; n.textContent = signed(net); n.className = net > 0 ? 'pos' : net < 0 ? 'neg' : ''; }
  else { t.textContent = '0:00:00'; n.textContent = '$0.00'; n.className = ''; }
  b.textContent = money(W.balance);
  $('#hdrMachine').textContent = CFG[S.machine].short;
}
export { tick };

/* ------------------------------ title screens --------------------------- */
function titleArt(id, big) {
  const c = CFG[id];
  if (artMode() === 'official') return '<img class="keyart" src="' + ART[id].logo + '" alt="' + esc(c.name) + ' official logo and key art">';
  return '<div class="keyart orig ' + id + '">' + origLogo(id) + '</div>';
}
export function origLogo(id) {
  return '<svg viewBox="0 0 300 170" role="img" aria-label="' + esc(CFG[id].name) + ' (original look-alike art)"><defs><linearGradient id="g' + id + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7fd36b"/><stop offset="1" stop-color="#2e7d32"/></linearGradient></defs><rect width="300" height="170" rx="16" fill="url(#g' + id + ')"/><ellipse cx="150" cy="96" rx="130" ry="52" fill="#bfe8ff" opacity=".55"/><text x="150" y="72" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-size="52" fill="#ffcf3a" stroke="#6b3ea3" stroke-width="5" paint-order="stroke">HUFF N\'</text><text x="150" y="104" text-anchor="middle" font-family="Arial Black,Arial" font-size="24" fill="#e53935" stroke="#fff" stroke-width="4" paint-order="stroke">' + (id === 'more' ? 'MORE' : 'LOTS OF') + '</text><text x="150" y="150" text-anchor="middle" font-family="Arial Black,Arial" font-size="46" fill="#4fc3f7" stroke="#0d47a1" stroke-width="5" paint-order="stroke">PUFF</text></svg>';
}
function renderHome(el) {
  el.innerHTML = '<h2 class="center">Choose a machine</h2><p class="muted center small">Play-money simulator & strategy trainer. Odds are modeled, not the real par sheet.</p>' +
    ['more', 'lots'].map((id) => { const c = CFG[id]; const r = report(id); return '<button class="title-card" data-pick="' + id + '" aria-label="Play ' + esc(c.name) + '">' + titleArt(id) +
      '<div class="tc-info"><b>' + esc(c.name) + '</b><span>' + esc(val(c.cabinet)) + '</span><span>Modeled at ' + pct(rtpOf(id), 1) + ' RTP · hit ' + (r ? pct(r.hit, 0) : '—') + ' · bonus ' + (r ? oneIn(r.bonusEvery) : '—') + ' spins</span></div></button>'; }).join('') +
    (artMode() === 'official' ? '<p class="credit">Artwork © Light & Wonder, Inc. Used for personal training only; not affiliated with or endorsed by Light & Wonder.</p>' : '<p class="credit">Original look-alike art (official artwork switched off).</p>') +
    '<p class="rg small center">Gambling problem? Call <a href="tel:18004262537">1-800-GAMBLER</a>.</p>';
  $$('[data-pick]', el).forEach((b) => b.addEventListener('click', () => { if (busy) return; S.machine = b.dataset.pick; save(); go('play'); }));
}

/* -------------------------------- the cabinet --------------------------- */
let busy = false, auto = null;
export const isBusy = () => busy;
let rng = null;
function getRng() { if (!rng) { const seed = S.seed || ('hp-' + Date.now().toString(36)); rng = new RNG(seed); if (!S.seed) { S.seed = seed; save(); } } return rng; }
export function reseed(seed) { S.seed = seed; rng = null; save(); }
const symCell = (s) => '<div class="sym s' + s + '">' + SYMBOL_SVG[s] + '</div>';
const jpVal = (id, k, bet) => (val(CFG[id].jackpots[k]) * bet);

function renderPlay(el) {
  const id = S.machine, c = CFG[id], m = machine(); const bet = curBet(); const b = bets();
  const jks = Object.keys(c.jackpots);
  el.innerHTML = '<div class="cab ' + id + '">' +
    '<div class="marquee">' + (artMode() === 'official' ? '<img src="' + ART[id].logo + '" alt="' + esc(c.name) + ' logo (official art)">' : origLogo(id)) + '</div>' +
    '<div class="meters" role="list" aria-label="Jackpot meters">' + jks.slice().reverse().map((k) => '<div class="meter m-' + k + '" role="listitem"><span>' + k + '</span><b data-jp="' + k + '">' + money(jpVal(id, k, bet), 2) + '</b></div>').join('') + '</div>' +
    (m.hasWheelSym ? '<button class="wheelbar" id="wheelBar" aria-label="Show the wheel and its upgrades"></button>' : '') +
    '<div class="reels" id="reels" aria-label="Reels" role="img"></div>' +
    '<div class="msg" id="msg" role="status" aria-live="polite">' + (session ? 'Good luck!' : 'Tap SPIN to start a session') + '</div>' +
    '</div>' +
    '<div class="controls">' + (artMode() === 'official' ? '<img class="landscape-logo" src="' + ART[id].logo + '" alt="">' : '') +
    '<div class="row betrow"><button class="btn chip" id="denomBtn" aria-label="Denomination">' + denomLabel(b.d) + '</button><button class="btn sq" id="betDn" aria-label="Bet down">−</button><div class="bet" aria-live="polite"><small>BET</small><b id="betVal">' + money(bet) + '</b><small id="betCr">' + Math.round(bet / b.d) + ' credits</small></div><button class="btn sq" id="betUp" aria-label="Bet up">+</button><button class="btn chip" id="maxBtn">Max bet</button></div>' +
    '<div class="row spinrow"><button class="btn auto" id="autoBtn">Auto</button><button class="btn spin" id="spinBtn" aria-label="Spin">SPIN</button><button class="btn fast' + (S.fast ? ' on' : '') + '" id="fastBtn" aria-pressed="' + !!S.fast + '">Fast</button></div>' +
    '<div class="row small-row"><button class="btn ghost" id="endBtn"' + (session ? '' : ' disabled') + '>End session</button><button class="btn ghost" id="histBtn">Spin log</button><button class="btn ghost" id="infoBtn">Paytable</button></div>' +
    '<p class="tiny muted center">Modeled at ' + pct(rtpOf(), 1) + ' RTP (' + esc(c.rtpSettings.find((s) => s.key === S.rtp[id]).label) + ') · expected cost ' + money(bet * (1 - rtpOf()), 3) + '/spin · ' + (artMode() === 'official' ? 'Artwork © Light & Wonder' : 'original art') + '</p>' +
    '</div>';
  drawGrid(lastGrid[id] || idleGrid(m), 3);
  updateWheelBar();
  $('#spinBtn').onclick = () => { if (auto) { stopAuto('Stopped'); return; } doSpin(); };
  $('#betUp').onclick = () => changeBet(1); $('#betDn').onclick = () => changeBet(-1);
  $('#maxBtn').onclick = () => { if (busy) return; S.betIdx[id] = bets().list.length - 1; save(); renderPlay(el); };
  $('#denomBtn').onclick = pickDenom; $('#fastBtn').onclick = () => { S.fast = !S.fast; save(); $('#fastBtn').classList.toggle('on', S.fast); $('#fastBtn').setAttribute('aria-pressed', S.fast); };
  $('#autoBtn').onclick = openAuto; $('#endBtn').onclick = () => endSession(); $('#histBtn').onclick = showSpinLog; $('#infoBtn').onclick = showPaytable;
  if ($('#wheelBar')) $('#wheelBar').onclick = () => showWheel(null);
}
const lastGrid = {};
function idleGrid(m) { const g = []; for (let r = 0; r < REELS; r++) for (let y = 0; y < 3; y++) { const s = m.strips.base[r][(y * 7 + r * 3) % m.strips.base[r].length]; g.push(s === SYM.MYST ? SYM.P1 : s); } return g; }
function drawGrid(g, rows, frames) {
  const el = $('#reels'); if (!el) return; el.style.setProperty('--rows', rows); el.classList.toggle('tall', rows > 3);
  let html = ''; for (let r = 0; r < REELS; r++) { html += '<div class="reel">'; for (let y = 0; y < rows; y++) { const i = r * rows + y; const f = frames ? frames[i] : 0; html += '<div class="cell ' + (f ? 'fr ' + FRAME_CLASS[f] : '') + '" data-i="' + i + '">' + symCell(g[i]) + '</div>'; } html += '</div>'; }
  el.innerHTML = html;
}
function updateWheelBar() {
  const wb = $('#wheelBar'); if (!wb) return; const up = (MS[S.machine].up || {})[betKey()] || []; const n = up.filter(Boolean).length;
  wb.innerHTML = '<span class="wb-icon">' + SYMBOL_SVG[SYM.WHEEL] + '</span><span>Wheel upgrades at this bet: <b>' + n + '</b> of ' + machine().wheel.slots.filter((s) => machine().wheel.upgrade[s.label]).length + '</span><span class="tiny">tap to view</span>';
}
const betKey = () => S.denom[S.machine] + ':' + S.betIdx[S.machine];
function changeBet(d) { if (busy) return; const n = bets().list.length; S.betIdx[S.machine] = Math.max(0, Math.min(n - 1, S.betIdx[S.machine] + d)); save(); renderPlay($('[data-screen="play"]')); }
async function pickDenom() {
  if (busy) return; const c = cfg();
  const v = await modal('Denomination', '<p class="small muted">Credit value. Bet range shown per denomination (' + esc(c.denoms[0].bets.note || '') + ')</p>', c.denoms.map((d, i) => ({ label: denomLabel(d.d) + ' · ' + money(val(d.bets)[0]) + '–' + money(val(d.bets).slice(-1)[0]), value: i, cls: i === S.denom[S.machine] ? 'primary' : '' })).concat([{ label: 'Cancel', value: -1, cls: 'ghost' }]), { cls: 'list' });
  if (v >= 0) { S.denom[S.machine] = v; S.betIdx[S.machine] = 0; save(); renderPlay($('[data-screen="play"]')); }
}

/* ---- session bookkeeping ---- */
function ensureSession() {
  if (session && session.machine === S.machine) return;
  if (session) endSession(true);
  const r = report();
  session = { id: Date.now(), machine: S.machine, rtpKey: S.rtp[S.machine], rtp: rtpOf(), start: Date.now(), spins: 0, coinIn: 0, won: 0, bonuses: 0, expBonuses: 0, biggest: 0, sumBetSq: 0, sd: r ? r.sd : 12, bonusEvery: r ? r.bonusEvery : 100,
    plan: plan.active ? { stopWin: plan.stopWin, stopLoss: plan.stopLoss, hours: plan.hours, bet: plan.rec && plan.rec.bet } : null, broken: false, alerted: { win: false, loss: false } };
  store.set('session', session); const eb = $('#endBtn'); if (eb) eb.disabled = false;
}
export const getSession = () => session;
async function checkLimits() {
  if (!session || !session.plan) return true; const net = session.won - session.coinIn; const p = session.plan;
  const hit = (p.stopWin && net >= p.stopWin && !session.alerted.win) ? 'win' : (p.stopLoss && -net >= p.stopLoss && !session.alerted.loss) ? 'loss' : (p.hours && (Date.now() - session.start) / 3.6e6 >= p.hours && !session.alerted.time) ? 'time' : null;
  if (!hit) return true;
  session.alerted[hit] = true; if (auto) stopAuto('Limit reached');
  const msg = hit === 'win' ? 'You are up ' + money(net) + ', at your win limit of ' + money(p.stopWin) + '. Your plan says cash out now.' : hit === 'loss' ? 'You are down ' + money(-net) + ', at your loss limit of ' + money(p.stopLoss) + '. Your plan says stop.' : 'You have played your planned ' + p.hours + ' h.';
  const v = await modal(hit === 'win' ? 'Win limit reached' : hit === 'loss' ? 'Loss limit reached' : 'Time limit reached', '<p>' + msg + '</p><p class="small muted">Stopping at a limit doesn\'t change the odds of the next spin. It just keeps you to the budget you set.</p>', [{ label: 'End session (keep plan)', value: 'end', cls: 'primary' }, { label: 'Keep playing (plan broken)', value: 'go', cls: 'ghost' }]);
  if (v === 'end') { endSession(); return false; } session.broken = true; store.set('session', session); return true;
}

/* ---- spin ---- */
async function doSpin() {
  if (busy) return false; const id = S.machine; const bet = curBet(); const m = machine();
  if (W.balance < bet - 1e-9) { const v = await modal('Out of play money', '<p>Your play-money balance is ' + money(W.balance) + '. Add another ' + money(START_BANKROLL) + ' of play money?</p>', [{ label: 'Add play money', value: true, cls: 'primary' }, { label: 'Cancel', value: false, cls: 'ghost' }]); if (v) { W.balance += START_BANKROLL; W.refills++; save(); tick(); } return false; }
  busy = true; ensureSession(); $('#spinBtn').classList.add('spinning');
  W.balance -= bet; MS[id].spinNo = (MS[id].spinNo || 0) + 1; const r = getRng(); const n0 = r.n;
  const st = { up: MS[id].up || (MS[id].up = {}) };
  const res = spin(m, st, betKey(), r, true);
  const win = res.x * bet;
  session.spins++; session.coinIn += bet; session.sumBetSq += bet * bet; if (res.free || res.wheel) session.bonuses++; session.expBonuses += 1 / session.bonusEvery; if (win > session.biggest) session.biggest = win;
  spinLog.unshift({ n: MS[id].spinNo, seed: r.seed, draw: n0, bet, win, x: res.x, f: res.free ? 'Free spins' : '', w: res.wheel ? res.wheel.label : '', m: id }); if (spinLog.length > 200) spinLog.pop();
  tick(); $('#msg').textContent = ''; 
  await animateBase(res, m);
  W.balance += win; session.won += win; save(); store.set('session', session); tick();
  lastGrid[id] = res.grid; updateWheelBar();
  busy = false; const sb = $('#spinBtn'); if (sb) sb.classList.remove('spinning');
  const ok = await checkLimits();
  return { res, win, ok };
}
const spinLog = [];
const fast = () => S.fast || !!auto && auto.fast;
async function animateBase(res, m) {
  const id = S.machine; const bet = curBet();
  await spinReels(res.grid, 3, res.raw);
  // wheel symbol upgrades
  if (res.upgrades) { for (const u of res.upgrades) cellGlow(u.p, 'glow-wheel'); $('#msg').innerHTML = '🎡 Wheel upgraded! ' + res.upgrades.length + ' wedge' + (res.upgrades.length > 1 ? 's' : ''); await sleep(fast() ? 150 : 700); }
  if (res.mystery >= 0 && res.raw && res.raw.includes(SYM.MYST)) $('#reels').classList.add('myst-flash'), setTimeout(() => $('#reels') && $('#reels').classList.remove('myst-flash'), 500);
  if (res.wins.length) { highlightWins(res.wins, 3, res.grid); }
  const baseWin = res.baseX * bet; $('#msg').innerHTML = baseWin > 0 ? 'WIN <b>' + money(baseWin) + '</b>' + (res.baseX >= 5 ? ' <span class="tag">' + res.baseX.toFixed(1) + '× bet</span>' : '') : (res.wheel || res.free ? '' : '&nbsp;');
  if (baseWin > 0) await sleep(fast() ? 120 : 650);
  if (res.wheel) { for (let i = 0; i < 15; i++) if (res.grid[i] === SYM.SAW) cellGlow(i, 'glow'); await sleep(fast() ? 200 : 900); await showWheel(res.wheel); if (res.wheel.feature) await playFeatureAnim(res.wheel.feature, m, bet); else await bigWin(res.wheel.x * bet, res.wheel.label + ' JACKPOT'); restoreBase(res); }
  if (res.free) { for (let i = 0; i < 15; i++) if (res.grid[i] === SYM.HAT) cellGlow(i, 'glow'); await sleep(fast() ? 200 : 900); await playFeatureAnim(res.free, m, bet); restoreBase(res); }
  const total = res.x * bet; if (res.wheel || res.free) $('#msg').innerHTML = 'TOTAL WIN <b>' + money(total) + '</b> <span class="tag">' + res.x.toFixed(1) + '× bet</span>';
}
function restoreBase(res) { drawGrid(res.grid, 3); }
function cellGlow(i, cls) { const c = $('#reels .cell[data-i="' + i + '"]'); if (c) c.classList.add(cls); }
function highlightWins(wins, rows, g) {
  const m = machine(); for (const w of wins) for (let r = 0; r < w.len; r++) for (let y = 0; y < rows; y++) { const v = g[r * rows + y]; if (v === w.sym || (m.wild[r] && v === SYM.WILD)) cellGlow(r * rows + y, 'win'); }
}
async function spinReels(final, rows, raw, frames) {
  const el = $('#reels'); if (!el) return; drawGrid(final.map(() => SYM.N), rows, frames);
  const reels = $$('.reel', el); const f = fast(); const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12];
  reels.forEach((re) => re.classList.add('blur'));
  let alive = true; const iv = setInterval(() => { if (!alive) return; reels.forEach((re) => { if (!re.classList.contains('blur')) return; $$('.cell', re).forEach((c) => { c.innerHTML = symCell(pool[(Math.random() * pool.length) | 0]); }); }); }, f ? 40 : 70);
  await sleep(f ? 60 : 350);
  for (let r = 0; r < REELS; r++) {
    const re = reels[r]; re.classList.remove('blur'); re.classList.add('land');
    $$('.cell', re).forEach((c, y) => { c.innerHTML = symCell(final[r * rows + y]); }); await sleep(f ? 25 : 170);
  }
  alive = false; clearInterval(iv); reels.forEach((re) => re.classList.remove('land'));
}
async function bigWin(amount, label) {
  const o = h('div', { class: 'bigwin', role: 'status' }, '<div><small>' + esc(label) + '</small><b>' + money(amount) + '</b></div>'); $('.cab').appendChild(o); await sleep(fast() ? 500 : 1800); o.remove();
}
const FEAT_NAME = { FREE: 'FREE SPINS', BUZZ: 'BUZZ SAW FEATURE', MEGA: 'MEGA HAT FEATURE', MANSION: 'MANSION FEATURE' };
async function playFeatureAnim(f, m, bet) {
  const name = (f.superSize ? 'SUPER ' : '') + FEAT_NAME[f.type]; const rows = f.rows;
  const banner = h('div', { class: 'banner' }, '<b>' + name + '</b><span>' + f.nSpins + ' spins played · frames build straw → stick → brick</span>'); $('.cab').appendChild(banner); await sleep(fast() ? 500 : 1600); banner.remove();
  const frames = new Array(REELS * rows).fill(0); const setFrames = () => { $$('#reels .cell').forEach((c) => { const i = +c.dataset.i; c.className = 'cell' + (frames[i] ? ' fr ' + FRAME_CLASS[frames[i]] : ''); }); };
  drawGrid(new Array(REELS * rows).fill(SYM.N), rows, frames);
  if (f.megaHat) { const mh = f.megaHat; $('#msg').innerHTML = 'MEGA HAT ' + mh.rows + '×' + mh.cols + '!'; }
  for (const e of f.setup || []) { frames[e.p] = e.to; } if (f.superSize) for (let r = 0; r < REELS; r++) for (let y = 0; y < 3; y++) frames[r * rows + y] = frames[r * rows + y + 3];
  setFrames(); await sleep(fast() ? 200 : 900);
  let acc = 0; let i = 0;
  for (const sp of f.spins) {
    i++; $('#msg').innerHTML = name + ' · spin ' + i + (sp.extra ? ' · +1 spin!' : '') + ' · won ' + money(acc * bet);
    await spinReels(sp.grid, rows, null, frames); for (let k = 0; k < frames.length; k++) frames[k] = sp.frames[k]; setFrames();
    for (const p of sp.hats) cellGlow(p, 'glow'); if (sp.wins.length) highlightWins(sp.wins, rows, sp.grid);
    acc += sp.waysX + (sp.events || []).reduce((a, e) => a + (e.x || 0), 0);
    await sleep(fast() ? 90 : (sp.hats.length ? 650 : 300));
  }
  // houses: the wolf blows them away to reveal prizes
  $('#msg').innerHTML = '🐺 The wolf huffs and puffs…'; await sleep(fast() ? 200 : 900);
  for (const hs of f.houses) { const c = $('#reels .cell[data-i="' + hs.p + '"]'); if (!c) continue; c.innerHTML = '<div class="house">' + HOUSE_SVG[hs.tier] + '<b>' + (typeof hs.prize === 'string' ? hs.prize.replace('MINI2', 'MINI×2') : money(hs.x * bet, hs.x * bet < 10 ? 2 : 0)) + '</b></div>'; c.classList.add(typeof hs.prize === 'string' ? 'jp' : 'pz'); acc += hs.x; $('#msg').innerHTML = name + ' · ' + money(acc * bet); await sleep(fast() ? 30 : 220); }
  await sleep(fast() ? 300 : 900);
  await bigWin(f.x * bet, name);
}
/* wheel view */
export function wheelSvg(slots, rot = 0) {
  const n = slots.length; const a = (2 * Math.PI) / n; const colors = ['#e53935', '#8e24aa', '#1e88e5', '#43a047', '#fb8c00', '#00acc1'];
  let s = '<svg viewBox="-110 -110 220 220" class="wheel" style="transform:rotate(' + rot + 'deg)">';
  slots.forEach((sl, i) => { const a0 = i * a - Math.PI / 2 - a / 2, a1 = a0 + a; const x0 = 100 * Math.cos(a0), y0 = 100 * Math.sin(a0), x1 = 100 * Math.cos(a1), y1 = 100 * Math.sin(a1);
    s += '<path d="M0 0 L' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A100 100 0 0 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'Z" fill="' + (sl.up ? '#ffd54f' : colors[i % colors.length]) + '" stroke="#fff" stroke-width="1.5"/>';
    const am = i * a - Math.PI / 2; s += '<text transform="rotate(' + (am * 180 / Math.PI) + ') translate(60 0)" text-anchor="middle" dominant-baseline="middle" font-size="' + (sl.label.length > 8 ? 8 : 10) + '" font-weight="800" fill="' + (sl.up ? '#5d2e00' : '#fff') + '">' + esc(sl.label.replace('SUPER_', 'S.').replace('MANSION', 'MANSN')) + '</text>'; });
  return s + '<circle r="14" fill="#fff" stroke="#a36a00" stroke-width="4"/></svg>';
}
async function showWheel(result) {
  const m = machine(); const up = (MS[S.machine].up || {})[betKey()];
  const slots = result ? wheelSlots(m, result.upAtSpin || null) : wheelSlots(m, up);
  const n = slots.length; const target = result ? -(result.slot * 360 / n) - 360 * 5 : 0;
  const body = '<div class="wheel-wrap"><div class="pointer">▼</div><div id="wheelRot">' + wheelSvg(slots, 0) + '</div></div>' +
    (result ? '<p class="center" id="wheelRes">&nbsp;</p>' : '<p class="small">' + (m.hasWheelSym ? 'Gold wedges are upgraded (Wheel symbols on reels 2 & 4). In this model upgrades stay until the next wheel spin and are kept <b>per bet level</b> (an estimate: the real persistence rule is not published).' : 'Wedges are drawn equal size, but like real video wheels the hidden odds differ (Grand is far rarer than Mini).') + '</p>');
  if (!result) { await modal('Wheel', body, [{ label: 'Close', value: true, cls: 'primary' }]); return; }
  const p = modal('Wheel feature', body, [{ label: fast() ? 'OK' : 'Continue', value: true, cls: 'primary' }], { onOpen: (w) => { const svg = w.querySelector('.wheel'); svg.style.transition = 'transform ' + (fast() ? 0.4 : 2.6) + 's cubic-bezier(.17,.67,.22,1)'; requestAnimationFrame(() => requestAnimationFrame(() => { svg.style.transform = 'rotate(' + target + 'deg)'; })); setTimeout(() => { const r = w.querySelector('#wheelRes'); if (r) r.innerHTML = '<b>' + esc(result.label.replace('_', ' ')) + '</b>' + (result.jackpot ? ' · ' + money(result.x * curBet()) : ''); }, fast() ? 450 : 2700); if (auto || S.fast) setTimeout(() => { const b = w.querySelector('.modal-btns .btn'); b && b.click(); }, fast() ? 900 : 3800); } });
  await p;
}
/* auto spin with stop conditions */
async function openAuto() {
  if (busy) return;
  const v = await modal('Auto spin', '<label class="field">Spins <select id="aN"><option>10</option><option selected>25</option><option>50</option><option>100</option><option>250</option></select></label><label class="check"><input type="checkbox" id="aBonus" checked> Stop on any bonus</label><label class="field">Stop if one win ≥ $ <input id="aWin" type="number" inputmode="decimal" value="' + (curBet() * 20).toFixed(2) + '"></label><label class="field">Stop if session down ≥ $ <input id="aLoss" type="number" inputmode="decimal" value="' + (plan.active && plan.stopLoss ? plan.stopLoss : (curBet() * 100).toFixed(0)) + '"></label><label class="check"><input type="checkbox" id="aFast" checked> Fast spin while auto</label><p class="tiny muted">Your plan\'s win/loss/time limits always stop auto spin too.</p>',
    [{ label: 'Start', cls: 'primary', value: (w) => ({ n: +w.querySelector('#aN').value, bonus: w.querySelector('#aBonus').checked, win: +w.querySelector('#aWin').value || 0, loss: +w.querySelector('#aLoss').value || 0, fast: w.querySelector('#aFast').checked }) }, { label: 'Cancel', value: null, cls: 'ghost' }]);
  if (!v) return; auto = { ...v, left: v.n }; $('#autoBtn').textContent = 'Stop'; $('#spinBtn').textContent = 'STOP';
  while (auto && auto.left > 0) {
    auto.left--; $('#autoBtn').textContent = 'Stop (' + auto.left + ')';
    const r = await doSpin(); if (!r || !auto) break;
    if (auto.bonus && (r.res.free || r.res.wheel)) { stopAuto('Bonus hit'); break; }
    if (auto.win && r.win >= auto.win) { stopAuto('Big win'); break; }
    if (auto.loss && session && session.coinIn - session.won >= auto.loss) { stopAuto('Loss stop'); break; }
    await sleep(auto && auto.fast ? 80 : 300);
  }
  if (auto) stopAuto('Done');
}
function stopAuto(why) { auto = null; const a = $('#autoBtn'), s = $('#spinBtn'); if (a) a.textContent = 'Auto'; if (s) s.textContent = 'SPIN'; toast('Auto spin: ' + why); }
function showSpinLog() {
  const rows = spinLog.slice(0, 60).map((s) => '<tr><td>' + s.n + '</td><td>' + money(s.bet) + '</td><td>' + (s.win ? money(s.win) : '—') + '</td><td>' + esc([s.f, s.w].filter(Boolean).join(', ')) + '</td><td class="tiny">#' + s.draw + '</td></tr>').join('');
  modal('Spin log (auditable)', '<p class="small">RNG: sfc32, seed <code>' + esc(S.seed || '-') + '</code>. "#" is the RNG draw counter at the start of each spin, so any spin can be replayed from the seed. Each result is fixed the moment you press SPIN.</p><div class="tablewrap"><table><tr><th>Spin</th><th>Bet</th><th>Win</th><th>Bonus</th><th>Draw</th></tr>' + (rows || '<tr><td colspan="5">No spins yet this visit</td></tr>') + '</table></div>');
}
function showPaytable() {
  const c = cfg(); const bet = curBet(); const pays = c.pays;
  const rows = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((s) => { const p = val(pays[s]); return '<tr><td><span class="pt-sym">' + SYMBOL_SVG[s] + '</span> ' + esc(SYM_NAMES[s]) + '</td>' + p.map((x) => '<td>' + money(x * bet) + '</td>').join('') + '<td class="tag ' + pays[s].s + '">' + pays[s].s + '</td></tr>'; }).join('');
  modal('Paytable at ' + money(bet), '<p class="small">Pays per way (243 ways; multiply by the number of ways). ' + esc(val(c.wildReels).length ? 'Wolf WILD on reels ' + val(c.wildReels).join(', ') + '.' : '') + ' 6+ Hard Hats = Free Spins; 3+ Buzz Saws = Wheel.</p><div class="tablewrap"><table><tr><th>Symbol</th><th>3</th><th>4</th><th>5</th><th>Source</th></tr>' + rows + '</table></div><p class="tiny muted">Houses: straw ' + houseRange(c, 'straw') + ', stick ' + houseRange(c, 'stick') + ', brick ' + houseRange(c, 'brick') + ' (× bet). Jackpots: ' + Object.entries(c.jackpots).map(([k, v]) => k + ' ' + money(val(v) * bet)).join(', ') + '.</p>');
}
const houseRange = (c, t) => { const nums = val(c.houses[t]).map((e) => e[0]).filter((x) => typeof x === 'number'); return Math.min(...nums) + '–' + Math.max(...nums) + '×'; };

/* ---- end of session: honest review ---- */
export function endSession(silent) {
  if (!session || !session.spins) { session = null; store.set('session', null); tick(); return; }
  const s = session; session = null; store.set('session', null);
  const net = s.won - s.coinIn; const expected = -(1 - s.rtp) * s.coinIn; const luck = net - expected; const sdNet = s.sd * Math.sqrt(s.sumBetSq); const z = sdNet ? luck / sdNet : 0;
  const minutes = (Date.now() - s.start) / 60000;
  const kept = s.plan ? !s.broken && !(s.plan.stopLoss && -net > s.plan.stopLoss * 1.5) : null;
  const st = stats[s.machine] || (stats[s.machine] = emptyMachineStats());
  st.spins += s.spins; st.coinIn += s.coinIn; st.won += s.won; st.expLoss += (1 - s.rtp) * s.coinIn; st.bonuses += s.bonuses; st.expBonuses += s.expBonuses; if (s.biggest > st.biggest) st.biggest = s.biggest; st.sessions++; if (s.plan) { st.plansMade++; if (kept) st.plansKept++; }
  const rec = { id: s.id, machine: s.machine, rtpKey: s.rtpKey, start: s.start, minutes, spins: s.spins, coinIn: s.coinIn, won: s.won, net, expected, luck, z, bonuses: s.bonuses, expBonuses: s.expBonuses, biggest: s.biggest, plan: s.plan, kept };
  hist.sessions.unshift(rec); hist.sessions = hist.sessions.slice(0, 100); save(); tick();
  const eb = $('#endBtn'); if (eb) eb.disabled = true;
  if (!silent) showReview(rec);
}
export function luckWords(z) { const a = Math.abs(z); return a < 1 ? 'normal luck (within 1 standard deviation, like ~68% of sessions)' : a < 2 ? (z > 0 ? 'good' : 'bad') + ' luck (1–2 SD; about 1 session in ' + (a < 1.5 ? 4 : 8) + ' is this far ' + (z > 0 ? 'up' : 'down') + ')' : 'very ' + (z > 0 ? 'good' : 'bad') + ' luck (beyond 2 SD; rarer than 1 in 20)'; }
export function showReview(r) {
  modal('Session review', '<div class="review">' +
    '<div class="kv"><span>Machine</span><b>' + esc(CFG[r.machine].name) + ' (' + r.rtpKey + '% model)</b></div>' +
    '<div class="kv"><span>Spins / time</span><b>' + r.spins + ' spins · ' + r.minutes.toFixed(0) + ' min</b></div>' +
    '<div class="kv"><span>Coin-in (total bet)</span><b>' + money(r.coinIn) + '</b></div>' +
    '<div class="kv"><span>Actual result</span><b class="' + (r.net >= 0 ? 'pos' : 'neg') + '">' + signed(r.net) + '</b></div>' +
    '<div class="kv"><span>Expected (house edge × coin-in)</span><b>' + signed(r.expected) + '</b></div>' +
    '<div class="kv"><span>Luck (actual − expected)</span><b class="' + (r.luck >= 0 ? 'pos' : 'neg') + '">' + signed(r.luck) + '</b></div>' +
    '<p>The house edge cost you about <b>' + money(-r.expected) + '</b>. The other ' + signed(r.luck) + ' was variance: ' + luckWords(r.z) + '.</p>' +
    '<div class="kv"><span>Bonuses</span><b>' + r.bonuses + ' hit vs ' + r.expBonuses.toFixed(1) + ' expected</b></div>' +
    '<div class="kv"><span>Biggest win</span><b>' + money(r.biggest) + '</b></div>' +
    '<div class="kv"><span>Plan</span><b>' + (r.plan ? (r.kept ? '✅ Kept' : '❌ Broken (played past a limit)') : 'No plan set (see Plan tab)') + '</b></div>' +
    '<p class="tiny muted">Over many sessions the luck averages out and only the house edge remains. No timing, stopping or bet pattern changes that.</p></div>');
}

/* --------------------------------- boot --------------------------------- */
export function boot() {
  applyA11y();
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
  $('#hdrMachine').addEventListener('click', () => go('home'));
  setInterval(tick, 1000); tick();
  go(session ? 'play' : 'home');
  if (session && session.machine !== S.machine) S.machine = session.machine;
  window.__hpt = { S, W, MS, machine, spinOnce: doSpin, endSession, go, getSession: () => session };
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
document.addEventListener('DOMContentLoaded', boot);
