// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: the game's own icon set. Chunky candy shapes with a plum outline and a foil gradient, the same
// look as the card frames, drawn as SVG in the HUD and as Path2D on card textures, so no system emoji is ever shown
// (emoji differ per phone and read as generic). Every icon is on a 24-unit grid.

const INK = '#2a0b48';
/** Foil gradients, top to bottom (holo runs diagonally through three stops). */
const TONES = {
  gold: ['#fff4b0', '#ffb31f'], pink: ['#ffc6e8', '#ff4fa3'], cyan: ['#d2f8ff', '#2fb2ff'], violet: ['#e6d0ff', '#9657ff'],
  green: ['#ccffdc', '#2bc96a'], orange: ['#ffdba0', '#ff6a2a'], silver: ['#ffffff', '#aebde3'], skin: ['#ffffff', '#ffd3bd'],
  white: ['#ffffff', '#efe4ff'], holo: ['#ff9fe3', '#a8f0ff', '#fff2a0'],
};
const C = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const STAR = (x, y, s) => `M${x} ${y - 3.4 * s}l${1 * s} ${2.1 * s} ${2.3 * s} ${0.3 * s}-${1.7 * s} ${1.6 * s} ${0.4 * s} ${2.3 * s}-${2 * s}-${1.1 * s}-${2 * s} ${1.1 * s} ${0.4 * s}-${2.3 * s}-${1.7 * s}-${1.6 * s} ${2.3 * s}-${0.3 * s}z`;

// each icon: parts [d, tone] filled with an outline; lines [d, tone, width] stroked with an outline; hi: white detail
const I = {
  star: { p: [['M12 2.6l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L12 17.2l-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z', 'gold']], hi: [C(9.6, 10.2, 1.2)] },
  coin: { p: [[C(12, 12, 9), 'gold']], l: [[C(12, 12, 5.6), 'orange', 1.4]], hi: [STAR(12, 12.4, 0.75)] },
  pack: { p: [['M5.5 3.5l1.6 1 1.6-1 1.6 1 1.6-1 1.6 1 1.6-1 1.6 1 1.6-1V20.5l-1.6-1-1.6 1-1.6-1-1.6 1-1.6-1-1.6 1-1.6-1-1.6 1z', 'holo']], hi: [STAR(12, 12.4, 1)] },
  gift: { p: [['M4 10h16v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5z', 'pink'], ['M3 6.8h18v3.7H3z', 'pink'], ['M12 6.6c-1.6-3.6-6.2-3.6-5.4-.6.4 1.2 3.2 1 5.4.6zM12 6.6c1.6-3.6 6.2-3.6 5.4-.6-.4 1.2-3.2 1-5.4.6z', 'gold']], hi: ['M11 7h2v14h-2z'] },
  tag: { p: [['M3.5 11.8V4.6c0-.6.5-1.1 1.1-1.1h7.2l8.6 8.6c.5.5.5 1.2 0 1.7l-7.2 7.2c-.5.5-1.2.5-1.7 0z', 'green']], hi: [C(8, 8, 1.7), 'M10.6 14.2l3.6-3.6 1.1 1.1-3.6 3.6z'] },
  sparkle: { p: [['M11 3l2 6.6 6.6 2.4-6.6 2.3L11 21l-2-6.7-6.5-2.3L9 9.6z', 'holo'], ['M19 2.4l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z', 'gold']], hi: [C(9.8, 10.6, 1)] },
  swords: { p: [['M3.2 3.2h3.4l9 9-3.4 3.4-9-9z', 'silver'], ['M20.8 3.2h-3.4l-9 9 3.4 3.4 9-9z', 'silver'], ['M5 14.6l4.4 4.4-1.6 1.6-1.4-1.4-1.9 1.9-1.6-1.6 1.9-1.9-1.4-1.4zM19 14.6l-4.4 4.4 1.6 1.6 1.4-1.4 1.9 1.9 1.6-1.6-1.9-1.9 1.4-1.4z', 'gold']] },
  book: { p: [['M2.5 5.4c3-1.2 6.2-1 9 .8v14c-2.8-1.8-6-2-9-.8z', 'violet'], ['M21.5 5.4c-3-1.2-6.2-1-9 .8v14c2.8-1.8 6-2 9-.8z', 'violet']], hi: ['M4.6 8.6c1.6-.4 3.3-.3 4.9.4v1.2c-1.6-.7-3.3-.8-4.9-.4zM19.4 8.6c-1.6-.4-3.3-.3-4.9.4v1.2c1.6-.7 3.3-.8 4.9-.4z'] },
  gem: { p: [['M7 4h10l4.5 5.2L12 20.5 2.5 9.2z', 'cyan']], l: [['M2.8 9.2h18.4M9 4.2l3 5 3-5M12 9.4v10.6', 'white', 0.9]] },
  trophy: { p: [['M7 3.5h10v4.6a5 5 0 0 1-10 0z', 'gold'], ['M10.8 12.8h2.4v3.6h-2.4z', 'gold'], ['M7.5 16.6h9a1 1 0 0 1 1 1v2.9h-11v-2.9a1 1 0 0 1 1-1z', 'violet']], l: [['M7 5.4H4.4v1.4A3.3 3.3 0 0 0 7.6 10M17 5.4h2.6v1.4A3.3 3.3 0 0 1 16.4 10', 'gold', 1.6]], hi: ['M9 5h1.4v3.4H9z'] },
  camera: { p: [['M3 8.2a2 2 0 0 1 2-2h2.6l1.6-2.3h5.6l1.6 2.3H19a2 2 0 0 1 2 2v9.3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'pink'], [C(12, 12.6, 4.3), 'cyan']], hi: [C(10.6, 11.2, 1.3), C(18.2, 8.6, 0.8)] },
  soundOn: { p: [['M3.5 9.2h4l5.3-4.4v14.4l-5.3-4.4h-4z', 'gold']], l: [['M16 9a4.5 4.5 0 0 1 0 6M18.7 6.4a8 8 0 0 1 0 11.2', 'gold', 1.8]] },
  soundOff: { p: [['M3.5 9.2h4l5.3-4.4v14.4l-5.3-4.4h-4z', 'silver']], l: [['M15.6 9.4l5 5.2M20.6 9.4l-5 5.2', 'pink', 2]] },
  plant: { p: [['M12 13c0-4 1.5-7.5 5.6-9-.3 4.5-2 7.6-5.6 9z', 'green'], ['M12 13c-.3-3-1.8-5.6-5.3-6.6.2 3.6 1.9 5.8 5.3 6.6z', 'green'], ['M6.2 12.8h11.6l-1.7 7.7H7.9z', 'pink']], hi: ['M8 14.6h8v1.2H8z'] },
  crown: { p: [['M3 17.4l1.4-10.4 4.6 4.3L12 4l3 7.3 4.6-4.3L21 17.4z', 'gold'], ['M3 17.4h18v3H3z', 'pink']], hi: [C(12, 14.2, 1.2), C(7.4, 14.6, 0.9), C(16.6, 14.6, 0.9)] },
  chat: { p: [['M4 4.5h16A1.5 1.5 0 0 1 21.5 6v9.5A1.5 1.5 0 0 1 20 17h-8.6L6 21v-4H4a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 4 4.5z', 'gold']], hi: ['M11 6.8h2v2.9h2.9v2H13v2.9h-2v-2.9H8.1v-2H11z'] },
  swap: { p: [['M3.5 6.5h11v-3l5 4.5-5 4.5v-3h-11z', 'cyan'], ['M20.5 17h-11v3l-5-4.5 5-4.5v3h11z', 'cyan']] },
  bag: { p: [['M4.8 8h14.4l-1.1 12.5H5.9z', 'pink']], l: [['M9 8.4V6.6a3 3 0 0 1 6 0v1.8', 'gold', 1.8]], hi: [STAR(12, 14.6, 0.8)] },
  frame: { p: [['M4 3.5h16v13.6H4z', 'gold'], ['M6.6 6h10.8v8.6H6.6z', 'cyan']], l: [['M8 17.4l-2 3.4M16 17.4l2 3.4', 'gold', 1.6]], hi: ['M6.6 14.6l3.6-4 2.4 2.5 2-2 2.8 3.5z', C(14.6, 8.4, 1)] },
  check: { l: [['M4.5 12.5l5 5 10-11', 'green', 3.4]] },
  lock: { p: [['M5 10.4h14v10H5z', 'gold']], l: [['M8 10.4V7.6a4 4 0 0 1 8 0v2.8', 'silver', 2]], hi: [C(12, 14.6, 1.4)] },
  bell: { p: [['M12 3a6 6 0 0 1 6 6v4.5l2 3H4l2-3V9a6 6 0 0 1 6-6z', 'gold'], ['M9.8 17.8a2.2 2.2 0 0 0 4.4 0z', 'orange']], hi: ['M8.6 8.6a3.4 3.4 0 0 1 2.6-3.2v1.4a2 2 0 0 0-1.2 1.8z'] },
  rainbow: { l: [['M3.2 18.5a8.8 8.8 0 0 1 17.6 0', 'pink', 2.4], ['M6.4 18.5a5.6 5.6 0 0 1 11.2 0', 'gold', 2.4], ['M9.6 18.5a2.4 2.4 0 0 1 4.8 0', 'cyan', 2.4]] },
  hand: { p: [['M9.6 3.6a1.7 1.7 0 0 1 3.4 0v7.2l4.6.9a2.4 2.4 0 0 1 1.9 2.7l-.9 5.3a2.4 2.4 0 0 1-2.4 2h-5.6a2.4 2.4 0 0 1-2-1.1l-3.7-5.3a1.6 1.6 0 0 1 2.4-2.1l2.3 2z', 'skin']], hi: ['M10.4 3.6a.9.9 0 0 1 1.8 0v1.6h-1.8z'] },
  close: { l: [['M6.5 6.5l11 11M17.5 6.5l-11 11', 'white', 3]] },
  skip: { p: [['M3.5 5.5l8 6.5-8 6.5zM12 5.5l8 6.5-8 6.5z', 'white']] },
  search: { p: [[C(10.4, 10.4, 6.2), 'cyan']], l: [['M15 15l5.2 5.2', 'violet', 2.8]], hi: [C(8.6, 8.6, 1.6)] },
  fire: { p: [['M12 2.4c1.1 3.6 5.8 5.7 5.8 10.8a5.8 5.8 0 0 1-11.6 0c0-2.7 1.5-4.2 2.7-5.6.2 1.9 1 3 2.2 3.5C10.9 8.2 11 5.3 12 2.4z', 'orange']], hi: ['M12 13.4c.6 1.6 2.4 2.3 2.4 4a2.4 2.4 0 0 1-4.8 0c0-1.5 1.5-2.4 2.4-4z'] },
  water: { p: [['M12 2.5C8 8 5.5 11.4 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 11.4 16 8 12 2.5z', 'cyan']], hi: ['M8.6 14.2a3.4 3.4 0 0 0 2.6 3.6l-.3 1.3a4.7 4.7 0 0 1-3.6-4.9z'] },
  bolt: { p: [['M13.5 2L5 13.5h6l-1 8.5L19 10.5h-6z', 'gold']] },
  shield: { p: [['M12 2.8l7.5 2.8v6c0 4.6-3.2 8.2-7.5 9.6-4.3-1.4-7.5-5-7.5-9.6v-6z', 'silver']], hi: ['M12 5.6l4.8 1.8v4.2c0 3-2 5.4-4.8 6.6z'] },
  prev: { p: [['M15.5 4.5L6.5 12l9 7.5z', 'white']] },
  next: { p: [['M8.5 4.5l9 7.5-9 7.5z', 'white']] },
  timer: { p: [[C(12, 13.2, 7.8), 'white'], ['M10 2.4h4v2.6h-4z', 'pink']], l: [['M12 13.2V8.6M12 13.2l3 2', 'violet', 1.6]] },
  more: { p: [['M3.5 5.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z', 'pink'], ['M12.5 5.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z', 'cyan'], ['M3.5 14.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z', 'gold'], ['M12.5 14.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z', 'violet']], hi: [C(6.6, 6.6, 0.9), C(15.6, 6.6, 0.9)] },
  medal: { p: [['M7.5 2.5h3.2l1.6 5-2.2 2.6zM16.5 2.5h-3.2l-1.6 5 2.2 2.6z', 'pink'], [C(12, 15, 5.6), 'gold']], hi: [STAR(12, 15.4, 0.8)] },
};
// the emoji each icon replaces, so markup written with an emoji still gets the game's own icon
const ALIAS = {
  '⭐': 'star', '🪙': 'coin', '🎁': 'pack', '✨': 'sparkle', '⚔': 'swords', '✕': 'close', '👆': 'hand', '👉': 'hand',
  '💎': 'gem', '📖': 'book', '🤝': 'tag', '🖼': 'frame', '🏆': 'trophy', '🎉': 'crown', '📸': 'camera', '🔇': 'soundOff',
  '🔊': 'soundOn', '🌈': 'rainbow', '✓': 'check', '✅': 'check', '🥇': 'medal', '🪴': 'plant', '🛍': 'bag', '💬': 'chat',
  '🔄': 'swap', '🔔': 'bell', '🔒': 'lock', '👑': 'crown', '✂': 'pack', '🔥': 'fire', '💧': 'water', '⚡': 'bolt',
  '🛡': 'shield', '🔍': 'search', '⏭': 'skip', '◀': 'prev', '▶': 'next', '⏱': 'timer',
};
const key = (n) => { const s = String(n).replace(/️/g, ''); return I[s] ? s : ALIAS[s] || null; };
const grad = (tone) => `url(#hpi-${tone})`;

/** Adds the gradient definitions once; icons reference them by id. */
export function installIconDefs(doc = document) {
  if (doc.getElementById('hpi-defs')) return;
  const stops = (c) => c.map((x, i) => `<stop offset="${(i / (c.length - 1)) * 100}%" stop-color="${x}"/>`).join('');
  const defs = Object.entries(TONES).map(([k, c]) => `<linearGradient id="hpi-${k}" x1="0" y1="0" x2="${c.length > 2 ? 1 : 0}" y2="1">${stops(c)}</linearGradient>`).join('');
  const w = doc.createElement('div');
  w.innerHTML = `<svg id="hpi-defs" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>${defs}</defs></svg>`;
  (doc.body || doc.documentElement).prepend(w.firstElementChild);
}

/** True when `n` names an icon (or an emoji that maps to one). */
export const hasIcon = (n) => !!key(n);

/** SVG markup for one icon, sized 1em so the surrounding font size sets it. Unknown names come back as text. */
export function ico(n, cls = '') {
  const k = key(n);
  if (!k) return String(n);
  const d = I[k];
  let s = '';
  for (const [p, tone] of d.p || []) s += `<path d="${p}" fill="${grad(tone)}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" paint-order="stroke"/>`;
  for (const [p, tone, w] of d.l || []) s += `<path d="${p}" fill="none" stroke="${INK}" stroke-width="${w + 2.2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="${grad(tone)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  for (const p of d.hi || []) s += `<path d="${p}" fill="#fff" fill-opacity=".85"/>`;
  return `<svg class="hpi${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`;
}

/** Replaces every mapped emoji inside an HTML string with its icon. */
export function iconize(html) {
  return String(html).replace(/(?:\p{Extended_Pictographic}|[✓✕◀▶])️?/gu, (m) => (key(m) ? ico(m) : m));
}

const paths = new Map();
const P = (d) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };
/** Draws one icon on a 2D canvas, centred at (x, y), `size` pixels across. */
export function drawIcon(g, n, x, y, size) {
  const k = key(n);
  if (!k) return;
  const d = I[k];
  const s = size / 24;
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(s, s);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const fill = (tone) => {
    const c = TONES[tone];
    const gr = g.createLinearGradient(0, 0, c.length > 2 ? 24 : 0, 24);
    c.forEach((x, i) => gr.addColorStop(i / (c.length - 1), x));
    return gr;
  };
  for (const [p, tone] of d.p || []) { g.strokeStyle = INK; g.lineWidth = 3.6; g.stroke(P(p)); g.fillStyle = fill(tone); g.fill(P(p)); }
  for (const [p, tone, w] of d.l || []) { g.strokeStyle = INK; g.lineWidth = w + 2.2; g.stroke(P(p)); g.strokeStyle = fill(tone); g.lineWidth = w; g.stroke(P(p)); }
  g.fillStyle = 'rgba(255,255,255,.85)';
  for (const p of d.hi || []) g.fill(P(p));
  g.restore();
}
