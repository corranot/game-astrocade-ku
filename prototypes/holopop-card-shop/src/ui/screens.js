// Main screens: Shop counter, Packs, Album, Prism Box + shared HUD and bottom tab bar.
import { CARDS, SERIES, DECOR, cardsInSeries } from '../cards/catalog.js';
import * as L from '../gameplay/shopLogic.js';
import { drawCard, drawCardBack } from '../cards/cardRenderer.js';
import { img, customerImg, CUSTOMER_NAMES, play, haptic } from '../engine/assets.js';
import { W, H, rr, text, button, roundButton, panel, addHit, drawImageFit, drawImageCover, star, floatText, burst, RAINBOW, GOLD, ease } from '../engine/draw.js';
import { tierName, seriesName, t } from '../i18n/locale.js';
import { drawDecorProps, openDecor, openLeaderboard, sharePhoto, openMissions } from './extras.js';
import { G, cfg, markDirty, openOverlay } from './context.js';
import { openPackOverlay, openInspect, openClash, openReward, levelUpCheck } from './overlays.js';

export const NAV_Y = 1150;

// ---------- HUD ----------
function pill(ctx, x, y, w, icon, value, color) {
  ctx.fillStyle = 'rgba(30,6,60,0.72)';
  rr(ctx, x, y, w, 62, 31);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
  drawImageFit(ctx, img(icon), x - 8, y - 8, 78, 78);
  text(ctx, String(value), x + w / 2 + 28, y + 33, 34, color);
}

export function drawHud(ctx) {
  const s = G.state;
  pill(ctx, 16, 18, 210, 'icon_coin', Math.floor(s.coins), '#ffe27a');
  pill(ctx, 240, 18, 180, 'icon_starflake', s.flakes, '#9ff3ff');
  // level badge + xp bar
  const x = 440;
  ctx.fillStyle = 'rgba(30,6,60,0.72)';
  rr(ctx, x, 18, 264, 62, 31);
  ctx.fill();
  const need = L.xpForLevel(s.level);
  const k = Math.min(1, s.xp / need);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  rr(ctx, x + 70, 38, 176, 22, 11);
  ctx.fill();
  const g = ctx.createLinearGradient(x + 70, 0, x + 246, 0);
  g.addColorStop(0, '#ff5fa8');
  g.addColorStop(1, '#ffd166');
  ctx.fillStyle = g;
  rr(ctx, x + 70, 38, Math.max(22, 176 * k), 22, 11);
  ctx.fill();
  ctx.fillStyle = '#ffd23d';
  star(ctx, x + 34, 49, 38, 0);
  ctx.fill();
  ctx.strokeStyle = '#7a3fd6';
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, String(s.level), x + 34, 53, 28, '#fff');
}

// ---------- nav ----------
const TABS = [
  { id: 'shop', icon: '🛎️' },
  { id: 'packs', img: 'foil_pack' },
  { id: 'album', icon: '📖' },
  { id: 'box', img: 'prism_box' },
];

function tabBadge(id) {
  const s = G.state;
  if (id === 'packs') return s.freePacks.some((n) => n > 0) || L.unlockedSeries(s).some((sid) => s.coins >= L.packCost(sid, cfg().packCostMult));
  if (id === 'album') return SERIES.some((se) => L.canClaimChest(s, se.id));
  if (id === 'box') return L.prismProgress(s, Date.now(), cfg().prismHours) >= 1 && s.prism.card >= 0;
  if (id === 'shop') return !!G.customer && G.screen !== 'shop';
  return false;
}

export function dotBadge(ctx, x, y) {
  ctx.fillStyle = '#ff3d6e';
  ctx.beginPath();
  ctx.arc(x, y, 13 + Math.sin(G.t * 6) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function drawNav(ctx) {
  const g = ctx.createLinearGradient(0, NAV_Y, 0, H);
  g.addColorStop(0, '#4a1f8a');
  g.addColorStop(1, '#25104d');
  ctx.fillStyle = g;
  rr(ctx, 0, NAV_Y, W, H - NAV_Y + 30, 36);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,180,255,0.5)';
  ctx.lineWidth = 4;
  ctx.stroke();
  TABS.forEach((tab, i) => {
    const x = i * 180;
    const active = G.screen === tab.id;
    if (active) {
      const ag = ctx.createLinearGradient(0, NAV_Y + 10, 0, H);
      ag.addColorStop(0, '#ff5fa8');
      ag.addColorStop(1, '#a23ad6');
      ctx.fillStyle = ag;
      rr(ctx, x + 14, NAV_Y + 12, 152, 106, 28);
      ctx.fill();
    }
    const bob = active ? Math.sin(G.t * 4) * 4 : 0;
    if (tab.img) drawImageFit(ctx, img(tab.img), x + 50, NAV_Y + 20 + bob, 80, 88);
    else {
      ctx.fillStyle = '#fff';
      ctx.font = '64px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tab.icon, x + 90, NAV_Y + 66 + bob);
    }
    if (tabBadge(tab.id)) {
      ctx.fillStyle = '#ff3d6e';
      ctx.beginPath();
      ctx.arc(x + 145, NAV_Y + 30, 14 + Math.sin(G.t * 6) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    addHit(x, NAV_Y, 180, H - NAV_Y, () => {
      if (G.screen !== tab.id) play('sfx_tap', 0.6);
      G.screen = tab.id;
      G.pick = null;
    });
  });
}

// ---------- shop counter ----------
export function drawShop(ctx, editMode = false) {
  const c = cfg();
  const s = G.state;
  drawImageCover(ctx, img('shop_background'), 0, 0, W, H);
  ctx.fillStyle = 'rgba(40,10,80,0.12)';
  ctx.fillRect(0, 0, W, H);

  drawDecorProps(ctx, 'back');
  drawCustomer(ctx, c);

  // showcase stands
  const sy = c.standsY;
  for (let i = 0; i < 3; i++) {
    const cx = 160 + i * 200;
    const cw = 150;
    const ch = 210;
    // stand base
    ctx.fillStyle = 'rgba(40,10,60,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, sy + ch + 14, 88, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    const bg = ctx.createLinearGradient(cx - 80, 0, cx + 80, 0);
    bg.addColorStop(0, '#e0a020');
    bg.addColorStop(0.5, '#ffe27a');
    bg.addColorStop(1, '#e0a020');
    ctx.fillStyle = bg;
    rr(ctx, cx - 82, sy + ch - 6, 164, 22, 10);
    ctx.fill();
    const id = s.display[i];
    if (id >= 0 && s.owned[id][0] > 0) {
      const lift = Math.sin(G.t * 1.5 + i) * 4;
      drawCard(ctx, id, s.owned[id][1], cx - cw / 2, sy + lift - 6, cw, ch, G.t, {});
    } else {
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 4;
      rr(ctx, cx - cw / 2, sy, cw, ch - 10, 14);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      text(ctx, '+', cx, sy + ch / 2 - 6, 70, '#fff');
    }
    if (!editMode)
      addHit(cx - cw / 2 - 10, sy - 10, cw + 20, ch + 30, () => {
        play('sfx_tap', 0.6);
        G.pick = { kind: 'display', slot: i };
        G.screen = 'album';
        const cur = s.display[i];
        if (cur >= 0) G.albumPage = CARDS[cur].series;
      });
  }
  const tip = L.displayTip(s);
  if (tip > 0) {
    ctx.fillStyle = 'rgba(30,6,60,0.7)';
    rr(ctx, 290, sy + 224, 140, 44, 22);
    ctx.fill();
    drawImageFit(ctx, img('icon_coin'), 292, sy + 221, 50, 50);
    text(ctx, '+' + tip, 382, sy + 247, 28, '#ffe27a');
  }

  drawDecorProps(ctx, 'front');

  if (!editMode) {
    roundButton(ctx, 62, 150, 48, '🎨', () => { play('sfx_tap'); openDecor(); }, { c1: '#ffb3e0', c2: '#c2307a', size: 46 });
    roundButton(ctx, 62, 258, 48, '🏆', () => { play('sfx_tap'); openLeaderboard(); }, { c1: '#ffe27a', c2: '#e0890a', size: 46 });
    roundButton(ctx, 658, 135, 48, '📸', () => sharePhoto(), { c1: '#9ff3ff', c2: '#3a8fd9', size: 46 });
    roundButton(ctx, 556, 135, 48, '📋', () => { play('sfx_tap'); openMissions(); }, { c1: '#c6ff9f', c2: '#3aa34a', size: 46 });
    if (L.claimableMissions(s) > 0) dotBadge(ctx, 592, 98);
    drawHaggle(ctx, c);
    // tutorial: after the first sale, show off a card; then polish one
    if (s.tut.sold && !s.tut.display && !G.customer && L.uniqueOwned(s) > 0 && s.display.every((d) => d < 0)) tutorFinger(ctx, 160, sy + 100);
    else if (s.tut.display && !s.tut.polish && s.flakes >= 6 && !G.customer) tutorFinger(ctx, 450, 1200);
  }
}

function drawCustomer(ctx, c) {
  const cu = G.customer;
  if (!cu) {
    // empty counter: little waiting dots in the window
    const k = (G.t * 2) % 3;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i <= k ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(c.customerX - 30 + i * 30, 520, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const age = G.t - cu.anim;
  let k = Math.min(1, age / 0.5);
  let yoff = (1 - ease.outBack(k)) * 160;
  let alpha = Math.min(1, age / 0.25);
  if (cu.leaving) {
    const lk = Math.min(1, (G.t - cu.leaving) / 0.45);
    yoff = lk * 200;
    alpha = 1 - lk;
  }
  const bounce = cu.happy && G.t - cu.happy < 0.5 ? Math.sin((G.t - cu.happy) * 25) * 10 : 0;
  const breath = Math.sin(G.t * 2.2) * 4;
  const size = 300;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.rect(0, 0, W, 640);
  ctx.clip();
  const im = customerImg(cu.who);
  drawImageFit(ctx, im, c.customerX - size / 2, 645 - size + yoff - bounce + breath, size, size);
  ctx.restore();

  if (cu.leaving) return;
  // speech bubble
  const bx = 430;
  const by = 190;
  const bw = 270;
  const bh = 330;
  ctx.save();
  ctx.globalAlpha = Math.min(1, age / 0.4);
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(40,0,80,0.4)';
  ctx.shadowBlur = 20;
  rr(ctx, bx, by, bw, bh, 34);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(bx + 10, by + bh - 80);
  ctx.lineTo(c.customerX + 90, by + bh - 20);
  ctx.lineTo(bx + 20, by + bh - 30);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (cu.vip) {
    const wob = Math.sin(G.t * 5) * 0.08;
    ctx.save();
    ctx.translate(bx + bw / 2, by + 140);
    ctx.rotate(wob);
    ctx.font = '130px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎁', 0, 0);
    ctx.restore();
    text(ctx, CUSTOMER_NAMES[cu.who], bx + bw / 2, by + 262, 30, '#ff5fa8', { stroke: '#fff' });
    text(ctx, 'VIP ' + (cu.day + 1) + '/7', bx + bw / 2, by + 302, 26, '#7a3fd6', { stroke: '#fff' });
  } else {
    const cw = 140;
    const ch = 196;
    const id = cu.want;
    const have = G.state.owned[id][0];
    drawCard(ctx, id, 1, bx + (bw - cw) / 2, by + 22, cw, ch, G.t, { silhouette: have === 0 });
    // offer
    drawImageFit(ctx, img('icon_coin'), bx + 46, by + 236, 62, 62);
    text(ctx, String(Math.round(cu.offer * cfg().priceMult)), bx + 160, by + 268, 44, cu.raised ? '#ff9f1c' : '#e0a020', { stroke: '#5b2a9c', strokeW: 6 });
    // spare indicator
    const sp = L.spare(G.state, id);
    ctx.fillStyle = sp > 0 ? '#5ee07a' : '#ff6b8b';
    rr(ctx, bx + bw - 84, by + 14, 70, 40, 20);
    ctx.fill();
    text(ctx, '×' + have, bx + bw - 49, by + 35, 24, '#fff', { strokeW: 4 });
    if (cu.collector) {
      // dilemma: this collector wants your LAST copy, for triple price
      const p = 1 + Math.sin(G.t * 6) * 0.08;
      ctx.save();
      ctx.translate(bx + 34, by + 150);
      ctx.scale(p, p);
      ctx.rotate(-0.2);
      ctx.fillStyle = '#ffd23d';
      star(ctx, 0, 0, 42, 0);
      ctx.fill();
      text(ctx, '3×', 0, 4, 30, '#fff');
      ctx.restore();
    } else if (cu.featured) {
      ctx.save();
      ctx.translate(bx + 40, by + 150);
      ctx.rotate(-0.2);
      ctx.fillStyle = '#ff5f3d';
      rr(ctx, -46, -20, 92, 40, 20);
      ctx.fill();
      text(ctx, '🔥' + t('hot'), 0, 1, 22, '#fff', { strokeW: 3, maxW: 84 });
      ctx.restore();
    }
  }
  ctx.restore();
}

function customerLeave() {
  const cu = G.customer;
  if (!cu) return;
  cu.leaving = G.t;
  setTimeout(() => {
    if (G.customer === cu) G.customer = null;
  }, 480);
  G.custTimer = cfg().customerInterval;
}

function drawHaggle(ctx, c) {
  const cu = G.customer;
  if (!cu || cu.leaving || G.t - cu.anim < 0.3) return;
  const y = 1064;
  if (cu.vip) {
    button(ctx, 160, y - 62, 400, 124, '🎁', () => claimVipGift(), { c1: '#5ee07a', c2: '#1f9e4a', size: 70 });
    return;
  }
  const can = L.canSell(G.state, cu);
  roundButton(ctx, 170, y, 66, '✔', () => {
    if (!L.canSell(G.state, cu)) {
      floatText('×2', 170, y - 80, '#ff6b8b', 50);
      haptic('warning');
      return;
    }
    const before = G.state.level;
    const r = L.sell(G.state, cu, cfg().priceMult);
    play('sfx_coins');
    haptic('success');
    floatText('+' + (r.coins + r.tip), 140, 300, '#ffe27a', 64);
    if (r.flakes) floatText('+' + r.flakes + ' ✦', 170, 950, '#9ff3ff', 40);
    G.state.tut.sold = true;
    burst(140, 330, 26, GOLD, { star: false, size: 14 });
    cu.happy = G.t;
    markDirty();
    setTimeout(customerLeave, 450);
    levelUpCheck(before);
  }, { c1: can ? '#6ff08e' : '#a8a3b8', c2: can ? '#1f9e4a' : '#6e6982', tapWhenDisabled: true, size: 66 });
  roundButton(ctx, 360, y, 66, '⬆', () => {
    play('sfx_tap');
    const res = L.haggleRaise(cu, G.rng, cfg().raiseChance, G.state);
    markDirty();
    if (res === 'up') {
      cu.happy = G.t;
      floatText('+35%', 360, 380, '#ffd166', 54);
      haptic('tap');
    } else {
      floatText('💨', c.customerX, 380, '#fff', 80);
      haptic('thud');
      customerLeave();
    }
  }, { c1: '#ffe27a', c2: '#e09a10', disabled: cu.raised, size: 66 });
  roundButton(ctx, 550, y, 66, '⇄', () => {
    play('sfx_flip');
    L.swapRequest(G.state, cu, G.rng, L.featuredSeries(G.state, Date.now()));
    cu.happy = G.t;
  }, { c1: '#7fd3ff', c2: '#2f74d0', size: 66 });
  if (!G.state.tut.sold && can) tutorFinger(ctx, 170, y);
  if (cu.clash) {
    roundButton(ctx, 630, 590, 54, '⚔', () => {
      play('sfx_tap');
      openClash(cu.who, () => customerLeave());
    }, { c1: '#ff8f6b', c2: '#d63a5a', size: 58 });
  }
}

/** Bouncing pointer used by the first-time tutorial. */
export function tutorFinger(ctx, x, y) {
  const k = Math.abs(Math.sin(G.t * 4));
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = `rgba(255,255,255,${0.8 - k * 0.6})`;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, 60 + k * 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '84px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('👆', x + 20, y + 70 + k * 20);
  ctx.restore();
}

function claimVipGift() {
  const cu = G.customer;
  const before = G.state.level;
  const r = L.claimVip(G.state, L.todayKey(new Date()));
  markDirty();
  play('sfx_levelup');
  haptic('success');
  burst(360, 400, 50, RAINBOW, { size: 14 });
  if (r) {
    const lines = [];
    if (r.kind === 'pack') lines.push({ img: 'foil_pack', text: seriesName(r.series) });
    if (r.coins) lines.push({ img: 'icon_coin', text: '+' + r.coins });
    if (r.kind === 'flakes') lines.push({ img: 'icon_starflake', text: '+' + r.flakes });
    if (r.kind === 'card' || (r.kind === 'foil' && r.card >= 0)) lines.push({ card: r.card, tier: G.state.owned[r.card][1] });
    if (r.kind === 'foil' && r.card < 0) lines.push({ img: 'icon_starflake', text: '+150' });
    if (r.decor != null) lines.push({ img: 'decor_' + DECOR[r.decor].id, text: '🎨' });
    openReward({ title: '🎁', portrait: r.who, lines });
  }
  customerLeave();
  levelUpCheck(before);
}

export function updateCustomers(dt) {
  if (G.mode !== 'play') return;
  const s = G.state;
  if (!G.customer) {
    if (G.overlay && G.overlay.type === 'pack') return;
    G.custTimer -= dt;
    if (G.custTimer <= 0) {
      const today = L.todayKey(new Date());
      if (L.ensureMissions(s, today, G.rng)) markDirty();
      const d = L.pendingVip(s, today);
      if (d >= 0 && s.packs > 0) {
        G.customer = { vip: true, day: d, who: L.VIP_REWARDS[d].who, anim: G.t };
      } else {
        const cu = L.makeCustomer(s, G.rng, { featured: L.featuredSeries(s, Date.now()) });
        G.customer = { ...cu, anim: G.t, patience: 40 };
      }
      if (G.screen === 'shop') play('sfx_bell', 0.7);
    }
  } else if (!G.customer.vip && !G.customer.leaving && !L.canSell(s, G.customer) && !G.customer.clash) {
    G.customer.patience -= dt;
    if (G.customer.patience <= 0) {
      if (G.screen === 'shop') {
        floatText('😢', cfg().customerX, 380, '#fff', 90);
        play('sfx_tap', 0.4, 0.6);
      }
      customerLeave();
    }
  }
}

// ---------- packs screen ----------
export function drawPacks(ctx) {
  bgGradient(ctx);
  const s = G.state;
  const mult = cfg().packCostMult;
  SERIES.forEach((se, i) => {
    const y = 100 + i * 174;
    const feat = L.featuredSeries(s, Date.now()) === se.id;
    const unlocked = L.isSeriesUnlocked(s, se.id);
    const free = s.freePacks[se.id];
    panel(ctx, 24, y, 672, 160, { c1: unlocked || free ? se.color : '#5a4a7a', c2: unlocked || free ? '#4a1f8a' : '#2d2050', r: 34 });
    const wob = Math.sin(G.t * 2 + i) * 0.04;
    ctx.save();
    ctx.translate(110, y + 80);
    ctx.rotate(wob);
    if (!unlocked && !free) ctx.globalAlpha = 0.4;
    drawImageFit(ctx, img('foil_pack'), -50, -72, 100, 144);
    ctx.restore();
    if (feat) {
      ctx.save();
      ctx.translate(150, y + 26);
      ctx.rotate(-0.15);
      ctx.fillStyle = '#ff5f3d';
      rr(ctx, -50, -20, 100, 40, 20);
      ctx.fill();
      text(ctx, '🔥' + t('hot'), 0, 1, 22, '#fff', { strokeW: 3, maxW: 92 });
      ctx.restore();
    }
    // mascot from series
    const mascot = cardsInSeries(se.id)[5];
    const owned = L.seriesOwnedCount(s, se.id);
    text(ctx, seriesName(se.id), 200, y + 48, 34, '#fff', { align: 'left', maxW: 255 });
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = k < owned ? '#ffd23d' : 'rgba(255,255,255,0.25)';
      star(ctx, 214 + k * 34, y + 104, 14, 0);
      ctx.fill();
    }
    void mascot;
    const bx = 470;
    const by = y + 32;
    if (free > 0) {
      button(ctx, bx, by, 200, 96, t('free') + (free > 1 ? ' ×' + free : ''), () => tryBuy(se.id), { c1: '#6ff08e', c2: '#1f9e4a', size: 36 });
    } else if (!unlocked) {
      button(ctx, bx, by, 200, 96, '🔒 ' + se.unlock, () => {
        floatText('⭐ ' + se.unlock, 570, y + 30, '#ffd166', 48);
        haptic('warning');
      }, { c1: '#8a84a0', c2: '#5e5873', size: 36 });
    } else {
      const cost = L.packCost(se.id, mult);
      const afford = s.coins >= cost;
      button(ctx, bx, by, 200, 96, '', () => tryBuy(se.id), {
        c1: afford ? '#ffd166' : '#a8a3b8',
        c2: afford ? '#e0890a' : '#6e6982',
        tapWhenDisabled: true,
        draw: (c2d, w, h) => {
          drawImageFit(c2d, img('icon_coin'), 8, h / 2 - 32, 64, 64);
          text(c2d, String(cost), w / 2 + 30, h / 2 + 2, 40, '#fff');
        },
      });
    }
  });
}

function tryBuy(sid) {
  const before = G.state.level;
  const r = L.buyPack(G.state, sid, cfg().packCostMult);
  if (!r) {
    floatText('🪙?', 570, 100 + sid * 174 + 30, '#ff6b8b', 48);
    haptic('warning');
    G.shake = 0.25;
    return;
  }
  play('sfx_tap');
  markDirty();
  openPackOverlay(sid, before);
}

export function bgGradient(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3b1773');
  g.addColorStop(0.5, '#6a2a9c');
  g.addColorStop(1, '#2a0f55');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 137) % W;
    const y = ((i * 251 + G.t * 12 * ((i % 3) + 1)) % H);
    star(ctx, x, y, 6 + (i % 4) * 3, G.t * 0.3 + i);
    ctx.fill();
  }
}

// ---------- album ----------
export function drawAlbum(ctx) {
  bgGradient(ctx);
  const s = G.state;
  const p = G.albumPage;
  const se = SERIES[p];
  const unlocked = L.isSeriesUnlocked(s, p) || L.seriesOwnedCount(s, p) > 0;
  // header
  panel(ctx, 24, 104, 672, 120, { c1: se.color, c2: '#4a1f8a', r: 34 });
  roundButton(ctx, 90, 164, 50, '◀', () => {
    G.albumPage = (p + SERIES.length - 1) % SERIES.length;
    play('sfx_flip', 0.6);
  }, { c1: '#ffffff', c2: '#d9c6ff', size: 40 });
  roundButton(ctx, 630, 164, 50, '▶', () => {
    G.albumPage = (p + 1) % SERIES.length;
    play('sfx_flip', 0.6);
  }, { c1: '#ffffff', c2: '#d9c6ff', size: 40 });
  text(ctx, seriesName(se.id), 360, 146, 38, '#fff', { maxW: 420 });
  text(ctx, `${L.seriesOwnedCount(s, p)}/6   🏆 ${L.collectorPower(s)}`, 360, 192, 28, '#ffe9a0');

  if (G.pick) {
    ctx.fillStyle = 'rgba(255,95,168,0.9)';
    rr(ctx, 200, 236, 320, 50, 25);
    ctx.fill();
    text(ctx, G.pick.kind === 'prism' ? '👆 → 💎' : '👆 → 🏆', 360, 262, 30, '#fff');
  }

  const cards = cardsInSeries(p);
  const cw = 200;
  const ch = 280;
  cards.forEach((c, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 30 + col * 230;
    const y = 300 + row * 310;
    const o = s.owned[c.id];
    if (o[0] > 0) {
      drawCard(ctx, c.id, o[1], x, y, cw, ch, G.t, { count: o[0] });
      if (G.pick && G.pick.kind === 'display' && s.display.includes(c.id)) {
        text(ctx, '🏆', x + cw / 2, y + ch - 30, 40, '#fff');
      }
      addHit(x, y, cw, ch, () => {
        play('sfx_tap', 0.6);
        if (G.pick) return pickCard(c.id);
        openInspect(c.id);
      });
    } else if (unlocked) {
      drawCard(ctx, c.id, 1, x, y, cw, ch, G.t, { silhouette: true, hideInfo: true });
      text(ctx, '?', x + cw / 2, y + ch * 0.4, 80, 'rgba(255,255,255,0.7)');
    } else {
      drawCardBack(ctx, x, y, cw, ch, G.t);
      text(ctx, '🔒', x + cw / 2, y + ch / 2, 60, '#fff');
    }
  });

  // chest
  const cy = 940;
  if (L.canClaimChest(s, p)) {
    const pulse = 1 + Math.sin(G.t * 6) * 0.05;
    ctx.save();
    ctx.translate(360, cy + 60);
    ctx.scale(pulse, pulse);
    button(ctx, -170, -60, 340, 120, '🧰', () => {
      const before = s.level;
      const r = L.claimChest(s, p);
      if (!r) return;
      markDirty();
      play('sfx_levelup');
      haptic('success');
      burst(360, cy + 60, 60, GOLD, { size: 16 });
      openReward({ title: '🧰', lines: [{ img: 'icon_coin', text: '+' + r.coins }, { img: 'icon_starflake', text: '+' + r.flakes }] });
      levelUpCheck(before);
    }, { c1: '#ffe27a', c2: '#e0890a', size: 70 });
    ctx.restore();
    // hit was registered in local coords; register in world coords instead
    addHit(190, cy, 340, 120, () => {
      const before = s.level;
      const r = L.claimChest(s, p);
      if (!r) return;
      markDirty();
      play('sfx_levelup');
      haptic('success');
      burst(360, cy + 60, 60, GOLD, { size: 16 });
      openReward({ title: '🧰', lines: [{ img: 'icon_coin', text: '+' + r.coins }, { img: 'icon_starflake', text: '+' + r.flakes }] });
      levelUpCheck(before);
    });
  } else if (s.chests[p]) {
    text(ctx, '🧰 ✔', 360, cy + 60, 54, '#9ff3c0');
  } else {
    ctx.globalAlpha = 0.5;
    text(ctx, '🧰', 360, cy + 60, 60, '#fff');
    ctx.globalAlpha = 1;
  }
  if (G.pick) {
    roundButton(ctx, 640, 1070, 48, '✕', () => {
      G.pick = null;
      G.screen = 'shop';
    }, { c1: '#ff8fb8', c2: '#c2307a', size: 44 });
  }
}

function pickCard(id) {
  const s = G.state;
  const pk = G.pick;
  if (pk.kind === 'display') {
    L.setDisplay(s, pk.slot, id);
    s.tut.display = true;
    play('sfx_sparkle', 0.6);
    haptic('tap');
    G.pick = null;
    G.screen = 'shop';
    burst(160 + pk.slot * 200, cfg().standsY + 100, 24, RAINBOW, {});
  } else if (pk.kind === 'prism') {
    if (s.owned[id][1] >= 6) {
      floatText('✔ 6', 360, 260, '#ffd166', 44);
      return;
    }
    L.putInPrism(s, id, Date.now());
    play('sfx_sparkle');
    haptic('success');
    G.pick = null;
    G.screen = 'box';
  }
  markDirty();
}

// ---------- prism box + VIP festival ----------
export function drawBox(ctx) {
  bgGradient(ctx);
  const s = G.state;
  const c = cfg();
  const now = Date.now();
  const bx = 160;
  const by = 120;
  const glow = 0.5 + 0.5 * Math.sin(G.t * 2);
  ctx.save();
  ctx.shadowColor = `rgba(200,150,255,${0.5 + glow * 0.4})`;
  ctx.shadowBlur = 60;
  drawImageFit(ctx, img('prism_box'), bx, by, 400, 400);
  ctx.restore();
  if (s.prism.card >= 0) {
    const id = s.prism.card;
    const k = L.prismProgress(s, now, c.prismHours);
    drawCard(ctx, id, k >= 1 ? 6 : s.owned[id][1], 290, 200 + Math.sin(G.t * 1.5) * 6, 140, 196, G.t, {});
    // progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, 140, 560, 440, 34, 17);
    ctx.fill();
    const g = ctx.createLinearGradient(140, 0, 580, 0);
    g.addColorStop(0, '#c792ff');
    g.addColorStop(1, '#ffd166');
    ctx.fillStyle = g;
    rr(ctx, 140, 560, Math.max(34, 440 * k), 34, 17);
    ctx.fill();
    if (k >= 1) {
      button(ctx, 210, 620, 300, 110, '✨ 6 ✨', () => {
        const before = s.level;
        const cid = L.claimPrism(s, Date.now(), c.prismHours);
        if (cid < 0) return;
        markDirty();
        play('sfx_levelup');
        haptic('success');
        burst(360, 300, 70, GOLD, { size: 16 });
        openReward({ title: '💎', lines: [{ card: cid, tier: 6 }] });
        levelUpCheck(before);
      }, { c1: '#ffe27a', c2: '#e0890a', size: 46 });
    } else {
      const left = Math.max(0, c.prismHours * 3600 * 1000 - (now - s.prism.t));
      const hh = Math.floor(left / 3600000);
      const mm = Math.floor((left % 3600000) / 60000);
      const ss = Math.floor((left % 60000) / 1000);
      text(ctx, `⏳ ${hh}h ${String(mm).padStart(2, '0')}m ${String(ss).padStart(2, '0')}s`, 360, 650, 38, '#fff');
    }
  } else {
    roundButton(ctx, 360, 330, 70, '+', () => {
      play('sfx_tap');
      G.pick = { kind: 'prism' };
      G.screen = 'album';
    }, { c1: '#ffffff', c2: '#d9c6ff', size: 80 });
    text(ctx, '→ ' + tierName(6), 360, 590, 34, '#ffe27a');
  }

  // VIP festival strip
  panel(ctx, 24, 790, 672, 330, { r: 34 });
  text(ctx, t('vip7'), 360, 832, 32, '#ffe9a0', { maxW: 560 });
  const today = L.todayKey(new Date());
  const pending = L.pendingVip(s, today);
  for (let d = 0; d < 7; d++) {
    const col = d % 4;
    const row = Math.floor(d / 4);
    const x = row === 0 ? 50 + col * 160 : 130 + col * 160;
    const y = 866 + row * 124;
    const claimed = d < s.vip.day;
    const isNext = d === s.vip.day;
    ctx.fillStyle = claimed ? 'rgba(94,224,122,0.35)' : isNext ? 'rgba(255,209,102,0.35)' : 'rgba(255,255,255,0.1)';
    rr(ctx, x, y, 140, 112, 24);
    ctx.fill();
    if (isNext && pending >= 0) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.globalAlpha = claimed || isNext ? 1 : 0.45;
    drawImageFit(ctx, customerImg(L.VIP_REWARDS[d].who), x + 20, y + 4, 100, 100);
    ctx.globalAlpha = 1;
    text(ctx, String(d + 1), x + 22, y + 22, 26, '#fff');
    if (claimed) text(ctx, '✔', x + 116, y + 88, 40, '#5ee07a');
  }
}
