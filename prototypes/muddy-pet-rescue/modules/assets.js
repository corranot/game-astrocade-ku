// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Asset loading through lib.getAsset (the platform's CDN only). Images load with crossOrigin so canvases
 * that draw them stay readable for lib.share. load(ids) returns a promise; streaming groups load after
 * the first frame.
 */
const imgs = {};
const waiting = {};

export function url(id) { try { const a = window.lib && window.lib.getAsset(id); return a ? a.url : null; } catch (e) { return null; } }

/** Load one image by asset id (cached). Resolves to the image, or null if it cannot load. */
export function image(id) {
  if (imgs[id]) return Promise.resolve(imgs[id]);
  if (waiting[id]) return waiting[id];
  const u = url(id); if (!u) return Promise.resolve(null);
  waiting[id] = new Promise((res) => {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
    im.onload = () => { imgs[id] = im; res(im); }; im.onerror = () => res(null); im.src = u;
  });
  return waiting[id];
}
export const get = (id) => imgs[id] || null;
export const loadAll = (ids) => Promise.all(ids.map(image));

/** The rounded Baloo font family from the asset map; the system font shows until it lands. */
const FONTS = [
  ['font_baloo2_latin', 'Baloo 2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
  ['font_baloo2_latin_ext', 'Baloo 2', 'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'],
  ['font_baloo2_vietnamese', 'Baloo 2', 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB'],
  ['font_baloo2_devanagari', 'Baloo 2', 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09'],
  ['font_baloo_da2_bengali', 'Baloo Da 2', 'U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0,U+1CD2,U+1CD5-1CD6,U+1CD8,U+1CE1,U+1CEA,U+1CED,U+1CF2,U+1CF5-1CF7,U+200C-200D,U+20B9,U+25CC,U+A8F1'],
  ['font_baloo_bhaijaan2_arabic', 'Baloo Bhaijaan 2', 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC'],
];
export const FONT = "'Baloo 2', 'Baloo Da 2', 'Baloo Bhaijaan 2', system-ui, 'Noto Sans', sans-serif";
export function loadFonts(onReady) {
  if (typeof FontFace === 'undefined') return;
  for (const [id, fam, range] of FONTS) {
    const u = url(id); if (!u) continue;
    try { const f = new FontFace(fam, `url(${u})`, { weight: '400 800', unicodeRange: range }); f.load().then((ff) => { document.fonts.add(ff); onReady && onReady(); }).catch(() => {}); } catch (e) { /* old browser */ }
  }
}
