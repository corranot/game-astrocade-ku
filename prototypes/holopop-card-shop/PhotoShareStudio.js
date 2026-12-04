// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: the share poster (720 x 1080). A glowing stage with light rays, the card drawn big with its
// rarity frame, foil shimmer and character, its name, tier and power, plus Collector Power. The band the host
// draws over (x 79-641, y 940-1041) stays clear. Everything is drawn synchronously from images already in memory,
// so the host share sheet opens inside the same tap.
import { CARDS, RARITY_COLOR, ELEMENTS } from './CardCatalog.js';
import { texture } from './AssetBank.js';
import { t } from './LocaleManager.js';
import { drawIcon } from './HoloIcons.js';

const FONT = (s) => `800 ${s}px "Baloo 2","Baloo Da 2","Baloo Bhaijaan 2","Noto Sans",system-ui,sans-serif`;

function round(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Draws the poster for card id at its owned tier; returns the canvas. */
export function drawPoster(state, id, power) {
  const W = 720, H = 1080;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const card = CARDS[id];
  const tier = state.owned[id][1];
  const rc = RARITY_COLOR[card.rarity];
  // stage
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#3a1470');
  bg.addColorStop(0.55, '#7a2fa8');
  bg.addColorStop(1, '#ff7ab8');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, 470);
  for (let i = 0; i < 24; i++) {
    g.rotate((Math.PI * 2) / 24);
    g.fillStyle = i % 2 ? 'rgba(255,240,200,.10)' : 'rgba(255,255,255,.05)';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-60, -900);
    g.lineTo(60, -900);
    g.fill();
  }
  g.restore();
  const halo = g.createRadialGradient(W / 2, 470, 40, W / 2, 470, 380);
  halo.addColorStop(0, rc + 'cc');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, W, H);
  // sparkles
  for (let i = 0; i < 40; i++) {
    const x = (i * 197) % W, y = (i * 331) % 900 + 20, s = 3 + (i % 5) * 2;
    g.fillStyle = `rgba(255,255,240,${0.4 + (i % 3) * 0.2})`;
    g.beginPath();
    g.moveTo(x, y - s * 2); g.lineTo(x + s / 2, y); g.lineTo(x, y + s * 2); g.lineTo(x - s / 2, y);
    g.fill();
  }
  // title
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = FONT(58);
  g.lineWidth = 12;
  g.strokeStyle = '#3a0f6a';
  g.strokeText('HoloPop Card Shop', W / 2, 78);
  const tg = g.createLinearGradient(0, 50, 0, 110);
  tg.addColorStop(0, '#ffffff');
  tg.addColorStop(1, '#ffc4ea');
  g.fillStyle = tg;
  g.fillText('HoloPop Card Shop', W / 2, 78);
  // card
  const cw = 420, ch = 588, cx = (W - cw) / 2, cy = 150;
  g.save();
  g.shadowColor = rc;
  g.shadowBlur = 50;
  round(g, cx, cy, cw, ch, 34);
  const fr = g.createLinearGradient(cx, cy, cx + cw, cy + ch);
  if (tier >= 6) {
    fr.addColorStop(0, '#fff2b0'); fr.addColorStop(0.5, '#ffbf2e'); fr.addColorStop(1, '#fff2b0');
  } else if (tier >= 5) {
    ['#ff9ad5', '#ffe28a', '#9effc8', '#8fd8ff', '#c79bff'].forEach((col, i) => fr.addColorStop(i / 4, col));
  } else {
    fr.addColorStop(0, '#ffffff'); fr.addColorStop(1, rc);
  }
  g.fillStyle = fr;
  g.fill();
  g.restore();
  round(g, cx + 16, cy + 16, cw - 32, ch - 32, 24);
  const inner = g.createLinearGradient(0, cy, 0, cy + ch);
  const ec = ELEMENTS[card.element].color;
  inner.addColorStop(0, tier >= 6 ? '#1a1240' : '#ffffff');
  inner.addColorStop(1, tier >= 6 ? '#3a2a80' : ec);
  g.fillStyle = inner;
  g.fill();
  if (tier >= 5) {
    g.save();
    round(g, cx + 16, cy + 16, cw - 32, ch - 32, 24);
    g.clip();
    g.globalCompositeOperation = 'overlay';
    const holo = g.createLinearGradient(cx, cy, cx + cw, cy + ch);
    ['#ff6fb6', '#ffe060', '#6fffb0', '#60c8ff', '#b06fff', '#ff6fb6'].forEach((col, i) => holo.addColorStop(i / 5, col));
    g.fillStyle = holo;
    g.fillRect(cx, cy, cw, ch);
    g.restore();
  }
  const art = texture(card.art);
  const im = art && art.image;
  if (im && im.width) {
    const ar = im.width / im.height;
    let h = tier >= 2 ? ch * 0.82 : ch * 0.6;
    let w = h * ar;
    if (w > cw * (tier >= 2 ? 1.05 : 0.86)) {
      w = cw * (tier >= 2 ? 1.05 : 0.86);
      h = w / ar;
    }
    const bottom = cy + ch * 0.74;
    g.save();
    if (tier < 2) {
      round(g, cx + 30, cy + 40, cw - 60, ch * 0.66, 20);
      g.clip();
    }
    g.shadowColor = 'rgba(40,0,70,.45)';
    g.shadowBlur = 18;
    g.shadowOffsetY = 8;
    g.drawImage(im, W / 2 - w / 2, bottom - h, w, h);
    g.restore();
  }
  // name plate
  round(g, cx + 30, cy + ch - 128, cw - 60, 92, 22);
  g.fillStyle = 'rgba(40,12,80,.88)';
  g.fill();
  g.fillStyle = '#ffffff';
  g.font = FONT(42);
  g.fillText(card.name, W / 2, cy + ch - 92);
  g.font = FONT(26);
  g.fillStyle = '#ffe28a';
  g.fillText(`${t('tier' + tier)} · ${t(card.rarity)}`, W / 2, cy + ch - 54);
  // power badge
  g.beginPath();
  g.arc(cx + 54, cy + 56, 44, 0, Math.PI * 2);
  g.fillStyle = '#ffc23a';
  g.fill();
  g.lineWidth = 7;
  g.strokeStyle = '#5a1f9a';
  g.stroke();
  g.font = FONT(46);
  g.fillStyle = '#ffffff';
  g.lineWidth = 8;
  g.strokeText(String(card.power), cx + 54, cy + 60);
  g.fillText(String(card.power), cx + 54, cy + 60);
  // collector power ribbon (above the host's band)
  round(g, 150, 790, 420, 84, 42);
  g.fillStyle = 'rgba(30,8,60,.82)';
  g.fill();
  g.font = FONT(34);
  g.fillStyle = '#ffffff';
  const line = `${t('rank_title')}: ${power}`;
  const lw = Math.min(g.measureText(line).width, 330);
  drawIcon(g, 'star', W / 2 - lw / 2 - 4, 832, 36);
  g.fillText(line, W / 2 + 18, 834, 330);
  return c;
}
