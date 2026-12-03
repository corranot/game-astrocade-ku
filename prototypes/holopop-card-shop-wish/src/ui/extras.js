// Extras: counter decor (props + shop overlay), Collector leaderboard overlay, Photo Share poster.
import { CARDS, DECOR } from '../cards/catalog.js';
import * as L from '../gameplay/shopLogic.js';
import { drawCard } from '../cards/cardRenderer.js';
import { img, play, haptic } from '../engine/assets.js';
import { W, H, rr, text, button, roundButton, panel, addHit, drawImageFit, drawImageCover, burst, floatText, star, GOLD, ease } from '../engine/draw.js';
import { t } from '../i18n/locale.js';
import { G, markDirty, openOverlay, closeOverlay } from './context.js';

// ---------- decor on the counter ----------
export function drawDecorProps(ctx, layer) {
  const s = G.state;
  DECOR.forEach((d, i) => {
    if (!s.decor || !s.decor[i]) return;
    const front = d.y > 900;
    if ((layer === 'front') !== front) return;
    const bob = d.id === 'cloud' ? Math.sin(G.t * 1.5) * 4 : 0;
    const im = img('decor_' + d.id);
    if (d.id === 'lamp') {
      const g = ctx.createRadialGradient(d.x, d.y - d.size * 0.6, 10, d.x, d.y - d.size * 0.4, 220);
      g.addColorStop(0, 'rgba(255,220,140,0.35)');
      g.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = g;
      ctx.fillRect(d.x - 220, d.y - 400, 440, 500);
    }
    drawImageFit(ctx, im, d.x - d.size / 2, d.y - d.size + bob, d.size, d.size);
    if (d.id === 'cocoa') {
      ctx.globalAlpha = 0.5;
      for (let k = 0; k < 3; k++) {
        const ph = (G.t * 0.6 + k / 3) % 1;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(d.x - 10 + Math.sin(ph * 6 + k) * 8, d.y - d.size - ph * 60, 6 + ph * 6, 0, Math.PI * 2);
        ctx.globalAlpha = 0.45 * (1 - ph);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  });
}

// ---------- decor overlay ----------
export function openDecor() {
  openOverlay({ type: 'decor' });
}

export function drawDecorOverlay(ctx, o) {
  ctx.fillStyle = 'rgba(20,4,45,0.85)';
  ctx.fillRect(0, 0, W, H);
  const s = G.state;
  const k = ease.outBack(Math.min(1, (G.t - o.t0) / 0.35));
  ctx.save();
  ctx.translate(360, 640);
  ctx.scale(k, k);
  ctx.translate(-360, -640);
  panel(ctx, 40, 120, 640, 1000, { r: 40 });
  text(ctx, '🎨', 360, 180, 64, '#fff');
  ctx.restore();
  if (k < 0.98) return;
  DECOR.forEach((d, i) => {
    const y = 240 + i * 170;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, 70, y, 580, 150, 30);
    ctx.fill();
    drawImageFit(ctx, img('decor_' + d.id), 90, y + 10, 130, 130);
    // tip boost indicator
    drawImageFit(ctx, img('icon_coin'), 240, y + 45, 60, 60);
    text(ctx, '↑', 320, y + 76, 44, '#5ee07a');
    if (s.decor[i]) {
      text(ctx, '✔', 540, y + 76, 64, '#5ee07a');
    } else {
      const afford = s.coins >= d.cost;
      button(ctx, 430, y + 27, 200, 96, '', () => {
        const before = s.level;
        if (!L.buyDecor(s, i)) {
          floatText('🪙?', 530, y + 20, '#ff6b8b', 44);
          haptic('warning');
          return;
        }
        markDirty();
        play('sfx_coins');
        haptic('success');
        burst(155, y + 75, 30, GOLD, { size: 12 });
        void before;
      }, {
        c1: afford ? '#ffd166' : '#a8a3b8', c2: afford ? '#e0890a' : '#6e6982', tapWhenDisabled: true,
        draw: (c2d, w, h) => {
          drawImageFit(c2d, img('icon_coin'), 8, h / 2 - 30, 60, 60);
          text(c2d, String(d.cost), w / 2 + 30, h / 2 + 2, 38, '#fff');
        },
      });
    }
  });
  roundButton(ctx, 640, 130, 50, '✕', () => { play('sfx_tap', 0.5); closeOverlay(); }, { c1: '#ff8fb8', c2: '#c2307a', size: 44 });
}

// ---------- leaderboard ----------
export function openLeaderboard() {
  const o = { type: 'board', entries: null, rank: null, failed: false };
  openOverlay(o);
  const lib = window.lib;
  const score = L.collectorPower(G.state);
  (async () => {
    let res = null;
    try {
      if (G.mode === 'play' && score > 0) res = await lib?.addPlayerScoreToLeaderboard?.(score, 10);
    } catch (e) { /* not saved yet / signed out */ }
    try {
      if (!res || !res.entries) res = await lib?.getTopNEntriesFromLeaderboard?.(10);
    } catch (e) { /* offline */ }
    const cur = G.overlay;
    const target = cur && cur.type === 'board' ? cur : o;
    target.entries = (res && Array.isArray(res.entries)) ? res.entries : [];
    target.rank = res ? res.userRank : null;
  })();
}

export function drawBoard(ctx, o) {
  ctx.fillStyle = 'rgba(20,4,45,0.88)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 40, 120, 640, 1000, { r: 40 });
  text(ctx, '🏆 ' + t('top'), 360, 190, 40, '#ffe27a', { maxW: 500 });
  const mine = L.collectorPower(G.state);
  ctx.fillStyle = 'rgba(255,95,168,0.35)';
  rr(ctx, 70, 240, 580, 80, 24);
  ctx.fill();
  text(ctx, t('you') + (o.rank ? '  #' + o.rank : ''), 110, 281, 32, '#fff', { align: 'left' });
  text(ctx, String(mine), 620, 281, 36, '#ffe27a', { align: 'right' });
  if (!o.entries) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.max(0, Math.sin(G.t * 5 - i))})`;
      ctx.beginPath();
      ctx.arc(320 + i * 40, 600, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (o.entries.length === 0) {
    text(ctx, t('empty'), 360, 600, 34, 'rgba(255,255,255,0.7)');
  } else {
    o.entries.slice(0, 10).forEach((e, i) => {
      const y = 350 + i * 74;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)';
      rr(ctx, 70, y, 580, 64, 20);
      ctx.fill();
      const medal = ['🥇', '🥈', '🥉'][i];
      text(ctx, medal || String(i + 1), 112, y + 33, medal ? 36 : 30, '#fff', { stroke: medal ? false : undefined });
      const name = String(e.username || '???').slice(0, 16);
      text(ctx, name, 160, y + 33, 30, '#fff', { align: 'left', maxW: 300 });
      text(ctx, String(e.score), 620, y + 33, 32, '#ffe27a', { align: 'right' });
    });
  }
  roundButton(ctx, 640, 130, 50, '✕', () => { play('sfx_tap', 0.5); closeOverlay(); }, { c1: '#ff8fb8', c2: '#c2307a', size: 44 });
}

// ---------- photo share ----------
let shareCanvas = null;

/** Draws a 720×1080 showcase poster (keeps x 79–641, y 940–1041 clear for the PLAY button). */
export function renderPoster() {
  if (!shareCanvas) {
    shareCanvas = document.createElement('canvas');
    shareCanvas.width = 720;
    shareCanvas.height = 1080;
  }
  const c = shareCanvas.getContext('2d');
  const s = G.state;
  c.clearRect(0, 0, 720, 1080);
  drawImageCover(c, img('shop_background'), 0, 0, 720, 1080);
  const g = c.createLinearGradient(0, 0, 0, 1080);
  g.addColorStop(0, 'rgba(40,10,80,0.25)');
  g.addColorStop(1, 'rgba(40,10,80,0.75)');
  c.fillStyle = g;
  c.fillRect(0, 0, 720, 1080);
  drawImageFit(c, img('title_logo'), 110, 10, 500, 300);
  // showcase: displayed cards, or the player's best cards
  let ids = s.display.filter((id) => id >= 0 && s.owned[id][0] > 0);
  if (ids.length < 3) {
    const best = s.owned
      .map((o, i) => ({ i, v: o[0] > 0 ? CARDS[i].power * 10 + o[1] * 20 : -1 }))
      .filter((x) => x.v >= 0 && !ids.includes(x.i))
      .sort((a, b) => b.v - a.v)
      .map((x) => x.i);
    ids = ids.concat(best).slice(0, 3);
  }
  const pos = [[30, 380, -0.12], [235, 330, 0], [440, 380, 0.12]];
  // rays behind the cards
  c.save();
  c.globalAlpha = 0.25;
  c.fillStyle = '#ffd166';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    c.beginPath();
    c.moveTo(360, 560);
    c.arc(360, 560, 520, a, a + 0.12);
    c.fill();
  }
  c.restore();
  ids.forEach((id, k) => {
    const [x, y, r] = pos[k === 1 ? 1 : k === 0 ? 0 : 2];
    c.save();
    c.translate(x + 125, y + 175);
    c.rotate(r);
    drawCard(c, id, s.owned[id][1], -125, -175, 250, 350, G.t, {});
    c.restore();
  });
  // collector power banner (above the reserved PLAY area)
  c.fillStyle = 'rgba(30,6,60,0.8)';
  rr(c, 170, 800, 380, 90, 45);
  c.fill();
  c.strokeStyle = '#ffd166';
  c.lineWidth = 4;
  c.stroke();
  text(c, '🏆 ' + L.collectorPower(s), 360, 846, 46, '#ffe27a');
  c.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 18; i++) {
    star(c, (i * 97) % 720, 320 + ((i * 53) % 460), 5 + (i % 3) * 3, i);
    c.fill();
  }
  return shareCanvas;
}

export async function sharePhoto() {
  const lib = window.lib;
  play('sfx_camera');
  haptic('tap');
  G.flash = G.t;
  try {
    const canvas = renderPoster();
    await lib?.share?.({
      image: canvas,
      title: t('shareTitle').slice(0, 48),
      description: t('shareDesc').slice(0, 120),
      text: t('shareText').slice(0, 140),
    });
  } catch (e) { /* share sheet unavailable */ }
}

// ---------- daily missions ----------
export function openMissions() {
  L.ensureMissions(G.state, L.todayKey(new Date()), G.rng);
  openOverlay({ type: 'missions' });
}

const MISSION_ICON = { sell: '🪙', pack: '🎴', polish: '🧽', haggle: '⬆', clash: '⚔' };

export function drawMissions(ctx, o) {
  ctx.fillStyle = 'rgba(20,4,45,0.88)';
  ctx.fillRect(0, 0, W, H);
  const s = G.state;
  const k = ease.outBack(Math.min(1, (G.t - o.t0) / 0.35));
  ctx.save();
  ctx.translate(360, 560);
  ctx.scale(k, k);
  ctx.translate(-360, -560);
  panel(ctx, 40, 160, 640, 800, { r: 40 });
  text(ctx, '📋 ' + t('missions'), 360, 230, 40, '#c6ff9f', { maxW: 520 });
  ctx.restore();
  if (k < 0.98) return;
  const reward = L.missionReward(s);
  s.missions.list.forEach((m, i) => {
    const y = 290 + i * 210;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, 70, y, 580, 190, 30);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '72px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(MISSION_ICON[m.k] || '⭐', 140, y + 70);
    text(ctx, `${m.n}/${m.goal}`, 140, y + 150, 34, '#fff');
    // progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    rr(ctx, 210, y + 40, 220, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#5ee07a';
    rr(ctx, 210, y + 40, Math.max(30, 220 * (m.n / m.goal)), 30, 15);
    ctx.fill();
    drawImageFit(ctx, img('icon_coin'), 205, y + 92, 56, 56);
    text(ctx, '+' + reward.coins, 300, y + 121, 28, '#ffe27a');
    drawImageFit(ctx, img('icon_starflake'), 345, y + 92, 56, 56);
    text(ctx, '+' + reward.flakes, 425, y + 121, 28, '#9ff3ff');
    if (m.claimed) {
      text(ctx, '✔', 560, y + 95, 70, '#5ee07a');
    } else {
      const ready = m.n >= m.goal;
      button(ctx, 470, y + 47, 160, 96, '🎁', () => {
        const before = s.level;
        const r = L.claimMission(s, i);
        if (!r) {
          haptic('warning');
          return;
        }
        markDirty();
        play('sfx_coins');
        haptic('success');
        burst(550, y + 95, 36, GOLD, { size: 13 });
        void before;
      }, { c1: ready ? '#6ff08e' : '#a8a3b8', c2: ready ? '#1f9e4a' : '#6e6982', disabled: !ready, size: 50 });
    }
  });
  roundButton(ctx, 640, 170, 50, '✕', () => { play('sfx_tap', 0.5); closeOverlay(); }, { c1: '#ff8fb8', c2: '#c2307a', size: 44 });
}
