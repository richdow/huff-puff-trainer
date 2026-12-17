/* Small DOM + formatting helpers shared by the UI modules. */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (v, dp) => { const n = Math.abs(v); const d = dp !== undefined ? dp : n >= 1000 ? 0 : 2; return (v < 0 ? '-$' : '$') + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
export const signed = (v) => (v > 0 ? '+' : '') + money(v);
export const pct = (v, dp = 1) => (100 * v).toFixed(dp) + '%';
export const oneIn = (v) => (isFinite(v) ? '1 in ' + Math.round(v).toLocaleString() : 'never seen');
export const denomLabel = (d) => (d < 1 ? Math.round(d * 100) + '¢' : '$' + d);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function h(tag, attrs = {}, html = '') { const e = document.createElement(tag); for (const k in attrs) { if (k === 'class') e.className = attrs[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } if (html) e.innerHTML = html; return e; }
/** modal dialog; buttons: [{label, cls, value}] -> Promise<value> */
export function modal(title, bodyHtml, buttons = [{ label: 'OK', value: true, cls: 'primary' }], opts = {}) {
  return new Promise((resolve) => {
    const wrap = h('div', { class: 'modal-wrap', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
    wrap.innerHTML = '<div class="modal ' + (opts.cls || '') + '"><h2>' + esc(title) + '</h2><div class="modal-body">' + bodyHtml + '</div><div class="modal-btns"></div></div>';
    const bb = wrap.querySelector('.modal-btns');
    for (const b of buttons) bb.appendChild(h('button', { class: 'btn ' + (b.cls || ''), onclick: () => { const v = typeof b.value === 'function' ? b.value(wrap) : b.value; wrap.remove(); resolve(v); } }, esc(b.label)));
    document.body.appendChild(wrap); if (opts.onOpen) opts.onOpen(wrap);
  });
}
export function toast(msg, ms = 2200) { const t = h('div', { class: 'toast', role: 'status' }, esc(msg)); document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
