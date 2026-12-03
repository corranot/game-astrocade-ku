// Full-screen overlays: Pack Rip & Reveal, Card Inspect, Polish Bench, Mini-Clash, Reward popup.
import { CARDS, SERIES, MAX_TIER } from '../cards/catalog.js';
import * as L from '../gameplay/shopLogic.js';
import * as C from '../gameplay/clash.js';
import { drawCard, drawCardBack } from '../cards/cardRenderer.js';
import { img, customerImg, play, haptic, hapticStart, hapticStop, rubStart, rubStop, setMusic } from '../engine/assets.js';
import { W, H, rr, text, button, roundButton, panel, addHit, drawImageFit, star, burst, floatText, RAINBOW, GOLD, ease } from '../engine/draw.js';
import { tierName, seriesName, t } from '../i18n/locale.js';
import { drawDecorOverlay, drawBoard, drawMissions } from './extras.js';
import { tutorFinger } from './screens.js';
import { G, cfg, markDirty, openOverlay, closeOverlay } from './context.js';

function dim(ctx, a = 0.78) {
  ctx.fillStyle = `rgba(20,4,45,${a})`;
  ctx.fillRect(0, 0, W, H);
}

function rays(ctx, x, y, color, t, n = 14, r = 600) {
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = t * 0.4 + (i / n) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, a, a + 0.12);
    ctx.fill();
  }
  ctx.restore();
}

export function levelUpCheck(before) {
  const s = G.state;
  if (s.level > before) {
    const unlocked = SERIES.filter((se) => se.unlock > before && se.unlock <= s.level);
    play('sfx_levelup');
    haptic('success');
    const lines = [{ img: 'icon_coin', text: '+' + 25 * s.level }];
    unlocked.forEach((se) => lines.push({ img: 'foil_pack', text: seriesName(se.id) }));
    openReward({ title: '⭐ ' + s.level, lines, levelUp: true });
  }
}

// ---------- reward popup ----------
export function openReward(o) {
  openOverlay({ type: 'reward', ...o });
}

function drawReward(ctx, o) {
  dim(ctx);
  const age = G.t - o.t0;
  const k = ease.outBack(Math.min(1, age / 0.4));
  rays(ctx, 360, 560, '#ffd166', G.t);
  ctx.save();
  ctx.translate(360, 600);
  ctx.scale(k, k);
  ctx.translate(-360, -600);
  const h = 200 + o.lines.length * 150 + (o.portrait != null ? 120 : 0);
  const y = 600 - h / 2;
  panel(ctx, 80, y, 560, h, { r: 40, c1: '#7a3fd6', c2: '#3b1773' });
  text(ctx, o.title, 360, y + 70, o.levelUp ? 72 : 80, '#ffe27a', { maxW: 500 });
  let ly = y + 140;
  if (o.portrait != null) {
    drawImageFit(ctx, customerImg(o.portrait), 300, ly - 20, 120, 120);
    ly += 120;
  }
  for (const line of o.lines) {
    if (line.card != null && line.card >= 0) {
      drawCard(ctx, line.card, line.tier, 300, ly - 10, 120, 168, G.t, { hideInfo: false });
      ly += 175;
      continue;
    }
    drawImageFit(ctx, img(line.img), 170, ly, 110, 110);
    text(ctx, line.text, 440, ly + 56, 44, '#fff', { maxW: 330 });
    ly += 140;
  }
  ctx.restore();
  if (age > 0.4) addHit(0, 0, W, H, () => { play('sfx_tap', 0.5); closeOverlay(); });
}

// ---------- pack opening ----------
const SLOT_POS = [
  [90, 170], [380, 170], [90, 560], [380, 560],
];
const CW = 250;
const CH = 350;

export function openPackOverlay(sid, levelBefore) {
  const res = L.openPack(G.state, sid, G.rng);
  markDirty();
  openOverlay({
    type: 'pack', sid, phase: 'sealed', rip: 0, ripT: 0, results: res.results,
    flip: [-1, -1, -1, -1], lastX: null, levelBefore,
  });
}

function rarityGlow(r) {
  const c = CARDS[r.id];
  if (r.tier >= 5) return `hsl(${(G.t * 200) % 360},100%,70%)`;
  if (c.rarity === 'mythic') return '#ffd23d';
  if (c.rarity === 'epic') return '#c792ff';
  if (c.rarity === 'rare') return '#7fd3ff';
  return null;
}

function doRip(o) {
  o.phase = 'reveal';
  o.ripT = G.t;
  play('sfx_rip');
  haptic('thud');
  burst(360, 330, 60, RAINBOW, { speed: 600, size: 14 });
}

function drawPack(ctx, o) {
  dim(ctx, 0.85);
  const se = SERIES[o.sid];
  rays(ctx, 360, 560, se.color, G.t, 16, 800);
  if (o.phase === 'sealed') {
    const shake = o.wob ? Math.sin((G.t - o.wob) * 40) * Math.max(0, 1 - (G.t - o.wob) * 3) * 14 : 0;
    const bob = Math.sin(G.t * 2) * 10;
    const px = 360 + shake;
    const py = 600 + bob;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(shake * 0.004);
    ctx.shadowColor = se.color;
    ctx.shadowBlur = 50;
    drawImageFit(ctx, img('foil_pack'), -190, -360, 380, 720);
    ctx.shadowBlur = 0;
    // tear line
    const ty = -250;
    ctx.setLineDash([18, 12]);
    ctx.lineDashOffset = -G.t * 60;
    ctx.strokeStyle = `rgba(255,255,255,${0.6 + 0.4 * Math.sin(G.t * 8)})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-170, ty);
    ctx.lineTo(170, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    // rip progress
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-170, ty);
    ctx.lineTo(-170 + 340 * Math.min(1, o.rip), ty);
    ctx.stroke();
    // series badge
    ctx.fillStyle = se.color;
    rr(ctx, -150, 230, 300, 64, 32);
    ctx.fill();
    text(ctx, seriesName(se.id), 0, 263, 30, '#fff', { maxW: 280 });
    ctx.restore();
    // swipe hint finger
    const hk = (G.t * 0.8) % 1;
    ctx.globalAlpha = 0.9 * Math.sin(hk * Math.PI);
    ctx.fillStyle = '#fff';
    ctx.font = '80px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👆', 200 + hk * 320, py - 250 + 60);
    ctx.globalAlpha = 1;
    return;
  }
  // reveal
  const age = G.t - o.ripT;
  o.results.forEach((r, i) => {
    const [tx, ty] = SLOT_POS[i];
    const k = ease.outBack(Math.min(1, Math.max(0, (age - i * 0.12) / 0.5)));
    const x = 360 - CW / 2 + (tx - (360 - CW / 2)) * k;
    const y = 450 + (ty - 450) * k;
    const f = o.flip[i];
    let sx = 1;
    let showFace = false;
    if (f >= 0) {
      const fk = Math.min(1, (G.t - f) / 0.36);
      sx = Math.abs(Math.cos(fk * Math.PI));
      showFace = fk >= 0.5;
      if (showFace && !r.fx) {
        r.fx = true;
        const c = CARDS[r.id];
        if (c.rarity !== 'common' || r.tier >= 2) {
          play('sfx_sparkle', 0.8);
          haptic(c.rarity === 'common' ? 'tap' : 'success');
          burst(tx + CW / 2, ty + CH / 2, c.rarity === 'epic' || r.tier >= 5 ? 60 : 30, r.tier >= 5 ? RAINBOW : c.rarity === 'epic' ? ['#c792ff', '#fff', '#ff5fa8'] : ['#7fd3ff', '#fff'], { size: 13 });
        }
      }
    }
    ctx.save();
    ctx.translate(x + CW / 2, y + CH / 2);
    const breathe = f < 0 && rarityGlow(r) ? 1 + Math.sin(G.t * 8 + i) * 0.02 : 1;
    ctx.scale(sx * breathe * (0.6 + 0.4 * k), (0.6 + 0.4 * k) * breathe);
    if (showFace) {
      drawCard(ctx, r.id, r.tier, -CW / 2, -CH / 2, CW, CH, G.t, {});
    } else {
      const jit = f < 0 && rarityGlow(r) && CARDS[r.id].rarity !== 'rare' ? Math.sin(G.t * 30) * 2 : 0;
      drawCardBack(ctx, -CW / 2 + jit, -CH / 2, CW, CH, G.t, rarityGlow(r));
    }
    ctx.restore();
    if (showFace) {
      if (r.isNew) {
        ctx.save();
        ctx.translate(tx + CW - 30, ty + 14);
        ctx.rotate(0.25);
        ctx.fillStyle = '#ff3d6e';
        rr(ctx, -64, -24, 128, 48, 24);
        ctx.fill();
        text(ctx, t('new'), 0, 2, 30, '#fff', { strokeW: 4 });
        ctx.restore();
      } else if (r.flakes) {
        ctx.fillStyle = 'rgba(30,6,60,0.8)';
        rr(ctx, tx + CW / 2 - 70, ty + CH - 58, 140, 48, 24);
        ctx.fill();
        drawImageFit(ctx, img('icon_starflake'), tx + CW / 2 - 72, ty + CH - 64, 58, 58);
        text(ctx, '+' + r.flakes, tx + CW / 2 + 22, ty + CH - 34, 28, '#9ff3ff');
      }
      if (r.tier >= 2) {
        text(ctx, tierName(r.tier), tx + CW / 2, ty - 18, 26, r.tier >= 5 ? '#ffe27a' : '#e6c8ff');
      }
    }
    if (f < 0 && age > 0.5) {
      addHit(tx, ty, CW, CH, () => {
        o.flip[i] = G.t;
        play('sfx_flip', 0.9, 0.95 + Math.random() * 0.1);
        haptic('tick');
      });
    }
  });
  const allFlipped = o.flip.every((f) => f >= 0 && G.t - f > 0.4);
  if (allFlipped) {
    button(ctx, 190, 990, 340, 120, '✔', () => {
      play('sfx_tap');
      const before = o.levelBefore;
      closeOverlay();
      levelUpCheck(before);
    }, { c1: '#6ff08e', c2: '#1f9e4a', size: 64 });
  } else if (age > 0.6) {
    // flip-all helper
    button(ctx, 250, 1010, 220, 96, '👆 ×4', () => {
      o.flip.forEach((f, i) => {
        if (f < 0) o.flip[i] = G.t + i * 0.18;
      });
      play('sfx_flip');
    }, { c1: '#c792ff', c2: '#7a3fd6', size: 38 });
  }
}

function packDown(o, p) {
  if (o.phase !== 'sealed') return false;
  o.lastX = p.x;
  o.wob = G.t;
  return true;
}
function packMove(o, p) {
  if (o.phase !== 'sealed' || o.lastX == null) return;
  const dx = Math.abs(p.x - o.lastX);
  o.lastX = p.x;
  if (p.y > 150 && p.y < 700) {
    o.rip += dx / 380;
    if (dx > 6 && Math.random() < 0.25) haptic('tick');
    if (Math.random() < 0.3) burst(p.x, p.y, 2, ['#fff', '#ffd166'], { speed: 120, size: 8, gravity: 200 });
  }
  if (o.rip >= 1) doRip(o);
}
function packUp(o) {
  if (o.phase !== 'sealed') return;
  o.lastX = null;
  // tapping also works: 3 taps tear it
  o.rip += 0.34;
  o.wob = G.t;
  haptic('tap');
  play('sfx_tap', 0.5, 0.8 + o.rip * 0.4);
  if (o.rip >= 1) doRip(o);
}

// ---------- inspect ----------
export function openInspect(id) {
  openOverlay({ type: 'inspect', id, tilt: { x: 0, y: 0 }, drag: null });
}

function drawInspect(ctx, o) {
  dim(ctx, 0.88);
  const s = G.state;
  const id = o.id;
  const tier = s.owned[id][1];
  const c = CARDS[id];
  rays(ctx, 360, 470, tier >= 6 ? '#ffd23d' : '#c792ff', G.t);
  if (!o.drag) {
    o.tilt.x *= 0.9;
    o.tilt.y *= 0.9;
    o.tilt.x += Math.sin(G.t * 0.9) * 0.01;
  }
  const cw = 420;
  const ch = 588;
  const k = ease.outBack(Math.min(1, (G.t - o.t0) / 0.35));
  ctx.save();
  ctx.translate(360, 470);
  ctx.scale(k * (1 - Math.abs(o.tilt.x) * 0.06), k);
  ctx.transform(1, o.tilt.y * 0.04, o.tilt.x * 0.04, 1, 0, 0);
  drawCard(ctx, id, tier, -cw / 2, -ch / 2, cw, ch, G.t, { tilt: o.tilt });
  ctx.restore();
  text(ctx, tierName(tier) + '  ×' + s.owned[id][0], 360, 816, 36, '#ffe9a0');

  // actions
  const cost = L.polishCost(s, id);
  const y = 880;
  if (cost !== null) {
    const can = L.canPolish(s, id);
    button(ctx, 40, y, 300, 120, '', () => {
      if (!L.canPolish(s, id)) {
        floatText('✦ ' + cost, 190, y - 20, '#ff6b8b', 44);
        haptic('warning');
        return;
      }
      play('sfx_tap');
      closeOverlay();
      openOverlay({ type: 'polish', id, prog: 0, last: null, done: 0 });
    }, {
      c1: can ? '#9ff3ff' : '#a8a3b8', c2: can ? '#3a8fd9' : '#6e6982', tapWhenDisabled: true,
      draw: (c2d, w, h) => {
        text(c2d, '🧽', 60, h / 2, 54, '#fff', { stroke: false });
        drawImageFit(c2d, img('icon_starflake'), 108, h / 2 - 32, 64, 64);
        text(c2d, String(cost), 220, h / 2 + 2, 42, '#fff');
      },
    });
    if (!s.tut.polish && can) tutorFinger(ctx, 190, y + 60);
  } else {
    text(ctx, '✨ ' + t('max') + ' ✨', 190, y + 60, 44, '#ffe27a');
  }
  const onShow = s.display.includes(id);
  button(ctx, 380, y, 140, 120, '🏆', () => {
    play('sfx_sparkle', 0.6);
    haptic('tap');
    let slot = s.display.indexOf(-1);
    if (slot < 0) slot = 0;
    if (!onShow) L.setDisplay(s, slot, id);
    else s.display[s.display.indexOf(id)] = -1;
    markDirty();
  }, { c1: onShow ? '#ffe27a' : '#ff8fb8', c2: onShow ? '#e0890a' : '#c2307a', size: 60 });
  const prismFree = s.prism.card < 0 && tier < MAX_TIER;
  button(ctx, 540, y, 140, 120, '💎', () => {
    if (!L.putInPrism(s, id, Date.now())) {
      haptic('warning');
      return;
    }
    play('sfx_sparkle');
    haptic('success');
    markDirty();
    closeOverlay();
    G.screen = 'box';
  }, { c1: '#d9b3ff', c2: '#7a3fd6', disabled: !prismFree, size: 60 });
  roundButton(ctx, 640, 120, 50, '✕', () => { play('sfx_tap', 0.5); closeOverlay(); }, { c1: '#ff8fb8', c2: '#c2307a', size: 44 });
  void c;
}

function inspectDown(o, p) {
  if (p.y > 150 && p.y < 780) {
    o.drag = { x: p.x, y: p.y };
    return true;
  }
  return false;
}
function inspectMove(o, p) {
  if (!o.drag) return;
  o.tilt.x = Math.max(-1, Math.min(1, (p.x - o.drag.x) / 200));
  o.tilt.y = Math.max(-1, Math.min(1, (p.y - o.drag.y) / 250));
}
function inspectUp(o) {
  o.drag = null;
}

// ---------- polish bench ----------
function drawPolish(ctx, o) {
  dim(ctx, 0.9);
  const s = G.state;
  const id = o.id;
  const tier = s.owned[id][1];
  const cost = L.polishCost(s, id);
  // velvet pad
  panel(ctx, 70, 130, 580, 740, { c1: '#3d1d6e', c2: '#22103f', r: 50, stroke: 'rgba(255,209,102,0.6)' });
  const cw = 400;
  const ch = 560;
  const x = 160;
  const y = 220;
  const wig = o.last ? Math.sin(G.t * 30) * 2 : 0;
  drawCard(ctx, id, tier, x + wig, y, cw, ch, G.t, { tilt: o.tilt || { x: 0, y: 0 } });
  // preview of the next tier revealed under the rub
  if (cost !== null && o.prog > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, o.prog);
    ctx.beginPath();
    ctx.rect(x - 60, y - 80, cw + 120, (ch + 120) * o.prog);
    ctx.clip();
    drawCard(ctx, id, tier + 1, x + wig, y, cw, ch, G.t, {});
    ctx.restore();
  }
  // progress
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, 110, 900, 500, 40, 20);
  ctx.fill();
  const g = ctx.createLinearGradient(110, 0, 610, 0);
  g.addColorStop(0, '#7fd3ff');
  g.addColorStop(0.5, '#c792ff');
  g.addColorStop(1, '#ffd166');
  ctx.fillStyle = g;
  rr(ctx, 110, 900, Math.max(40, 500 * o.prog), 40, 20);
  ctx.fill();
  if (cost !== null) {
    text(ctx, `${tierName(tier)} → ${tierName(tier + 1)}`, 360, 980, 34, '#ffe9a0');
    drawImageFit(ctx, img('icon_starflake'), 270, 1010, 64, 64);
    text(ctx, String(cost), 380, 1044, 40, L.canPolish(s, id) ? '#9ff3ff' : '#ff6b8b');
    if (!o.last && o.prog === 0) {
      const hk = (G.t * 1.2) % 1;
      ctx.fillStyle = '#fff';
      ctx.font = '90px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('👆', 230 + Math.sin(hk * Math.PI * 2) * 120, 520 + Math.cos(hk * Math.PI * 4) * 40);
    }
  } else {
    text(ctx, '✨ ' + tierName(tier) + ' ✨', 360, 990, 44, '#ffe27a');
  }
  roundButton(ctx, 640, 120, 50, '✕', () => {
    play('sfx_tap', 0.5);
    rubStop();
    hapticStop();
    closeOverlay();
    openInspect(id);
  }, { c1: '#ff8fb8', c2: '#c2307a', size: 44 });
}

function polishDown(o, p) {
  if (p.x > 120 && p.x < 600 && p.y > 180 && p.y < 820) {
    o.last = { x: p.x, y: p.y };
    if (L.canPolish(G.state, o.id)) {
      rubStart();
      hapticStart({ intensity: 0.25, sharpness: 0.3 });
    }
    return true;
  }
  return false;
}
function polishMove(o, p) {
  if (!o.last) return;
  const d = Math.hypot(p.x - o.last.x, p.y - o.last.y);
  o.tilt = { x: (p.x - 360) / 240, y: (p.y - 500) / 320 };
  o.last = { x: p.x, y: p.y };
  if (!L.canPolish(G.state, o.id)) return;
  o.prog = Math.min(1, o.prog + d / 2600);
  if (Math.random() < 0.5) burst(p.x, p.y, 2, ['#fff', '#9ff3ff', '#ffd166'], { speed: 160, size: 8, gravity: -50, up: 40 });
  if (o.prog >= 1) {
    const before = G.state.level;
    const t = L.polish(G.state, o.id);
    G.state.tut.polish = true;
    o.prog = 0;
    o.last = null;
    rubStop();
    hapticStop();
    if (t) {
      markDirty();
      play('sfx_levelup');
      haptic('success');
      burst(360, 500, 80, t >= 6 ? GOLD : RAINBOW, { size: 16, speed: 700 });
      floatText(tierName(t), 360, 300, '#ffe27a', 60);
      G.shake = 0.3;
      levelUpCheck(before);
    }
  }
}
function polishUp(o) {
  o.last = null;
  rubStop();
  hapticStop();
}

// ---------- mini clash ----------
const LANE_X = [140, 360, 580];
const SCW = 150;
const SCH = 210;
const HAND_X = [30, 200, 370, 540];

export function openClash(who, onDone) {
  const hand = C.dealHand(G.state, G.rng);
  if (hand.length === 0) return;
  const lanes = C.pickLanes(G.rng);
  const opp = C.makeOpponent(G.state, G.rng, hand);
  openOverlay({
    type: 'clash', who, hand, lanes, opp, placed: [null, null, null], used: [], sel: -1,
    firstLane: -1, oppFirst: Math.floor(G.rng() * 3), peek: Math.floor(G.rng() * 3), time: C.CLASH_SECONDS, phase: 'place', onDone,
  });
  setMusic('music_clash');
}

function startReveal(o) {
  o.placed = C.autoFill(o.placed, o.hand, o.used);
  if (o.firstLane < 0) o.firstLane = o.placed.findIndex((p) => p);
  o.phase = 'reveal';
  o.revealT = G.t;
  o.result = C.resolveClash(o.placed, o.opp, o.lanes, o.firstLane, o.oppFirst);
  play('sfx_flip');
}

function drawClash(ctx, o) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d0b3f');
  g.addColorStop(1, '#4a1f8a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // opponent
  drawImageFit(ctx, customerImg(o.who), 290, 20, 140, 140);
  if (o.phase === 'place') {
    o.time -= 0; // updated in update()
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    rr(ctx, 60, 168, 600, 22, 11);
    ctx.fill();
    ctx.fillStyle = o.time < 8 ? '#ff6b8b' : '#ffd166';
    rr(ctx, 60, 168, Math.max(22, 600 * (o.time / C.CLASH_SECONDS)), 22, 11);
    ctx.fill();
  }
  const revealAge = o.phase !== 'place' ? G.t - o.revealT : -1;
  o.lanes.forEach((lane, i) => {
    const cx = LANE_X[i];
    const res = o.result && revealAge > 0.6 + i * 0.5 ? o.result.lanes[i] : null;
    const glowCol = res ? (res.winner === 'p' ? '#5ee07a' : res.winner === 'o' ? '#ff6b8b' : '#ffd166') : 'rgba(255,200,255,0.4)';
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    rr(ctx, cx - 100, 205, 200, 560, 30);
    ctx.fill();
    ctx.lineWidth = res ? 6 : 3;
    ctx.strokeStyle = glowCol;
    ctx.stroke();
    // opponent slot
    const oc = o.opp[i];
    const flipped = revealAge > 0.2 + i * 0.5 || o.peek === i;
    if (flipped) drawCard(ctx, oc.id, oc.tier, cx - SCW / 2, 220, SCW, SCH, G.t, {});
    else drawCardBack(ctx, cx - SCW / 2, 220, SCW, SCH, G.t);
    // lane chip
    ctx.fillStyle = '#ffd166';
    rr(ctx, cx - 70, 456, 140, 56, 28);
    ctx.fill();
    text(ctx, lane.icon + ' ' + lane.text, cx, 486, 30, '#fff');
    // player slot
    const pc = o.placed[i];
    if (pc) drawCard(ctx, pc.id, pc.tier, cx - SCW / 2, 540, SCW, SCH, G.t, {});
    else {
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = o.sel >= 0 ? `rgba(255,209,102,${0.6 + 0.4 * Math.sin(G.t * 8)})` : 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 4;
      rr(ctx, cx - SCW / 2, 540, SCW, SCH, 14);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (res) {
      text(ctx, String(res.o), cx, 205, 40, res.winner === 'o' ? '#ff6b8b' : '#fff');
      text(ctx, String(res.p), cx, 770, 46, res.winner === 'p' ? '#5ee07a' : '#fff');
      if (!o['fx' + i]) {
        o['fx' + i] = 1;
        play(res.winner === 'p' ? 'sfx_sparkle' : 'sfx_tap', 0.7);
        haptic(res.winner === 'p' ? 'success' : 'tap');
        if (res.winner === 'p') burst(cx, 640, 30, ['#5ee07a', '#fff', '#ffd166'], {});
      }
    }
    if (o.phase === 'place') {
      addHit(cx - 100, 520, 200, 250, () => {
        if (o.sel >= 0 && !o.placed[i]) {
          o.placed[i] = o.hand[o.sel];
          o.used.push(o.sel);
          if (o.firstLane < 0) o.firstLane = i;
          o.sel = -1;
          play('sfx_flip');
          haptic('tap');
        } else if (o.placed[i]) {
          const hi = o.hand.indexOf(o.placed[i]);
          o.used = o.used.filter((u) => u !== hi);
          o.placed[i] = null;
          if (o.firstLane === i) o.firstLane = o.placed.findIndex((p) => p);
          play('sfx_tap', 0.5);
        }
      });
    }
  });
  if (o.phase === 'place') {
    o.hand.forEach((h, i) => {
      if (o.used.includes(i)) return;
      const x = HAND_X[i];
      const y = 830 - (o.sel === i ? 30 : 0);
      drawCard(ctx, h.id, h.tier, x, y, SCW, SCH, G.t, {});
      if (o.sel === i) {
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 6;
        rr(ctx, x - 4, y - 4, SCW + 8, SCH + 8, 16);
        ctx.stroke();
      }
      addHit(x, y, SCW, SCH, () => {
        o.sel = o.sel === i ? -1 : i;
        play('sfx_tap', 0.6);
        // auto-place if a single free lane remains
        const free = o.placed.map((p, k) => (p ? -1 : k)).filter((k) => k >= 0);
        if (o.sel >= 0 && free.length === 1) {
          o.placed[free[0]] = o.hand[o.sel];
          o.used.push(o.sel);
          if (o.firstLane < 0) o.firstLane = free[0];
          o.sel = -1;
        }
      });
    });
    const ready = o.placed.every((p) => p);
    button(ctx, 210, 1090, 300, 110, '⚔', () => startReveal(o), { c1: '#ff8f6b', c2: '#d63a5a', disabled: !ready, size: 64 });
  } else if (revealAge > 2.2) {
    if (!o.reward) {
      o.reward = C.clashReward(G.state, o.result, L.todayKey(new Date()));
      markDirty();
      play(o.result.win ? 'sfx_levelup' : 'sfx_coins');
      haptic(o.result.win ? 'success' : 'tap');
      if (o.result.win) burst(360, 950, 80, RAINBOW, { size: 16, speed: 700 });
    }
    panel(ctx, 60, 830, 600, 260, { r: 40 });
    text(ctx, o.result.win ? '🏆' : '🤝', 160, 930, 90, '#fff');
    if (o.reward.pack >= 0) {
      drawImageFit(ctx, img('foil_pack'), 280, 850, 100, 150);
      text(ctx, seriesName(o.reward.pack), 500, 930, 30, '#ffe27a', { maxW: 220 });
    } else {
      drawImageFit(ctx, img('icon_coin'), 270, 870, 100, 100);
      text(ctx, '+' + o.reward.coins, 430, 920, 44, '#ffe27a');
    }
    drawImageFit(ctx, img('icon_starflake'), 270, 990, 70, 70);
    text(ctx, '+' + o.reward.flakes, 400, 1026, 36, '#9ff3ff');
    button(ctx, 210, 1110, 300, 110, '✔', () => {
      play('sfx_tap');
      const done = o.onDone;
      setMusic('music_shop');
      closeOverlay();
      if (done) done();
    }, { c1: '#6ff08e', c2: '#1f9e4a', size: 60 });
  }
}

// ---------- dispatch ----------
export function drawOverlay(ctx) {
  const o = G.overlay;
  if (!o) return;
  if (o.type === 'reward') drawReward(ctx, o);
  else if (o.type === 'pack') drawPack(ctx, o);
  else if (o.type === 'inspect') drawInspect(ctx, o);
  else if (o.type === 'polish') drawPolish(ctx, o);
  else if (o.type === 'clash') drawClash(ctx, o);
  else if (o.type === 'decor') drawDecorOverlay(ctx, o);
  else if (o.type === 'board') drawBoard(ctx, o);
  else if (o.type === 'missions') drawMissions(ctx, o);
}

export function updateOverlay(dt) {
  const o = G.overlay;
  if (o && o.type === 'clash' && o.phase === 'place') {
    o.time -= dt;
    if (o.time <= 0) startReveal(o);
  }
}

/** Returns true if the overlay captured this press as a drag. */
export function overlayDown(p) {
  const o = G.overlay;
  if (!o) return false;
  if (o.type === 'pack') return packDown(o, p);
  if (o.type === 'inspect') return inspectDown(o, p);
  if (o.type === 'polish') return polishDown(o, p);
  return false;
}
export function overlayMove(p) {
  const o = G.overlay;
  if (!o) return;
  if (o.type === 'pack') packMove(o, p);
  if (o.type === 'inspect') inspectMove(o, p);
  if (o.type === 'polish') polishMove(o, p);
}
export function overlayUp(p, moved) {
  const o = G.overlay;
  if (!o) return;
  if (o.type === 'pack' && !moved) packUp(o, p);
  else if (o.type === 'pack') o.lastX = null;
  if (o.type === 'inspect') inspectUp(o);
  if (o.type === 'polish') polishUp(o);
}
