/* ==========================================================================
 * SCREENS: Math (Goal 1), Plan (Goal 2), Scout (Goal 3, persistent state),
 * Log (player tracking + long-term stats, Goal 4), Learn, About/Settings.
 * ======================================================================== */
import { S, W, MS, CFG, REPORT, machine, cfg, report, bets, curBet, rtpOf, save, plan, setPlan, hist, stats, go, artMode, artData, applyA11y, tick, origLogo, wheelSvg, luckWords, showReview, reseed, isBusy, getSession } from '../app.js';
import { val, wheelSlots } from '../engine.js';
import { SPH } from '../sim.js';
import { SOURCES } from '../sources.js';
import { store, emptyMachineStats } from '../store.js';
import { BUILD, DEFAULT_LOCATION, START_BANKROLL } from '../config.js';
import { $, $$, esc, money, signed, pct, oneIn, denomLabel, h, modal, toast } from './util.js';
import { runJob, cancelAll } from './workerClient.js';
import { LESSONS } from '../learn.js';

const machineToggle = (cur, onPick) => '<div class="seg" role="tablist">' + ['more', 'lots'].map((id) => '<button role="tab" data-m="' + id + '" aria-selected="' + (cur === id) + '" class="' + (cur === id ? 'on' : '') + '">' + esc(CFG[id].short) + '</button>').join('') + '</div>';
const bindToggle = (el, cb) => $$('[data-m]', el).forEach((b) => b.addEventListener('click', () => { if (isBusy()) return; S.machine = b.dataset.m; save(); tick(); cb(); }));
const rtpSelect = (id) => '<label class="field">RTP setting <select id="rtpSel">' + CFG[id].rtpSettings.map((s) => '<option value="' + s.key + '"' + (S.rtp[id] === s.key ? ' selected' : '') + '>' + esc(s.label) + ' — ' + s.rtp.s + '</option>').join('') + '</select></label>';
const betSelect = (id) => { let o = ''; CFG[id].denoms.forEach((d, di) => val(d.bets).forEach((b, bi) => { o += '<option value="' + di + ':' + bi + '"' + (S.denom[id] === di && S.betIdx[id] === bi ? ' selected' : '') + '>' + denomLabel(d.d) + ' · ' + money(b) + '</option>'; })); return '<label class="field">Denomination · bet <select id="betSel">' + o + '</select></label>'; };
const bindSelects = (el, rerender) => {
  const r = $('#rtpSel', el); if (r) r.onchange = () => { S.rtp[S.machine] = r.value; save(); rerender(); };
  const b = $('#betSel', el); if (b) b.onchange = () => { const [d, i] = b.value.split(':').map(Number); S.denom[S.machine] = d; S.betIdx[S.machine] = i; save(); rerender(); };
};
const tag = (x) => (x && x.s ? '<span class="tag ' + x.s + '" title="' + esc(x.note || '') + '">' + x.s + (x.src ? ' · ' + esc(x.src) : '') + '</span>' : '');

/* ------------------------------- MATH ---------------------------------- */
export function renderMath(el) {
  const id = S.machine, c = cfg(), r = report(), rtp = rtpOf(), bet = curBet(); const edge = 1 - rtp; const setting = c.rtpSettings.find((s) => s.key === S.rtp[id]);
  const perSpin = edge * bet; const jp = r ? r.jp : {};
  el.innerHTML = '<h2>The math: what it costs</h2>' + machineToggle(id) + rtpSelect(id) + betSelect(id) +
    '<div class="cards">' +
    stat('RTP (model target)', pct(rtp, 1), tag(setting.rtp)) +
    stat('House edge', pct(edge, 1), 'kept per $ bet, long run') +
    stat('Expected loss / spin', money(perSpin, 3), 'at ' + money(bet)) +
    stat('Expected loss / hour', money(perSpin * SPH, 0), money(perSpin * 600, 0) + '–' + money(perSpin * 800, 0) + ' at 600–800 spins/h') +
    stat('Hit frequency', r ? pct(r.hit, 1) : '—', 'any win incl. bonus') +
    stat('Free spins', r ? oneIn(r.freeEvery) : '—', 'spins (6+ hats)') +
    stat('Wheel', r ? oneIn(r.wheelEvery) : '—', 'spins (3+ saws)') +
    stat('Any bonus', r ? oneIn(r.bonusEvery) : '—', r ? '≈ every ' + (r.bonusEvery / SPH * 60).toFixed(0) + ' min' : '') +
    stat('Volatility', r ? r.volatility : '—', r ? 'SD ' + r.sd.toFixed(1) + '× bet per spin' : '') +
    stat('Where RTP comes from', r ? pct(r.baseRtp, 0) + ' base · ' + pct(r.featRtp, 0) + ' bonuses' : '—', 'line hits vs features') +
    '</div>' +
    '<div class="note"><b>What a normal hour looks like.</b> ' + (r && r.session ? 'With $100 at the minimum ' + money(r.session.bet) + ' bet for 700 spins, the model lasts the full hour in <b>' + pct(r.session.survive, 0) + '</b> of sessions and hits at least one bonus in ' + pct(r.session.bonus, 0) + '. ' : '') + 'Swings are much bigger than the edge: one hour at ' + money(bet) + ' has an expected loss of ' + money(perSpin * SPH, 0) + ' but a typical range of ±' + (r ? money(r.sd * bet * Math.sqrt(SPH), 0) : '—') + ' (1 SD).</div>' +
    '<h3>Bet level, features and jackpots</h3><p>' + esc(c.betEffect) + '</p>' +
    '<h3>Jackpot odds (from the 10M-spin run)</h3><div class="tablewrap"><table><tr><th>Jackpot</th><th>Value at ' + money(bet) + '</th><th>Seen in 10M spins</th><th>≈ 1 in</th><th>Hours at 700/h</th></tr>' +
    Object.keys(c.jackpots).map((k) => { const n = (jp[k] || 0) + (k === 'MINI' ? 0 : 0); const every = n ? r.n / n : Infinity; return '<tr><td>' + k + '</td><td>' + money(val(c.jackpots[k]) * bet) + '</td><td>' + n + (k === 'MINI' && jp.MINI2 ? ' (+' + jp.MINI2 + ' ×2)' : '') + '</td><td>' + (isFinite(every) ? Math.round(every).toLocaleString() : '>' + (r ? r.n.toLocaleString() : '')) + '</td><td>' + (isFinite(every) ? Math.round(every / SPH).toLocaleString() : '—') + '</td></tr>'; }).join('') + '</table></div>' +
    '<h3>Simulation report (10,000,000 spins per setting)</h3><div class="tablewrap"><table><tr><th>Setting</th><th>Simulated RTP</th><th>Hit</th><th>Free spins</th><th>Wheel</th><th>SD</th><th>$100/1h lasts</th></tr>' +
    c.rtpSettings.map((s) => { const q = report(id, s.key); return q ? '<tr' + (s.key === S.rtp[id] ? ' class="sel"' : '') + '><td>' + esc(s.label) + '</td><td>' + pct(q.rtp, 2) + ' ±' + (100 * q.ci95).toFixed(2) + '</td><td>' + pct(q.hit, 1) + '</td><td>' + oneIn(q.freeEvery) + '</td><td>' + oneIn(q.wheelEvery) + '</td><td>' + q.sd.toFixed(1) + '</td><td>' + pct(q.session.survive, 0) + '</td></tr>' : ''; }).join('') + '</table></div><p class="tiny muted">Generated ' + esc((REPORT.generated || '').slice(0, 10)) + ' with the same engine (8 threads, seeded). ± = 95% confidence interval: jackpots make RTP noisy even over 10M spins. <b>Modeled to match observed play, not the manufacturer\'s par sheet.</b></p>' +
    '<h3>Run it yourself</h3><div class="row"><select id="mcN" aria-label="Spins"><option value="100000">100k spins</option><option value="1000000" selected>1M spins</option><option value="10000000">10M spins</option></select><button class="btn primary" id="mcGo">Run Monte Carlo</button></div><div id="mcOut" class="mcout" aria-live="polite"></div>' +
    '<h3>Every number, confirmed or estimated</h3>' + provenance(c);
  bindToggle(el, () => renderMath(el)); bindSelects(el, () => renderMath(el));
  $('#mcGo', el).onclick = async () => {
    const n = +$('#mcN', el).value; const out = $('#mcOut', el); const btn = $('#mcGo', el);
    if (btn.dataset.run) { cancelAll(); btn.textContent = 'Run Monte Carlo'; delete btn.dataset.run; out.innerHTML += '<p>Cancelled.</p>'; return; }
    btn.dataset.run = 1; btn.textContent = 'Cancel'; out.innerHTML = '<div class="bar"><i style="width:0"></i></div><p class="small">Running in a Web Worker…</p>';
    try {
      const res = await runJob({ type: 'mc', id, key: S.rtp[id], n, seed: 'user-' + Date.now() }, (p) => { const b = out.querySelector('.bar i'); if (b) b.style.width = (100 * p.done / p.n).toFixed(1) + '%'; const s = out.querySelector('p'); if (s) s.textContent = p.done.toLocaleString() + ' spins · RTP so far ' + pct(p.partial.rtp, 2) + ' · ' + (p.done / (p.ms / 1000) / 1000).toFixed(0) + 'k spins/s'; });
      out.innerHTML = '<div class="cards">' + stat('Simulated RTP', pct(res.rtp, 2), '±' + (100 * res.ci95).toFixed(2) + ' (95%) vs target ' + pct(rtp, 1)) + stat('Hit frequency', pct(res.hit, 2), '') + stat('Free spins', oneIn(res.freeEvery), '') + stat('Wheel', oneIn(res.wheelEvery), '') + stat('Volatility', res.volatility, 'SD ' + res.sd.toFixed(2) + '×') + stat('Biggest win', res.max.toFixed(0) + '× bet', money(res.max * bet)) + '</div>';
    } catch (e) { out.innerHTML = '<p>' + esc(e.message) + '</p>'; }
    btn.textContent = 'Run Monte Carlo'; delete btn.dataset.run;
  };
}
const stat = (k, v, sub) => '<div class="stat"><small>' + esc(k) + '</small><b>' + v + '</b><span>' + sub + '</span></div>';
function provenance(c) {
  const rows = [];
  const add = (name, x, show) => { if (!x || !x.s) return; rows.push('<tr><td>' + esc(name) + '</td><td>' + esc(show !== undefined ? show : fmt(x.v)) + '</td><td>' + tag(x) + '</td><td class="tiny">' + esc(x.note || '') + (x.src && SOURCES[x.src] ? ' <a href="' + SOURCES[x.src].url + '" target="_blank" rel="noopener">source</a>' : '') + '</td></tr>'); };
  add('Cabinet', c.cabinet); add('Layout', c.layout); add('Base bet (credits)', c.baseBetCredits);
  c.pays.forEach((p, i) => add('Pay ' + (p.note || i).toString().split(' ')[0] + ' (3/4/5, × bet)', p, p.v.map((x) => x.toFixed(3)).join(' / ')));
  add('Wild reels', c.wildReels); for (const k in c.rules) add(k, c.rules[k]); for (const k in c.jackpots) add('Jackpot ' + k + ' (× bet)', c.jackpots[k]);
  for (const t of ['straw', 'stick', 'brick']) add('House ' + t, c.houses[t], val(c.houses[t]).map((e) => e[0]).join(', '));
  add('Wheel wedges', c.wheel.slots, val(c.wheel.slots).map((s) => s.label).join(', ')); if (c.wheel.upgrade && c.wheel.upgrade.s) add('Wheel upgrades', c.wheel.upgrade, Object.entries(val(c.wheel.upgrade)).map(([a, b]) => a + '→' + b).join(', '));
  if (c.wheelSymbol) { add('Wheel symbol reels', c.wheelSymbol.reels); add('Wheel-upgrade persistence', c.wheelSymbol.persistence); }
  add('Mega Hat sizes', c.megaHat.sizes, val(c.megaHat.sizes).map((s) => s.rows + 'x' + s.cols).join(', ')); add('Mansion start', c.mansion.start); add('Mystery symbols', c.mystery, val(c.mystery).map((e) => e[0]).join(', '));
  add('Reel strips', c.strips, 'modeled'); c.rtpSettings.forEach((s) => add('RTP setting ' + s.key, s.rtp, pct(val(s.rtp), 1)));
  c.denoms.forEach((d) => add('Bets at ' + denomLabel(d.d), d.bets, val(d.bets).map((b) => '$' + b.toFixed(2)).join(' ')));
  for (const k in c.targets) add('Target ' + k, c.targets[k], k === 'hit' ? pct(val(c.targets[k]), 2) : '1 in ' + Math.round(1 / val(c.targets[k])));
  add('Persistence', c.persistence, '');
  return '<div class="tablewrap prov"><table><tr><th>Item</th><th>Value</th><th>Status</th><th>Note / source</th></tr>' + rows.join('') + '</table></div>';
}
const fmt = (v) => (Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v));

/* ------------------------------- PLAN ---------------------------------- */
const RISK = { low: { label: 'Low: I want to last', need: 0.8 }, med: { label: 'Medium', need: 0.6 }, high: { label: 'High: chase bonuses', need: 0.35 } };
export function renderPlan(el) {
  const id = S.machine, c = cfg();
  el.innerHTML = '<h2>Bankroll & session planner</h2>' + machineToggle(id) + rtpSelect(id) +
    '<div class="grid2"><label class="field">Bankroll $ <input id="pBank" type="number" inputmode="decimal" value="' + plan.bankroll + '"></label><label class="field">Time on device (h) <input id="pHours" type="number" inputmode="decimal" step="0.5" value="' + plan.hours + '"></label></div>' +
    '<label class="field">Risk tolerance <select id="pRisk">' + Object.entries(RISK).map(([k, v]) => '<option value="' + k + '"' + (plan.risk === k ? ' selected' : '') + '>' + v.label + ' (needs ≥' + pct(v.need, 0) + ' chance to last)</option>').join('') + '</select></label>' +
    '<div class="grid2"><label class="field">Win limit $ (stop when up) <input id="pWin" type="number" inputmode="decimal" value="' + (plan.stopWin || '') + '" placeholder="e.g. ' + Math.round(plan.bankroll * 0.5) + '"></label><label class="field">Loss limit $ <input id="pLoss" type="number" inputmode="decimal" value="' + (plan.stopLoss || '') + '" placeholder="e.g. ' + plan.bankroll + '"></label></div>' +
    '<button class="btn primary wide" id="pGo">Simulate my session</button><div id="pOut" aria-live="polite"></div>' +
    '<p class="tiny muted">Uses ' + SPH + ' spins per hour, the selected RTP model and 600 simulated sessions per bet level in a Web Worker. Planning cannot change the house edge. It only changes how long your money lasts and how big the swings are.</p>';
  bindToggle(el, () => renderPlan(el)); bindSelects(el, () => renderPlan(el));
  const readForm = () => ({ ...plan, bankroll: +$('#pBank', el).value || 100, hours: +$('#pHours', el).value || 1, risk: $('#pRisk', el).value, stopWin: +$('#pWin', el).value || 0, stopLoss: +$('#pLoss', el).value || 0 });
  if (plan.rec && plan.rec.machine === id && plan.rec.rows) showPlan(el, plan, plan.rec);
  $('#pGo', el).onclick = async () => {
    const p = readForm(); const spins = Math.round(p.hours * SPH); const cands = [];
    c.denoms.forEach((d, di) => val(d.bets).forEach((b, bi) => { if (b <= p.bankroll / 4) cands.push({ di, bi, d: d.d, bet: b }); }));
    const use = cands.sort((a, b) => a.bet - b.bet).filter((x, i, a) => i === 0 || x.bet !== a[i - 1].bet).slice(0, 10);
    const out = $('#pOut', el); if (!use.length) { out.innerHTML = '<p class="warn">Your bankroll is too small for even the minimum bet (' + money(val(c.denoms[0].bets)[0]) + ') to last. You would need at least ' + money(val(c.denoms[0].bets)[0] * 4) + '.</p>'; return; }
    out.innerHTML = '<div class="bar"><i style="width:0"></i></div><p class="small">Simulating ' + use.length + ' bet levels × 600 sessions × ' + spins + ' spins…</p>';
    try {
      const rows = await runJob({ type: 'plan', id, key: S.rtp[id], cands: use, bankroll: p.bankroll, spins, sessions: 600, stopWin: p.stopWin, stopLoss: p.stopLoss }, (q) => { const b = out.querySelector('.bar i'); if (b) b.style.width = (100 * q.done / q.n) + '%'; });
      const need = RISK[p.risk].need; let pick = null; for (const r of rows) if (r.survive >= need) pick = r; const rec = { machine: id, rtpKey: S.rtp[id], rows, pick: pick || rows[0], met: !!pick, spins, bet: (pick || rows[0]).bet, di: (pick || rows[0]).di, bi: (pick || rows[0]).bi };
      setPlan({ ...p, rec }); showPlan(el, { ...p, rec }, rec);
    } catch (e) { out.innerHTML = '<p>' + esc(e.message) + '</p>'; }
  };
}
function showPlan(el, p, rec) {
  const out = $('#pOut', el); const k = rec.pick; const edge = 1 - val(CFG[rec.machine].rtpSettings.find((s) => s.key === rec.rtpKey).rtp);
  const hist = k.hist; const maxC = Math.max(...hist.counts);
  out.innerHTML = '<div class="rec ' + (rec.met ? 'ok' : 'warn') + '"><b>' + (rec.met ? 'Recommended: ' + denomLabel(k.d) + ' at ' + money(k.bet) + ' per spin' : 'Even the minimum bet (' + money(k.bet) + ') falls short of your risk target') + '</b>' +
    '<span>Chance to last ' + p.hours + ' h (' + rec.spins + ' spins): <b>' + pct(k.survive, 0) + '</b> · chance of ≥1 bonus: <b>' + pct(k.bonus, 0) + '</b></span>' +
    '<span>Expected loss: <b>' + money(edge * k.bet * k.avgSpins, 0) + '</b> (house edge × the spins you actually get to play). Median result ' + signed(k.median) + ', 10th–90th percentile ' + signed(k.p10) + ' to ' + signed(k.p90) + '.</span>' +
    (rec.met ? '' : '<span>To reach your target, play fewer hours, bring a bigger bankroll, or accept higher risk. At ' + money(k.bet) + ' your money lasts about ' + Math.round(k.avgSpins) + ' spins on average.</span>') + '</div>' +
    '<h3>Distribution of session results at ' + money(k.bet) + '</h3><div class="histo" role="img" aria-label="Histogram of simulated session results">' + hist.counts.map((cnt, i) => { const lo = hist.lo + i * hist.w; return '<div class="hb' + (lo + hist.w <= 0 ? ' neg' : '') + '" style="height:' + (100 * cnt / maxC).toFixed(0) + '%" title="' + money(lo, 0) + ' to ' + money(lo + hist.w, 0) + ': ' + cnt + '"></div>'; }).join('') + '</div><div class="histo-ax"><span>' + signed(hist.lo) + '</span><span>$0</span><span>' + signed(hist.hi) + '+</span></div>' +
    '<div class="tablewrap"><table><tr><th>Bet</th><th>Lasts</th><th>Bonus</th><th>Median</th><th>10%–90%</th><th>Exp. loss</th></tr>' + rec.rows.map((r) => '<tr' + (r === k || (r.bet === k.bet) ? ' class="sel"' : '') + '><td>' + denomLabel(r.d) + ' ' + money(r.bet) + '</td><td>' + pct(r.survive, 0) + '</td><td>' + pct(r.bonus, 0) + '</td><td>' + signed(r.median) + '</td><td class="tiny">' + money(r.p10, 0) + '…' + money(r.p90, 0) + '</td><td>' + money(edge * r.bet * r.avgSpins, 0) + '</td></tr>').join('') + '</table></div>' +
    '<div class="row"><button class="btn primary" id="pUse">Use this plan & play</button>' + (p.active ? '<button class="btn ghost" id="pOff">Turn plan off</button>' : '') + '</div>' +
    (p.active ? '<p class="small">Plan is active: limits ' + (p.stopWin ? 'win ' + money(p.stopWin) : 'no win limit') + ' · ' + (p.stopLoss ? 'loss ' + money(p.stopLoss) : 'no loss limit') + ' · ' + p.hours + ' h. You\'ll get an alert at each.</p>' : '');
  $('#pUse', out).onclick = () => { const cur = { ...plan, active: true }; setPlan(cur); S.denom[rec.machine] = rec.di; S.betIdx[rec.machine] = rec.bi; S.machine = rec.machine; save(); toast('Plan active. Limits will alert you.'); go('play'); };
  const off = $('#pOff', out); if (off) off.onclick = () => { setPlan({ ...plan, active: false }); renderPlan(el); };
}

/* ------------------------------- SCOUT --------------------------------- */
let featCache = {};
export function renderScout(el) {
  const id = S.machine, c = cfg(), m = machine(), r = report(); const bet = curBet();
  let html = '<h2>Reading a machine someone left</h2>' + machineToggle(id) + '<div class="flag">⚠️ Estimates. Persistent-state value here is modeled only as far as public sources support. It never makes the game beatable in the long run.</div>';
  html += '<h3>What carries over on ' + esc(c.name) + '?</h3><p>' + esc(val(c.persistence)) + ' ' + tag(c.persistence) + '</p>';
  html += '<p class="small">Where this comes from: the official help screen says frames are held only "for the remainder of the feature" (<a href="' + SOURCES.alcHelpMore.url + '" target="_blank" rel="noopener">source</a>). The franchise\'s known board-persistence cabinet is <i>Huff N\' Puff: We\'ve Had Enuff</i> (houses with spin counters, a different game), and Lost Cabin\'s review found no other documented player-to-player state except progressive meters (<a href="' + SOURCES.lostCabin.url + '" target="_blank" rel="noopener">source</a>). If you see houses or frames on an idle More Puff or Lots of Puff, it is a feature animation or attract mode, not banked value.</p>';
  if (m.hasWheelSym) html += '<h3>Wheel upgrades (Lots of Puff)</h3><p class="small">Wheel symbols on reels 2 & 4 upgrade wedges (Mini→Minor→Major→Grand→Super, Mega Hat→Super Mega Hat, Mansion→Super Mansion). They must carry from spin to spin. Whether they stay for the next player, and whether each bet level keeps its own set, is <b>not published</b>. This model assumes they are kept per bet level until the next wheel spin.</p><p class="small">Tap wedges to match what you see:</p><div id="scWheel" class="sc-wheel"></div><div class="row"><label class="field">Spins you\'d play <input id="scK" type="number" inputmode="numeric" value="200"></label><button class="btn ghost" id="scMine">Use my simulator wheel</button></div><div id="scOut" aria-live="polite"></div>';
  html += '<h3>Progressive meters (land cabinets)</h3><p class="small">The only state that does outlive a player is a progressive jackpot meter. ' + (id === 'lots' ? 'Land Lots of Puff: Major resets at $1,000, top award at $7,500 (GGB). ' : 'Land More Puff progressive resets are not published. ') + 'A higher meter adds RTP in proportion to how often you hit it, and these hit very rarely.</p>' +
    '<div class="grid2"><label class="field">Jackpot <select id="pgK">' + ['MAJOR', 'GRAND'].concat(id === 'lots' ? ['SUPER'] : []).map((k) => '<option>' + k + '</option>').join('') + '</select></label><label class="field">Your bet $ <input id="pgBet" type="number" inputmode="decimal" value="' + bet + '"></label></div><div class="grid2"><label class="field">Reset value $ <input id="pgReset" type="number" inputmode="decimal" value="' + (val(c.jackpots.MAJOR) * bet) + '"></label><label class="field">Meter now $ <input id="pgNow" type="number" inputmode="decimal" value="' + (val(c.jackpots.MAJOR) * bet * 1.5) + '"></label></div><div id="pgOut" class="note"></div>';
  el.innerHTML = html; bindToggle(el, () => renderScout(el));
  // progressive calc
  const pg = () => {
    const k = $('#pgK', el).value; const b = +$('#pgBet', el).value || bet; const reset = +$('#pgReset', el).value; const now = +$('#pgNow', el).value; const rr = report();
    const hits = rr ? (rr.jp[k] || 0) : 0; const p = hits / (rr ? rr.n : 1); const pPer = p || 1 / (rr ? rr.n : 1e7);
    const addRtp = pPer * Math.max(0, now - reset) / b; const edge = 1 - rtpOf(); const breakeven = reset + edge * b / pPer;
    $('#pgOut', el).innerHTML = 'Model odds of ' + k + ': ' + (hits ? '1 in ' + Math.round(1 / p).toLocaleString() + ' spins' : 'fewer than 1 in ' + (rr ? rr.n.toLocaleString() : '10M') + ' spins (not seen in 10M)') + '.<br>The meter being ' + money(Math.max(0, now - reset), 0) + ' above reset adds about <b>' + pct(addRtp, 3) + '</b> RTP. The house edge is ' + pct(edge, 1) + '.<br>Break-even meter (RTP 100%): about <b>' + money(breakeven, 0) + '</b>' + (breakeven > reset * 20 ? ' (unrealistic, so this meter never makes the game a good bet)' : '') + '. <span class="tag estimated">estimate</span>';
  };
  ['pgK', 'pgBet', 'pgReset', 'pgNow'].forEach((x) => $('#' + x, el).addEventListener('input', pg));
  $('#pgK', el).addEventListener('change', () => { const k = $('#pgK', el).value; $('#pgReset', el).value = val(c.jackpots[k]) * (+$('#pgBet', el).value || bet); $('#pgNow', el).value = Math.round(val(c.jackpots[k]) * (+$('#pgBet', el).value || bet) * 1.2); pg(); });
  pg();
  if (m.hasWheelSym) {
    let up = new Array(m.wheel.slots.length).fill(0);
    const draw = () => { const slots = wheelSlots(m, up); $('#scWheel', el).innerHTML = '<div class="wheel-small">' + wheelSvg(slots) + '</div><div class="wedges">' + m.wheel.slots.map((s, i) => '<button class="btn wedge' + (up[i] ? ' on' : '') + '" data-w="' + i + '"' + (m.wheel.upgrade[s.label] ? '' : ' disabled') + ' aria-pressed="' + !!up[i] + '">' + esc(slots[i].label.replace('SUPER_', 'Super ')) + '</button>').join('') + '</div>'; $$('[data-w]', el).forEach((b) => b.onclick = () => { up[+b.dataset.w] ^= 1; draw(); calc(); }); };
    const calc = async () => {
      const out = $('#scOut', el); const key = id + S.rtp[id];
      if (!featCache[key]) { out.innerHTML = '<p class="small">Estimating feature values in the worker…</p>'; featCache[key] = await runJob({ type: 'feat', id, key: S.rtp[id], n: 6000 }); }
      const fv = featCache[key]; const ev = (u) => { const sl = wheelSlots(m, u); let e = 0; sl.forEach((s) => { e += s.w * (m.jackpots[s.label] !== undefined ? m.jackpots[s.label] : fv[s.label] || 0); }); return e / m.wheelTotal; };
      const e0 = ev(new Array(up.length).fill(0)), e1 = ev(up); const K = +$('#scK', el).value || 200; const pW = 1 / (report().wheelEvery || 450); const pIn = 1 - Math.pow(1 - pW, K); const edge = 1 - rtpOf();
      const gain = pIn * (e1 - e0); const cost = edge * K; const b = curBet();
      out.innerHTML = '<div class="cards">' + stat('Next wheel EV now', e1.toFixed(1) + '× bet', money(e1 * b)) + stat('Fresh wheel EV', e0.toFixed(1) + '× bet', money(e0 * b)) + stat('Chance wheel hits in ' + K + ' spins', pct(pIn, 0), 'wheel ≈ ' + oneIn(1 / pW)) + stat('Value of the upgrades', '+' + money(gain * b), 'expected, over ' + K + ' spins') + stat('House edge on ' + K + ' spins', '−' + money(cost * b), 'expected') + stat('Net', signed((gain - cost) * b), (gain > cost ? 'estimate says the upgrades cover the edge for this short play (if they really carry over)' : 'still a losing bet on average')) + '</div><p class="tiny muted">Estimate: feature values come from simulating each wheel feature 6,000 times in this model; the upgrade persistence rule itself is unconfirmed.</p>';
    };
    $('#scMine', el).onclick = () => { const k = S.denom[id] + ':' + S.betIdx[id]; up = ((MS[id].up || {})[k] || up).slice(); draw(); calc(); };
    $('#scK', el).addEventListener('input', calc); draw(); calc();
  }
}

/* -------------------------------- LOG ---------------------------------- */
export function renderLog(el) {
  const log = store.get('log'); const dd = new Date(); const today = dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0') + '-' + String(dd.getDate()).padStart(2, '0');
  const entryHtml = (e, i) => { const c = CFG[e.machine]; const coinIn = e.bet * e.spins; const net = e.cashOut - e.cashIn; const rtp = e.rtp || 0.9; const exp = -(1 - rtp) * coinIn; const rr = report(e.machine, String(Math.round(rtp * 1000) / 10).replace(/\.0$/, '')) || report(e.machine, '90'); const expB = rr ? e.spins / rr.bonusEvery : 0; const sdNet = rr ? rr.sd * e.bet * Math.sqrt(e.spins) : 0; const z = sdNet ? (net - exp) / sdNet : 0;
    return '<div class="logrow"><div><b>' + esc(e.date) + ' · ' + esc(c ? c.short : e.machine) + '</b> <span class="muted small">' + esc(e.location) + '</span></div><div class="small">' + e.spins + ' spins × ' + money(e.bet) + ' = ' + money(coinIn) + ' coin-in · bonuses ' + e.bonuses + ' (exp ' + expB.toFixed(1) + ')</div><div class="small">Result <b class="' + (net >= 0 ? 'pos' : 'neg') + '">' + signed(net) + '</b> vs expected ' + signed(exp) + ' at ' + pct(rtp, 0) + ' → ' + esc(luckWords(z)) + '</div>' + (e.notes ? '<div class="tiny muted">' + esc(e.notes) + '</div>' : '') + '<button class="btn ghost tiny-btn" data-del="' + i + '" aria-label="Delete entry">Delete</button></div>'; };
  const tot = log.entries.reduce((a, e) => { a.coin += e.bet * e.spins; a.net += e.cashOut - e.cashIn; a.exp += -(1 - (e.rtp || 0.9)) * e.bet * e.spins; a.spins += +e.spins; return a; }, { coin: 0, net: 0, exp: 0, spins: 0 });
  el.innerHTML = '<h2>Real casino log</h2><p class="small muted">Quick-log a real session to compare it with what the math expects. Saved on this phone only.</p>' +
    '<form id="lf" class="logform"><div class="grid2"><label class="field">Date <input name="date" type="date" value="' + today + '"></label><label class="field">Location <input name="location" value="' + esc(DEFAULT_LOCATION) + '"></label></div>' +
    '<div class="grid2"><label class="field">Machine <select name="machine"><option value="more">Huff N\' More Puff</option><option value="lots">Huff N\' Lots of Puff</option></select></label><label class="field">Assumed RTP <select name="rtp"><option value="0.88">88%</option><option value="0.9" selected>90%</option><option value="0.92">92%</option><option value="0.94">94%</option></select></label></div>' +
    '<div class="grid3"><label class="field">Bet/spin $ <input name="bet" type="number" inputmode="decimal" step="0.01" value="0.75" required></label><label class="field">Spins <input name="spins" type="number" inputmode="numeric" value="300" required></label><label class="field">Bonuses <input name="bonuses" type="number" inputmode="numeric" value="0"></label></div>' +
    '<div class="grid2"><label class="field">Cash in $ <input name="cashIn" type="number" inputmode="decimal" value="100" required></label><label class="field">Cash out $ <input name="cashOut" type="number" inputmode="decimal" value="0" required></label></div>' +
    '<label class="field">Notes <input name="notes" placeholder="biggest win, bonus types, wheel state…"></label><button class="btn primary wide" type="submit">Save real session</button></form>' +
    (log.entries.length ? '<div class="note">Totals: ' + log.entries.length + ' sessions · ' + tot.spins.toLocaleString() + ' spins · coin-in ' + money(tot.coin) + ' · actual ' + signed(tot.net) + ' vs expected ' + signed(tot.exp) + '</div>' : '') +
    '<div id="logList">' + log.entries.map(entryHtml).join('') + '</div>' + (log.entries.length ? '<button class="btn ghost" id="csv">Export CSV</button>' : '') +
    '<h2>Simulator stats</h2>' + ['more', 'lots'].map((id) => { const s = stats[id] || emptyMachineStats(); const net = s.won - s.coinIn; return '<div class="statblock"><b>' + esc(CFG[id].name) + '</b><div class="cards">' + stat('Spins', s.spins.toLocaleString(), s.sessions + ' sessions') + stat('Coin-in', money(s.coinIn), '') + stat('Actual', signed(net), 'vs expected ' + signed(-s.expLoss)) + stat('Bonuses', s.bonuses + '', 'vs ' + s.expBonuses.toFixed(1) + ' expected') + stat('Biggest win', money(s.biggest), '') + stat('Plans kept', s.plansMade ? s.plansKept + ' of ' + s.plansMade : '—', '') + '</div></div>'; }).join('') +
    '<h3>Recent simulator sessions</h3>' + (hist.sessions.length ? hist.sessions.slice(0, 15).map((r, i) => '<button class="btn ghost histrow" data-h="' + i + '">' + new Date(r.start).toLocaleDateString() + ' · ' + esc(CFG[r.machine].short) + ' · ' + r.spins + ' spins · <b class="' + (r.net >= 0 ? 'pos' : 'neg') + '">' + signed(r.net) + '</b> (exp ' + signed(r.expected) + ')' + (r.plan ? (r.kept ? ' ✅' : ' ❌') : '') + '</button>').join('') : '<p class="muted small">No completed sessions yet. Play, then tap "End session".</p>');
  $('#lf', el).onsubmit = (ev) => { ev.preventDefault(); const f = new FormData(ev.target); const e = { date: f.get('date'), location: f.get('location') || DEFAULT_LOCATION, machine: f.get('machine'), rtp: +f.get('rtp'), bet: +f.get('bet'), spins: +f.get('spins'), bonuses: +f.get('bonuses') || 0, cashIn: +f.get('cashIn'), cashOut: +f.get('cashOut'), notes: f.get('notes') || '' }; if (!(e.bet > 0 && e.spins > 0)) { toast('Enter bet and spins'); return; } log.entries.unshift(e); store.set('log', log); toast('Saved'); renderLog(el); };
  $$('[data-del]', el).forEach((b) => b.onclick = async () => { if (await modal('Delete entry?', '<p>This removes the logged session from this phone.</p>', [{ label: 'Delete', value: true, cls: 'danger' }, { label: 'Cancel', value: false, cls: 'ghost' }])) { log.entries.splice(+b.dataset.del, 1); store.set('log', log); renderLog(el); } });
  $$('[data-h]', el).forEach((b) => b.onclick = () => showReview(hist.sessions[+b.dataset.h]));
  const csv = $('#csv', el); if (csv) csv.onclick = () => { const head = 'date,location,machine,bet,spins,bonuses,cash_in,cash_out,assumed_rtp,notes'; const rows = log.entries.map((e) => [e.date, e.location, e.machine, e.bet, e.spins, e.bonuses, e.cashIn, e.cashOut, e.rtp, e.notes].map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')); const a = h('a', { href: URL.createObjectURL(new Blob([head + '\n' + rows.join('\n')], { type: 'text/csv' })), download: 'huff-puff-log.csv' }); document.body.appendChild(a); a.click(); a.remove(); };
}

/* ------------------------------- LEARN --------------------------------- */
export function renderLearn(el) {
  el.innerHTML = '<h2>Learn</h2>' + LESSONS.map((l, i) => '<details class="lesson"' + (i === 0 ? ' open' : '') + '><summary>' + esc(l.title) + '</summary><div>' + l.html(CFG, report) + '</div></details>').join('');
}

/* ------------------------------- ABOUT --------------------------------- */
export function renderAbout(el) {
  const counts = (c) => { let conf = 0, est = 0; const walk = (x) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if ('s' in x && 'v' in x) { x.s === 'confirmed' ? conf++ : est++; } else Object.values(x).forEach(walk); } }; walk(c); return { conf, est }; };
  const A = artData();
  el.innerHTML = '<h2>About</h2><p>A play-money simulator and strategy trainer for two Light & Wonder machines, <b>Huff N\' More Puff</b> and <b>Huff N\' Lots of Puff</b>. It shows what each one really costs to play, helps you pick bets that fit your bankroll, and is honest about what is known and what is modeled.</p>' +
    '<div class="flag"><b>Honesty notes.</b> Real par sheets (reel strips and weights) are confidential. Rules, symbols, features, house-prize ranges, jackpot multiples, denominations and RTP ranges come from the sources below; reel strips, wheel odds and prize weights are <b>modeled to match observed play, not the manufacturer\'s par sheet</b>. No strategy beats a slot\'s house edge in the long run: not timing, stopping the reels, bet patterns or "due" machines.</div>' +
    '<h3>Confirmed vs estimated</h3><ul>' + ['more', 'lots'].map((id) => { const k = counts(CFG[id]); return '<li><b>' + esc(CFG[id].name) + '</b>: ' + k.conf + ' config items confirmed from sources, ' + k.est + ' estimated. Full list: Math tab → "Every number".</li>'; }).join('') + '</ul>' +
    '<p class="small">Two different games share the name <i>Huff N\' Lots of Puff</i>. The online build is a Super Wheel game with published rules, which is what this models. The land build at casinos such as Red Hawk also has three "pots" (Multi Hat, Unlock Palace, Mega Hat) and diamond "Palace" houses, and those rules are not published. Land figures that <i>are</i> published (denominations, max bets, 86.5–94% RTP range, 23.31% hit frequency, $1,000 / $7,500 progressive resets) are used.</p>' +
    '<h3>Sources</h3><ol class="sources">' + Object.entries(SOURCES).map(([k, s]) => '<li><a href="' + s.url + '" target="_blank" rel="noopener">' + esc(s.title) + '</a> <span class="tag">' + s.kind + '</span> <code>' + k + '</code><br><span class="tiny muted">' + esc(s.note) + '</span></li>').join('') + '</ol>' +
    '<h3>Artwork</h3><p class="small">' + (A ? 'Official Huff N\' Puff marketing images (logos/key art) are from Light & Wonder\'s iGaming product pages: <a href="https://igaming.lnw.com/games/huff-n-more-puff/" target="_blank" rel="noopener">Huff N More Puff</a>, <a href="https://igaming.lnw.com/games/huff-n-lots-of-puff/" target="_blank" rel="noopener">Huff N Lots of Puff</a>. <b>Artwork © Light & Wonder, Inc.</b> Huff N\' Puff and related names are trademarks of Light & Wonder. This app is not affiliated with or endorsed by Light & Wonder. Reel symbols, houses and wheel are original drawings.' : 'This build contains no Light & Wonder images: all art is original look-alike drawing.') + '</p>' +
    '<h3>Responsible gaming</h3><div class="rgbox"><p>If gambling stops being fun, help is free and confidential, 24/7: <a class="btn primary" href="tel:18004262537">Call 1-800-GAMBLER</a></p><p class="small">You can also text 800GAM or chat at <a href="https://www.ncpgambling.org/help-treatment/" target="_blank" rel="noopener">ncpgambling.org</a>. California: <a href="https://www.cdph.ca.gov/Programs/CCDPHP/DCDIC/SACB/Pages/OfficeofProblemGambling.aspx" target="_blank" rel="noopener">Office of Problem Gambling</a>. The session timer and net result stay on screen at all times.</p></div>' +
    '<h3>Settings</h3>' +
    '<div class="row"><span>Text size</span><button class="btn sq" id="tsDn" aria-label="Smaller text">A−</button><b>' + Math.round(S.textScale * 100) + '%</b><button class="btn sq" id="tsUp" aria-label="Larger text">A+</button></div>' +
    '<label class="check"><input type="checkbox" id="hc"' + (S.contrast ? ' checked' : '') + '> High contrast</label>' +
    (A ? '<label class="check"><input type="checkbox" id="artSw"' + (artMode() === 'official' ? ' checked' : '') + '> Use official Light & Wonder artwork (off = original look-alike art)</label>' : '') +
    '<label class="field">RNG seed (for replay/audit) <input id="seed" value="' + esc(S.seed || '') + '"></label><div class="row"><button class="btn ghost" id="seedSet">Apply seed</button><button class="btn ghost" id="refill">Add ' + money(START_BANKROLL) + ' play money</button></div>' +
    '<button class="btn danger" id="reset">Reset all data</button><p class="tiny muted">Version ' + esc(BUILD) + ' · data stays on this device (localStorage) · no tracking, no accounts · play money only.</p>';
  $('#tsUp', el).onclick = () => { S.textScale = Math.min(1.5, +(S.textScale + 0.1).toFixed(2)); save(); applyA11y(); renderAbout(el); };
  $('#tsDn', el).onclick = () => { S.textScale = Math.max(0.85, +(S.textScale - 0.1).toFixed(2)); save(); applyA11y(); renderAbout(el); };
  $('#hc', el).onchange = (e) => { S.contrast = e.target.checked; save(); applyA11y(); };
  const as = $('#artSw', el); if (as) as.onchange = (e) => { S.art = e.target.checked ? 'official' : 'original'; save(); toast('Art: ' + S.art); };
  $('#seedSet', el).onclick = () => { reseed($('#seed', el).value.trim() || ('hp-' + Date.now().toString(36))); toast('Seed applied'); };
  $('#refill', el).onclick = () => { W.balance += START_BANKROLL; W.refills++; save(); tick(); toast('Play money added'); };
  $('#reset', el).onclick = async () => { if (await modal('Reset everything?', '<p>Deletes settings, stats, plans, history and your real-casino log from this phone.</p>', [{ label: 'Reset', value: true, cls: 'danger' }, { label: 'Cancel', value: false, cls: 'ghost' }])) { store.resetAll(); location.reload(); } };
}
