/* ==========================================================================
 * SYMBOL ART - original SVG drawings styled after the cabinet (no copied
 * assets): three pigs, tape, toolbox, wolf wild, hard hat, buzz saw, wheel,
 * and card ranks. Frames (straw/stick/brick) and houses also drawn here.
 * ======================================================================== */
const svg = (inner, vb = '0 0 100 100') => '<svg viewBox="' + vb + '" aria-hidden="true">' + inner + '</svg>';
const pig = (hat) => svg(
  '<ellipse cx="50" cy="58" rx="34" ry="31" fill="#f6a5b8" stroke="#b85a74" stroke-width="3"/>' +
  '<path d="M22 36 L18 18 L36 30Z M78 36 L82 18 L64 30Z" fill="#f08ba3" stroke="#b85a74" stroke-width="3"/>' +
  '<ellipse cx="50" cy="66" rx="14" ry="10" fill="#f5879f" stroke="#b85a74" stroke-width="3"/><circle cx="45" cy="66" r="3" fill="#7a2f45"/><circle cx="55" cy="66" r="3" fill="#7a2f45"/>' +
  '<circle cx="38" cy="50" r="4" fill="#222"/><circle cx="62" cy="50" r="4" fill="#222"/>' + hat);
const letter = (t, fill, gem) => svg('<text x="50" y="72" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="' + (t.length > 1 ? 50 : 64) + '" fill="' + fill + '" stroke="#0b2a1a" stroke-width="3" paint-order="stroke">' + t + '</text><path d="M74 18 l8 8 -8 8 -8 -8z" fill="' + gem + '" stroke="#fff" stroke-width="1.5"/>');
export const SYMBOL_SVG = [
  letter('9', '#3fbf7f', '#e0c050'), letter('10', '#3fbf7f', '#5fb0ff'), letter('J', '#2ea86a', '#6a8cff'), letter('Q', '#2ea86a', '#d070ff'), letter('K', '#24945c', '#ff7070'), letter('A', '#24945c', '#ff9adf'),
  svg('<rect x="14" y="40" width="72" height="42" rx="5" fill="#c8893e" stroke="#6b4210" stroke-width="4"/><path d="M34 40 V28 h32 v12" fill="none" stroke="#6b4210" stroke-width="5"/><rect x="14" y="52" width="72" height="6" fill="#8a5a1c"/><path d="M30 34 l6 -16 M62 34 l10 -14" stroke="#9aa" stroke-width="5"/>'),
  svg('<rect x="18" y="26" width="62" height="54" rx="10" fill="#ff8a1f" stroke="#8a3d00" stroke-width="4"/><circle cx="46" cy="53" r="15" fill="#ffd9a8" stroke="#8a3d00" stroke-width="3"/><path d="M78 66 h14 v6 h-14" fill="#f2e05a" stroke="#8a6d00" stroke-width="2"/>'),
  pig('<path d="M24 34 Q50 4 76 34 Z" fill="#3cae4a" stroke="#1d6b26" stroke-width="3"/><rect x="20" y="31" width="60" height="7" rx="3" fill="#2c8c38"/>'),
  pig('<path d="M22 36 Q50 0 78 36 Z" fill="#2f6fe0" stroke="#173f8a" stroke-width="3"/><rect x="16" y="33" width="68" height="7" rx="3" fill="#2457b8"/>'),
  pig('<rect x="34" y="6" width="32" height="24" rx="3" fill="#2b2b3a"/><rect x="24" y="28" width="52" height="6" rx="3" fill="#2b2b3a"/><path d="M40 88 l10 -6 10 6 -10 6z" fill="#d22"/>'),
  svg('<path d="M18 30 L28 6 L42 26 L58 26 L72 6 L82 30 Q92 60 70 82 Q50 96 30 82 Q8 60 18 30Z" fill="#6a5fb0" stroke="#2e2760" stroke-width="3"/><path d="M30 46 l14 6 M70 46 l-14 6" stroke="#fff" stroke-width="5"/><circle cx="38" cy="54" r="4" fill="#5ff"/><circle cx="62" cy="54" r="4" fill="#5ff"/><ellipse cx="50" cy="74" rx="10" ry="7" fill="#222"/><text x="50" y="99" text-anchor="middle" font-size="17" font-weight="900" fill="#ffe14a" stroke="#2e2760" stroke-width="3" paint-order="stroke" font-family="Arial">WILD</text>'),
  svg('<path d="M12 70 Q14 22 50 18 Q86 22 88 70 Z" fill="#ffc21a" stroke="#a36a00" stroke-width="4"/><rect x="6" y="66" width="88" height="12" rx="6" fill="#ffb000" stroke="#a36a00" stroke-width="3"/><path d="M50 18 V66" stroke="#e8a000" stroke-width="7"/><circle cx="50" cy="48" r="10" fill="#a36a00"/>'),
  svg('<circle cx="50" cy="52" r="34" fill="#cfd6dd" stroke="#59636e" stroke-width="4"/>' + Array.from({ length: 12 }, (_, i) => '<path d="M50 52 L' + (50 + 40 * Math.cos(i * Math.PI / 6)).toFixed(1) + ' ' + (52 + 40 * Math.sin(i * Math.PI / 6)).toFixed(1) + ' L' + (50 + 33 * Math.cos(i * Math.PI / 6 + 0.35)).toFixed(1) + ' ' + (52 + 33 * Math.sin(i * Math.PI / 6 + 0.35)).toFixed(1) + 'Z" fill="#9aa4ad"/>').join('') + '<circle cx="50" cy="52" r="12" fill="#ffc21a" stroke="#a36a00" stroke-width="3"/><path d="M8 24 h40 v-10 h-40z" fill="#ffc21a" stroke="#a36a00" stroke-width="3"/>'),
  svg(Array.from({ length: 8 }, (_, i) => '<path d="M50 50 L' + (50 + 40 * Math.cos(i * Math.PI / 4)).toFixed(1) + ' ' + (50 + 40 * Math.sin(i * Math.PI / 4)).toFixed(1) + ' A40 40 0 0 1 ' + (50 + 40 * Math.cos((i + 1) * Math.PI / 4)).toFixed(1) + ' ' + (50 + 40 * Math.sin((i + 1) * Math.PI / 4)).toFixed(1) + 'Z" fill="' + ['#ff4d4d', '#ffb020', '#ffe14a', '#4cd964', '#2fb5ff', '#6a5fff', '#d04dff', '#ff7ab0'][i] + '"/>').join('') + '<circle cx="50" cy="50" r="40" fill="none" stroke="#a36a00" stroke-width="5"/><circle cx="50" cy="50" r="8" fill="#fff"/>'),
  svg('<rect x="8" y="8" width="84" height="84" rx="10" fill="#2a1d4d" stroke="#ffd700" stroke-width="4"/><text x="50" y="68" text-anchor="middle" font-size="54" font-weight="900" fill="#ffd700" font-family="Arial">?</text>'),
];
export const FRAME_CLASS = ['', 'straw', 'stick', 'brick'];
export const HOUSE_SVG = [
  '',
  svg('<path d="M10 52 L50 14 L90 52 Z" fill="#f2d45c" stroke="#a88a1c" stroke-width="4"/><rect x="20" y="50" width="60" height="38" fill="#f6e07a" stroke="#a88a1c" stroke-width="4"/><rect x="42" y="62" width="16" height="26" fill="#a88a1c"/>'),
  svg('<path d="M10 52 L50 14 L90 52 Z" fill="#a0642c" stroke="#5a3410" stroke-width="4"/><rect x="20" y="50" width="60" height="38" fill="#c08040" stroke="#5a3410" stroke-width="4"/><path d="M20 62 h60 M20 75 h60" stroke="#5a3410" stroke-width="3"/><rect x="42" y="62" width="16" height="26" fill="#5a3410"/>'),
  svg('<path d="M8 52 L50 12 L92 52 Z" fill="#7a2b2b" stroke="#3d1010" stroke-width="4"/><rect x="18" y="50" width="64" height="40" fill="#c0453a" stroke="#3d1010" stroke-width="4"/><path d="M18 60 h64 M18 70 h64 M18 80 h64 M34 50 v10 M58 50 v10 M46 60 v10 M70 60 v10 M34 70 v10 M58 70 v10" stroke="#f0c0b0" stroke-width="2"/><rect x="42" y="66" width="16" height="24" fill="#3d1010"/>'),
];
