// Lightweight VFX layer over the unchanged WebAssembly game. Game event ids arrive from the existing JS bridge.
// id 0 = coin pickup, 2 = park/impact, 3 = grab/impact, 4 = raid sting, 7 = police alarm, 9 = rebirth fanfare.
// Reuses a single 720x1280 canvas and a bounded particle pool; no per-frame DOM layout work.
import { FX, makeGate, stepShake, engineLevel, needsRumbleUpdate } from './fx_logic.js';

const WORDS = {
  en: { grab: 'GRAB!', parked: 'PARKED!', raid: 'RAID!', coin: 'COINS' },
  id: { grab: 'DAPAT!', parked: 'TERPARKIR!', raid: 'RAMPASAN!', coin: 'KOIN' },
  es: { grab: '\u00a1ATRAPADO!', parked: '\u00a1APARCADO!', raid: '\u00a1ASALTO!', coin: 'MONEDAS' },
  fr: { grab: 'ATTRAP\u00c9!', parked: 'GAR\u00c9E!', raid: 'RAID!', coin: 'PI\u00c8CES' },
  vi: { grab: 'B\u1eaeT \u0110\u01af\u1ee2C!', parked: '\u0110\u00c3 \u0110\u1eacU!', raid: '\u0110\u1ed8T K\u00cdCH!', coin: 'XU' },
  bn: { grab: '\u09a7\u09b0\u09be \u09b9\u09df\u09c7\u099b\u09c7!', parked: '\u09aa\u09be\u09b0\u09cd\u0995 \u09b9\u09df\u09c7\u099b\u09c7!', raid: '\u09b9\u09be\u09a8\u09be!', coin: '\u0995\u09df\u09c7\u09a8' },
  hi: { grab: '\u092a\u0915\u0921\u093c \u0932\u093f\u092f\u093e!', parked: '\u092a\u093e\u0930\u094d\u0915 \u0939\u094b \u0917\u092f\u093e!', raid: '\u0927\u093e\u0935\u093e!', coin: '\u0938\u093f\u0915\u094d\u0915\u0947' },
  ar: { grab: '\u062a\u0645 \u0627\u0644\u0625\u0645\u0633\u0627\u0643!', parked: '\u062a\u0645 \u0627\u0644\u0631\u0643\u0646!', raid: '\u0645\u062f\u0627\u0647\u0645\u0629!', coin: '\u0639\u0645\u0644\u0627\u062a' },
};

export function installPolish() {
  if (window.__polishInstalled) return;
  window.__polishInstalled = true;
  const cv = document.getElementById('glcanvas');
  const allow = makeGate();
  const overlay = document.createElement('canvas');
  overlay.width = 720; overlay.height = 1280;
  overlay.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:3';
  document.body.appendChild(overlay);
  window.__fxCanvas = overlay;
  const ctx = overlay.getContext('2d');

  let shake = 0, flash = 0, flashColor = '255,210,60', siren = 0, last = performance.now(), wasShaking = false;
  let rumble = null, rumbleAt = 0, edgeLines = 0, lightBurst = 0, popLife = 0, popText = '', bannerLife = 0, bannerText = '', overlayVisible = false;
  const bits = [], pool = [];
  const COLORS = ['#ffd23c', '#ff5e7e', '#4fd1ff', '#7dff6a', '#ffffff', '#ff9f1c'];
  const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reducedMotion = !!(motionQuery && motionQuery.matches);
  if (motionQuery) {
    const onMotionChange = (e) => { reducedMotion = e.matches; if (reducedMotion) { shake = 0; flash = 0; siren = 0; edgeLines = 0; lightBurst = 0; bits.length = 0; pool.length = 0; } };
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
    else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);
  }

  function haptic(h) { try { lib.haptics.play(h); } catch (_) {} }
  function play(id, rate = 1, volume = 0.35, delay = 0) { try { window.__sacPlayExtraSfx?.(id, rate, volume, delay); } catch (_) {} }
  function lang() {
    const m = /[?&]lang=([a-z]{2})/.exec(location.search || '');
    const l = (m ? m[1] : (navigator.language || 'en')).slice(0, 2).toLowerCase();
    return WORDS[l] || WORDS.en;
  }
  const localeMatch = /[?&]lang=([a-z]{2})/.exec(location.search || '');
  const isRTL = ((localeMatch ? localeMatch[1] : (navigator.language || 'en')).slice(0, 2).toLowerCase() === 'ar');
  function spawn(p) {
    if (bits.length >= 160) return;
    const b = pool.pop() || {};
    Object.assign(b, p); bits.push(b);
  }
  function removeParticle(i) { const b = bits[i]; bits.splice(i, 1); if (pool.length < 180) pool.push(b); }
  function confetti(n, x = 360, y = 520) {
    if (reducedMotion) return;
    for (let i = 0; i < n && bits.length < 160; i++) {
      spawn({ kind: 'confetti', x: x + (Math.random() - 0.5) * 300, y: y + (Math.random() - 0.5) * 100,
        vx: (Math.random() - 0.5) * 800, vy: -350 - Math.random() * 650, r: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 14, w: 9 + Math.random() * 10, h: 5 + Math.random() * 6,
        c: COLORS[(Math.random() * COLORS.length) | 0], life: 1.25 + Math.random() * 0.6 });
    }
  }
  function sparkRing() {
    if (reducedMotion) return;
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI * 2 / 18, speed = 180 + (i % 3) * 35;
      spawn({ kind: 'spark', x: 360 + Math.cos(a) * 8, y: 610 + Math.sin(a) * 8,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: a, vr: 0, w: 20, h: 3,
        c: i % 3 ? '#fff3a1' : '#ffd23c', life: 0.42 });
    }
  }
  function coinFountain() {
    if (reducedMotion) return;
    for (let i = 0; i < 26; i++) {
      const a = (-Math.PI * 0.88) + (Math.PI * 0.76 * i / 25), speed = 260 + (i % 5) * 46;
      spawn({ kind: 'coin', x: 360 + (Math.random() - 0.5) * 48, y: 780,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 140, r: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 10, w: 10 + Math.random() * 5, h: 10 + Math.random() * 5,
        c: '#ffd23c', life: 1.15 + Math.random() * 0.4 });
    }
  }
  function fanfare() { play(9, 1, 0.42); }
  function roundedRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  window.__polishBurst = function (n = 36) {
    if (reducedMotion) return;
    confetti(n); flash = Math.max(flash, 0.3); flashColor = '255,210,60'; lightBurst = Math.max(lightBurst, 0.5);
  };
  window.__showCollectorMilestone = function (count) {
    const w = lang();
    bannerText = `${count} ${w.parked}`; bannerLife = 2.5;
    window.__polishBurst(64); fanfare();
  };
  window.__showCoinMilestone = function (count) {
    bannerText = `${count} ${lang().coin}!`; bannerLife = 2.1;
    if (!reducedMotion) { flash = Math.max(flash, 0.34); flashColor = '255,210,60'; confetti(24, 360, 560); }
    play(1, 1.05, 0.34);
  };
  window.__polishChest = function () { window.__polishBurst(54); fanfare(); };

  window.__sacFx = function (id) {
    const now = performance.now();
    if (!allow(id, now)) return;
    const fx = FX[id]; if (!fx) return;
    if (fx.haptic) haptic(fx.haptic);
    if (!reducedMotion && fx.shake) shake = Math.max(shake, fx.shake);
    if (!reducedMotion && fx.flash) { flash = Math.max(flash, fx.flashAmt); flashColor = fx.flash === 'red' ? '255,40,60' : '255,210,60'; }
    if (fx.confetti) confetti(fx.confetti);

    // The IDs are the game's existing effects: 3 grab, 2 park, 4 raid, 7 police, 9 rebirth.
    if (id === 3) { sparkRing(); if (!reducedMotion) { popText = lang().grab; popLife = 0.82; } play(6, 1.08, 0.34); }
    if (id === 2) {
      coinFountain(); flashColor = '255,210,60'; flash = Math.max(flash, reducedMotion ? 0 : 0.22);
      for (let k = 0; k < 5; k++) play(0, 0.88 + k * 0.12, 0.17, k * 0.055);
    }
    if (!reducedMotion && (id === 4 || id === 7)) edgeLines = Math.max(edgeLines, id === 7 ? 1.5 : 1.05);
    if (id === 9) { lightBurst = Math.max(lightBurst, reducedMotion ? 0 : 1); window.__polishBurst(72); }
  };

  window.__sacFrame = function (M) {
    const paused = M(5) > 0.5;
    siren = !reducedMotion && M(2) > 0.5 && !paused ? Math.min(1, siren + 0.05) : Math.max(0, siren - 0.05);
    if (siren > 0.15 && !reducedMotion) edgeLines = Math.max(edgeLines, 0.12);
    const lvl = engineLevel(M(3), paused || document.hidden);
    const now = performance.now();
    if (needsRumbleUpdate(rumble, lvl, now - rumbleAt)) {
      try { if (lvl) lib.haptics.start(lvl); else lib.haptics.stop(); } catch (_) {}
      rumble = lvl; rumbleAt = now;
    }
  };

  function frame(nowMs) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.11, (nowMs - last) / 1000); last = nowMs;
    const t = nowMs / 1000;
    const s = stepShake(shake, dt, t); shake = s.amp;
    if (cv && (shake > 0.3 || wasShaking)) { cv.style.transform = shake > 0.3 ? `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)` : ''; wasShaking = shake > 0.3; }
    const hasVfx = flash > 0.01 || lightBurst > 0.01 || siren > 0.01 || edgeLines > 0.01 || bits.length > 0 || popLife > 0 || bannerLife > 0;
    if (!hasVfx) { if (overlayVisible) { ctx.clearRect(0, 0, 720, 1280); overlayVisible = false; } return; }
    ctx.clearRect(0, 0, 720, 1280); overlayVisible = true;
    if (flash > 0.01) {
      const g = ctx.createRadialGradient(360, 640, 200, 360, 640, 820);
      g.addColorStop(0, `rgba(${flashColor},${(flash * 0.28).toFixed(3)})`);
      g.addColorStop(1, `rgba(${flashColor},${flash.toFixed(3)})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 1280); flash *= Math.exp(-dt * 5);
    } else flash = 0;
    if (lightBurst > 0.01) {
      const g = ctx.createRadialGradient(360, 625, 6, 360, 625, 880);
      g.addColorStop(0, `rgba(255,255,255,${(lightBurst * 0.68).toFixed(3)})`);
      g.addColorStop(0.35, `rgba(255,238,176,${(lightBurst * 0.28).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255,238,176,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 1280); lightBurst *= Math.exp(-dt * 4.2);
    }
    if (siren > 0.01) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 9), col = pulse > 0.5 ? '255,40,60' : '60,120,255';
      const g = ctx.createRadialGradient(360, 640, 380, 360, 640, 760);
      g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${(siren * 0.32 * (0.5 + pulse * 0.5)).toFixed(3)})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 1280);
    }
    if (edgeLines > 0.01 && !reducedMotion) {
      ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.5, edgeLines * 0.32).toFixed(3)})`; ctx.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        const y = ((t * 820 + i * 157) % 1130) + 70, len = 24 + ((i * 17) % 40);
        ctx.beginPath(); ctx.moveTo(2, y); ctx.lineTo(len, y + 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(718, y + 42); ctx.lineTo(720 - len, y + 22); ctx.stroke();
      }
      ctx.restore(); edgeLines = Math.max(0, edgeLines - dt * 0.9);
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; b.vy += (b.kind === 'coin' ? 780 : 1200) * dt; b.vx *= 1 - dt * 1.1;
      b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; b.life -= dt;
      if (b.life <= 0 || b.y > 1320 || b.x < -60 || b.x > 780) { removeParticle(i); continue; }
      ctx.save(); ctx.globalAlpha = Math.min(1, b.life * (b.kind === 'spark' ? 3 : 2)); ctx.translate(b.x, b.y); ctx.rotate(b.r);
      if (b.kind === 'spark') { ctx.strokeStyle = b.c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-b.w / 2, 0); ctx.lineTo(b.w / 2, 0); ctx.stroke(); }
      else if (b.kind === 'coin') { ctx.fillStyle = b.c; ctx.beginPath(); ctx.ellipse(0, 0, b.w / 2, b.h / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff3a1'; ctx.lineWidth = 2; ctx.stroke(); }
      else { ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.r * 1.7)) + 1); }
      ctx.restore();
    }
    if (popLife > 0) {
      const p = Math.min(1, popLife / 0.24); ctx.save(); ctx.globalAlpha = Math.min(1, popLife * 2.2);
      ctx.translate(360, 610 - (0.82 - popLife) * 70); ctx.scale(0.86 + 0.14 * p, 0.86 + 0.14 * p);
      ctx.direction = isRTL ? 'rtl' : 'ltr'; ctx.font = isRTL ? '700 56px "Noto Naskh Arabic",FreeSerif,serif' : '900 56px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(25,35,60,.88)'; ctx.fillStyle = '#ffe066';
      ctx.strokeText(popText, 0, 0); ctx.fillText(popText, 0, 0); ctx.restore(); popLife = Math.max(0, popLife - dt);
    }
    if (bannerLife > 0) {
      const alpha = reducedMotion ? 1 : Math.min(1, bannerLife * 2), width = 480, x = 120, y = 275;
      ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = 'rgba(36,55,96,.93)'; ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 5;
      roundedRect(x, y, width, 112, 28); ctx.fill(); ctx.stroke();
      ctx.direction = isRTL ? 'rtl' : 'ltr'; ctx.textAlign = 'center'; ctx.font = isRTL ? '700 42px "Noto Naskh Arabic",FreeSerif,serif' : '900 42px system-ui,sans-serif'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(20,34,72,.9)'; ctx.fillStyle = '#ffe066';
      ctx.strokeText(bannerText, 360, y + 70); ctx.fillText(bannerText, 360, y + 70); ctx.restore(); bannerLife = Math.max(0, bannerLife - dt);
    }
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { try { lib.haptics.stop(); } catch (_) {} rumble = null; }
  });
}
