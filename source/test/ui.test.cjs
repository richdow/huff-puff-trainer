/* Playwright UI test (iPhone portrait 390x844 and landscape 844x390).
 * Fails on any console error/warning or page error, and on any visible
 * control smaller than 44x44 CSS px. Produces the screenshots in shots/.
 * Run: node test/ui.test.cjs            (serves ./site on a local port)
 *      URL=https://richdow.github.io/huff-puff-trainer/ node test/ui.test.cjs   (live) */
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const OUT = process.env.OUT || path.join(__dirname, '../shots'); fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0; const check = (c, msg) => { if (!c) { failures++; console.log('FAIL', msg); } else console.log('ok  ', msg); };
const TAG = process.env.TAG || '';
function serve() { return new Promise((res) => { const root = path.join(__dirname, '../site'); const s = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); }); s.listen(0, () => res(s)); }); }
async function newPage(b, vw, vh, errs, tag, init) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(tag + ' ' + m.type() + ': ' + m.text()); });
  p.on('pageerror', (e) => errs.push(tag + ' pageerror: ' + e.message));
  return p;
}
async function targets(p, where) {
  const small = await p.evaluate(() => { const out = []; document.querySelectorAll('button, select, input:not([type=hidden]), summary, a.btn').forEach((e) => { const r = e.getBoundingClientRect(); const st = getComputedStyle(e); if (!r.width || !r.height || st.visibility === 'hidden' || e.closest('.screen:not(.on)')) return; if (e.type === 'checkbox') { const l = e.closest('label'); if (l) { const lr = l.getBoundingClientRect(); if (lr.height >= 44) return; } } if (r.width < 43.5 || r.height < 43.5) out.push((e.id || e.textContent.trim().slice(0, 20) || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return out; });
  check(small.length === 0, 'touch targets >= 44pt on ' + where + (small.length ? ': ' + small.join(', ') : ''));
}
const seedInit = (seed, machine) => 'try{localStorage.setItem("hpt.settings.v1", JSON.stringify({machine:"' + machine + '", seed:"' + seed + '", rtp:{more:"90",lots:"90"}, denom:{more:0,lots:0}, betIdx:{more:0,lots:0}, fast:false, textScale:1}))}catch(e){}';

(async () => {
  let server = null; let URL = process.env.URL; if (!URL) { server = await serve(); URL = 'http://127.0.0.1:' + server.address().port + '/'; }
  const b = await chromium.launch(); const errs = [];
  const shot = (p, n) => p.screenshot({ path: path.join(OUT, TAG + n) });
  // ---------- portrait, More Puff ----------
  let p = await newPage(b, 390, 844, errs, 'portrait', seedInit('t42', 'more'));
  await p.goto(URL, { waitUntil: 'load' }); await sleep(600);
  check(await p.locator('.title-card').count() === 2, 'title screen shows both machines');
  const imgs = await p.locator('.title-card img.keyart').count(); check(imgs === 2 || (await p.locator('.keyart.orig').count()) === 2, 'title art present (' + (imgs ? 'official' : 'original') + ')');
  check((await p.locator('.credit').textContent()).includes('Light & Wonder'), 'artwork credit visible');
  await shot(p, 'hp-1-title.png'); await targets(p, 'title');
  await p.locator('[data-pick="more"]').click(); await sleep(400);
  check(await p.locator('#reels .cell').count() === 15, 'More Puff: 5x3 reels');
  check(await p.locator('.meter').count() === 4, 'More Puff: 4 jackpot meters');
  await targets(p, 'play');
  // spin until a base win shows (seed t42: spin 1 is a base win, spin 6 free spins)
  let won = false; for (let i = 0; i < 5; i++) { await p.locator('#spinBtn').click(); await p.waitForFunction(() => !window.__hpt || !document.querySelector('#spinBtn.spinning'), null, { timeout: 30000 }); await sleep(250); const t = await p.locator('#msg').textContent(); if (!won && /WIN/.test(t)) { won = true; await shot(p, 'hp-2-spin-win.png'); } }
  check(won, 'a spin produced a visible win');
  check(/\d:\d\d:\d\d/.test(await p.locator('#sTimer').textContent()), 'session timer running');
  check(/\$/.test(await p.locator('#sNet').textContent()), 'net result shown');
  await p.locator('#spinBtn').click();
  await p.waitForSelector('.banner', { timeout: 15000 }); await sleep(300); await shot(p, 'hp-3a-bonus-banner.png');
  await p.waitForSelector('#reels .cell.fr', { timeout: 15000 }); await sleep(2500); await shot(p, 'hp-3-bonus-feature.png');
  await p.waitForSelector('#reels .house', { timeout: 60000 }); await sleep(1200); await shot(p, 'hp-3b-bonus-houses.png');
  await p.waitForFunction(() => !document.querySelector('#spinBtn.spinning'), null, { timeout: 60000 }); await sleep(300);
  check(/TOTAL WIN/.test(await p.locator('#msg').textContent()), 'feature paid a total win');
  // paytable
  await p.locator('#infoBtn').click(); await sleep(300); check(await p.locator('.modal table tr').count() >= 12, 'paytable lists 11 symbols'); await shot(p, 'hp-4-paytable.png'); await p.locator('.modal-btns .btn').first().click();
  // end session -> review
  await p.locator('#endBtn').click(); await sleep(300); const rv = await p.locator('.modal').textContent(); check(/Expected/.test(rv) && /Luck/.test(rv), 'session review shows expected vs luck'); await shot(p, 'hp-5-session-review.png'); await p.locator('.modal-btns .btn').first().click();
  // math
  await p.locator('nav.tabs [data-go="math"]').click(); await sleep(400);
  const mt = await p.locator('[data-screen="math"]').textContent(); check(/House edge/.test(mt) && /Expected loss \/ hour/.test(mt) && /Hit frequency/.test(mt) && /Volatility/.test(mt), 'math screen shows edge, loss/hour, hit, volatility');
  check(/confirmed/.test(mt) && /estimated/.test(mt), 'provenance tags shown');
  await shot(p, 'hp-6-math.png'); await targets(p, 'math');
  await p.selectOption('#mcN', '100000'); await p.locator('#mcGo').click(); await p.waitForSelector('#mcOut .cards', { timeout: 60000 }); const mc = await p.locator('#mcOut').textContent(); check(/Simulated RTP/.test(mc), 'in-app Monte Carlo (Web Worker) ran'); await p.locator('#mcOut').scrollIntoViewIfNeeded(); await shot(p, 'hp-6b-montecarlo.png');
  // plan
  await p.locator('nav.tabs [data-go="plan"]').click(); await sleep(300);
  await p.fill('#pBank', '200'); await p.fill('#pHours', '1'); await p.fill('#pLoss', '150'); await p.fill('#pWin', '100'); await p.locator('#pGo').click();
  await p.waitForSelector('.rec', { timeout: 120000 }); const pt = await p.locator('#pOut').textContent(); check(/Chance to last/.test(pt) && /bonus/.test(pt), 'planner shows survival and bonus odds'); check(await p.locator('.histo .hb').count() === 20, 'planner shows outcome distribution'); await p.locator('.rec').scrollIntoViewIfNeeded(); await shot(p, 'hp-7-planner.png'); await targets(p, 'plan');
  await p.locator('#pUse').click(); await sleep(400); check(await p.locator('[data-screen="play"].on').count() === 1, 'plan applied, back to play');
  // log
  await p.locator('nav.tabs [data-go="log"]').click(); await sleep(300);
  check((await p.inputValue('input[name=location]')).includes('Red Hawk'), 'log defaults to Red Hawk Casino');
  await p.fill('input[name=spins]', '420'); await p.fill('input[name=cashOut]', '61'); await p.fill('input[name=bonuses]', '3'); await p.locator('#lf button[type=submit]').click(); await sleep(400);
  check(await p.locator('.logrow').count() === 1, 'real session logged'); await p.locator('.logrow').scrollIntoViewIfNeeded(); await shot(p, 'hp-8-session-log.png'); await targets(p, 'log');
  // learn + about
  await p.locator('nav.tabs [data-go="learn"]').click(); await sleep(300); check(/due/i.test(await p.locator('[data-screen="learn"]').textContent()), 'myth lessons present'); await targets(p, 'learn');
  await p.locator('nav.tabs [data-go="about"]').click(); await sleep(300); const ab = await p.locator('[data-screen="about"]').textContent(); check(/1-800-GAMBLER/.test(ab), 'About has 1-800-GAMBLER'); check(/Artwork © Light & Wonder/.test(ab) || /no Light & Wonder images/.test(ab), 'About has art credit'); check((await p.locator('.sources li').count()) >= 10, 'sources listed'); await shot(p, 'hp-9-about.png'); await targets(p, 'about');
  await p.context().close();
  // ---------- portrait, Lots of Puff: title->play, wheel feature, scout ----------
  p = await newPage(b, 390, 844, errs, 'lots', seedInit('t83', 'lots'));
  await p.goto(URL, { waitUntil: 'load' }); await sleep(500); await p.locator('[data-pick="lots"]').click(); await sleep(400);
  check(await p.locator('.meter').count() === 5, 'Lots: 5 jackpot meters incl. Super'); check(await p.locator('#wheelBar').count() === 1, 'Lots: wheel upgrade bar');
  await shot(p, 'hp-10-lots-title-play.png');
  for (let i = 0; i < 5; i++) { await p.locator('#spinBtn').click(); await p.waitForFunction(() => !document.querySelector('#spinBtn.spinning'), null, { timeout: 30000 }); await sleep(200); }
  await p.locator('#spinBtn').click(); await p.waitForSelector('.wheel-wrap', { timeout: 20000 }); await sleep(3000); await shot(p, 'hp-11-lots-wheel.png'); await p.locator('.modal-btns .btn').first().click();
  await p.waitForSelector('#reels .cell.fr', { timeout: 20000 }); await sleep(2500); await shot(p, 'hp-11b-lots-feature.png');
  await p.waitForFunction(() => !document.querySelector('#spinBtn.spinning'), null, { timeout: 90000 }).catch(() => {}); await sleep(300);
  await p.locator('nav.tabs [data-go="scout"]').click(); await sleep(400); await p.waitForSelector('#scOut .cards', { timeout: 60000 }); await p.locator('[data-w="0"]').click(); await p.locator('[data-w="5"]').click(); await sleep(600);
  check(/Estimates/.test(await p.locator('[data-screen="scout"]').textContent()), 'scout flags estimates'); await shot(p, 'hp-12-scout.png'); await targets(p, 'scout');
  await p.context().close();
  // ---------- landscape ----------
  p = await newPage(b, 844, 390, errs, 'landscape', seedInit('t42', 'more'));
  await p.goto(URL, { waitUntil: 'load' }); await sleep(400); await shot(p, 'hp-13-landscape-title.png'); await p.locator('[data-pick="more"]').click(); await sleep(400);
  const box = await p.locator('#spinBtn').boundingBox(); check(box && box.y + box.height <= 390, 'landscape: spin button visible without scrolling');
  await p.locator('#spinBtn').click(); await p.waitForFunction(() => !document.querySelector('#spinBtn.spinning'), null, { timeout: 30000 }); await sleep(300);
  await shot(p, 'hp-14-landscape-play.png'); await targets(p, 'landscape play');
  await p.locator('nav.tabs [data-go="math"]').click(); await sleep(300); await shot(p, 'hp-15-landscape-math.png');
  await p.context().close(); await b.close(); if (server) server.close();
  check(errs.length === 0, 'no console errors/warnings' + (errs.length ? ':\n  ' + errs.join('\n  ') : ''));
  console.log(failures ? 'FAILED ' + failures : 'ALL UI CHECKS PASSED'); process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
