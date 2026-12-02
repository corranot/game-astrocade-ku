/* Play-mode runtime: a portrait 720×1280 one-touch puzzle with explicit result-card pacing, optional settings, permanent progress, today's picture, golden pictures and session gifts (nothing is ever lost, no streaks, no leaderboard pressure). */
import { W, H, COL, INK, STAGE, VIEW } from './util.js';
import { LEVEL_ASSETS } from './levels.js';
import { loadMany } from './assets.js';
import { Level } from './level.js';
import * as UI from './ui.js';
import { isRtl as isRtlNow } from './strings.js';
import * as AU from './audio.js';
import { S, LEVEL_COUNT, HINT_MAX, totalStars, startRead, commit } from './save.js';
import { startEditor } from './editor.js';
import { TUNE, dayKey, weekKey, nextDayKey, dailyLevel, giftMeter, dayGift, qualityStep, goldenLevel } from './rules.js';
import { setFxQuality } from './fx.js';

export function start(mode = 'play') {
  if (typeof window.__RUB_CLEANUP === 'function') { try { window.__RUB_CLEANUP(); } catch (e) { /* stale run cleanup is best-effort */ } }
  window.__RUB_CLEANUP = null;
  if (mode === 'edit') return startEditor();
  const cv = document.getElementById('c');
  const g = cv.getContext('2d');
  let scr = 'loading', from = 'menu', settingsFrom = 'menu', pct = 0, time = 0, fade = 0, lv = null, busy = false, down = false, consumed = false, shownAt = -1e9, active = true, raf = 0;
  const ready = new Set();

  // a tall phone gets a taller canvas (up to 720x1640) instead of empty bands; the 1280 layout sits VIEW.oy lower in it
  const resize = () => {
    const iw = Math.max(1, window.innerWidth), ih = Math.max(1, window.innerHeight);
    VIEW.th = Math.round(Math.max(H, Math.min(1640, W * ih / iw))); VIEW.oy = (VIEW.th - H) / 2;
    if (cv.height !== Math.round(VIEW.th * resScale)) { cv.width = Math.round(W * resScale); cv.height = Math.round(VIEW.th * resScale); }
    const s = Math.min(iw / W, ih / VIEW.th);
    cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(VIEW.th * s) + 'px';
  };
  let resScale = 1;
  resize(); window.addEventListener('resize', resize);

  const show = (name) => { scr = name; fade = 0.24; shownAt = performance.now(); bgAsk = true; };
  const firstBelow = () => { const i = S.stars.findIndex((v) => v < 3); return i < 0 ? 0 : i + 1; };
  const playN = () => (S.reached > LEVEL_COUNT ? firstBelow() || 1 : Math.min(S.reached, LEVEL_COUNT));
  let giftT = 0, giftsGiven = 0, giftGot = null, bgAsk = true, bgTick = 0;   // seconds of play since the last gift and gifts handed over this session (rules.giftMeter); bgAsk: repaint the page behind the canvas
  // today's picture, worked out once per day (info() runs every frame); dayKey only changes at midnight, checked once a second
  let dayC = null, dayAt = -1;
  const daily = () => {
    const now = Math.floor(performance.now() / 1000);
    if (!dayC || now !== dayAt) { dayAt = now; const key = dayKey(); if (!dayC || dayC.key !== key) dayC = { key, n: dailyLevel(key, LEVEL_COUNT), tomorrowN: dailyLevel(nextDayKey(key), LEVEL_COUNT) }; }
    return { key: dayC.key, n: dayC.n, tomorrowN: dayC.tomorrowN, done: S.dailyDay === dayC.key, count: S.dailyN };
  };
  const info = () => ({ rec: S.rec, reached: S.reached, stars: S.stars, total: totalStars(), hints: S.hints, returning: S.reached > 1, playN: playN(), below: S.stars.filter((v) => v < 3).length, gags: S.gags, prefs: S.prefs, snowWorldSeen: S.snowWorldSeen, candyWorldSeen: S.candyWorldSeen, daily: daily(), ftue: S.ftue, gift: giftMeter(giftT, giftsGiven), giftGot, pullAfter: TUNE.pullAfter, week: S.week.k === weekKey() ? S.week.n : 0, weekRank });
  // weekly board: every fixed picture (today's too) adds one; the score goes up once at a time and its rank comes back for the card
  let weekRank = 0, weekSending = false, weekAgain = false;
  const sendWeek = () => {
    const api = window.lib && window.lib.addPlayerScoreToLeaderboard;
    if (typeof api !== 'function') return;
    if (weekSending) { weekAgain = true; return; }
    weekSending = true; weekAgain = false;
    const done = () => { weekSending = false; if (weekAgain) sendWeek(); };
    try {
      Promise.resolve(api(S.week.n, 1)).then((r) => { const k = r && Number(r.userRank); if (k > 0) weekRank = Math.floor(k); }, (e) => { try { window.lib.log('board: ' + String(e)); } catch (x) { /* optional log */ } }).then(done, done);
    } catch (e) { done(); }
  };

  function applyPrefs() {
    AU.configureAudio(S.prefs);
    if (lv) {
      lv.hapticsEnabled = S.prefs.haptics;
      lv.reducedMotion = S.prefs.reduceMotion;
      lv.fx.reducedMotion = S.prefs.reduceMotion; lv.wx.reducedMotion = S.prefs.reduceMotion;
      if (lv.rain) lv.rain.reducedMotion = S.prefs.reduceMotion;
      for (const thing of lv.things) thing.reducedMotion = S.prefs.reduceMotion;
    }
  }

  async function openLevel(n, mode = '') {
    AU.sfx('whoosh');
    if (busy) return;
    busy = true;
    if (!ready.has(n)) { show('loading'); pct = 0; await loadMany(LEVEL_ASSETS[n - 1], (p) => { pct = p; }); if (!active) return; ready.add(n); }
    if (!active) return;
    lv = new Level(n, onSolve, onGag, window.gameConfig, S.prefs);
    lv.daily = mode === 'daily'; lv.ftue = n === 1 && !S.ftue && !lv.daily && S.stars[0] === 0;   // once level 1 is solved the tour never returns, however the card was left
    lv.golden = !lv.daily && goldenLevel(n, dayKey());
    if (n >= 61 && !S.snowWorldSeen) { S.snowWorldSeen = true; commit(); }
    if (n >= 67 && !S.candyWorldSeen) { S.candyWorldSeen = true; commit(); }
    if (S.reached > 1) lv.touched = true;
    busy = false; show('play');
  }

  function onGag(n, ix) {
    if (S.gags[n - 1] & (1 << ix)) return false;
    S.gags[n - 1] |= (1 << ix); commit(); return true;
  }

  function onSolve(n, stars) {
    const wk = weekKey(); if (S.week.k !== wk) S.week = { k: wk, n: 0 };
    S.week.n++; sendWeek();
    const newDay = dayKey() > S.rec.day;   // the first picture solved on a day the player had not played yet
    // personal bests: a NEW RECORD moment for the fastest rub (from level 3, beating an earlier best) or for beating the best day's picture count
    if (lv) {
      const key = dayKey(), r = S.rec, took = Math.round(Math.max(0.1, lv.t - (lv.touchT0 == null ? 0 : lv.touchT0)) * 10) / 10;
      if (key > r.day) { r.day = key; r.dayN = 0; }   // days only move forward: a clock set back never opens a new day
      r.dayN++;
      if (n >= 3 && took < 600) { if (r.fast && took < r.fast) lv.record = { k: 'rec_fast', v: { s: took.toFixed(1) } }; if (!r.fast || took < r.fast) r.fast = took; }
      if (r.dayN > r.dayBest) { if (r.dayBest >= 3 && r.dayN === r.dayBest + 1 && !lv.record) lv.record = { k: 'rec_day', v: { n: r.dayN } }; r.dayBest = r.dayN; }
    }
    // every hint reward adds what fits under HINT_MAX and returns what was really added, so a label never promises hints that were not granted
    const addHints = (k) => { const h0 = S.hints; S.hints = Math.min(HINT_MAX, S.hints + k); return S.hints - h0; };
    if (lv && giftMeter(giftT, giftsGiven).due) { lv.gift = { open: false, t: 0, n: TUNE.giftHints }; giftT = 0; giftsGiven++; }
    // the seven-day gift strip: one more day played, its hints added (days are counted, never a streak)
    if (lv && newDay) { S.days++; const dg = dayGift(S.days); lv.dayGift = { day: dg.day, n: addHints(dg.hints) }; }
    if (lv && lv.golden) {
      // a golden picture pays one hint, once per level per day (replaying it is still golden, but free)
      const key = dayKey(), got = S.goldDay.slice(0, 10) === key ? S.goldDay.slice(11).split(',').filter(Boolean) : [];
      lv.goldPaid = !got.includes(String(n));
      if (lv.goldPaid) { got.push(String(n)); S.goldDay = key + ':' + got.join(','); addHints(1); }
    }
    if (lv && lv.daily) {
      // today's picture adds to the album count and a hint; it never changes campaign progress or stars
      const key = dayKey();
      lv.dailyGot = S.dailyDay !== key;
      if (lv.dailyGot) { S.dailyDay = key; S.dailyN++; addHints(TUNE.dailyHints); }
      commit(); return;
    }
    const worldStart = Math.floor((n - 1) / 6) * 6;
    const worldWasDone = S.stars.slice(worldStart, worldStart + 6).every((v) => v > 0);
    const first = S.stars[n - 1] === 0;
    S.stars[n - 1] = Math.max(S.stars[n - 1], stars);
    const worldNowDone = S.stars.slice(worldStart, worldStart + 6).every((v) => v > 0);
    if (lv) { lv.worldDone = !worldWasDone && worldNowDone; lv.firstFix = first && n === 1; }
    if (lv && lv.worldDone) lv.worldHint = addHints(1);
    S.reached = Math.max(S.reached, Math.min(LEVEL_COUNT + 1, n + 1));
    commit();
  }

  const go = {
    play: () => openLevel(playN()),
    map: () => { if (!busy) { UI.mapFocus(scr === 'play' && lv ? lv.n : Math.min(S.reached, LEVEL_COUNT)); show('map'); } },
    menu: () => { if (!busy) show('menu'); },
    settings: () => { if (!busy) { settingsFrom = scr; show('settings'); } },
    toggle: (key) => { if (Object.prototype.hasOwnProperty.call(S.prefs, key)) { S.prefs[key] = !S.prefs[key]; applyPrefs(); commit(); } },
    back: () => { if (!busy) show(scr === 'settings' ? settingsFrom : 'menu'); },
    level: (n) => openLevel(n),
    next: () => {
      go.gift();   // a gift box left unopened on the card is never lost
      if (lv && lv.ftue) { S.ftue = true; commit(); }
      if (lv && lv.daily) openLevel(playN()); else if (lv && lv.n >= LEVEL_COUNT) show('end'); else if (lv) openLevel(lv.n + 1);
    },
    daily: () => { if (busy) return; const d = daily(); if (!d.done) openLevel(d.n, 'daily'); },
    gift: () => {
      if (!lv || !lv.gift || lv.gift.open) return;
      lv.gift.open = true; lv.gift.t = lv.s; lv.gift.n = Math.min(HINT_MAX, S.hints + lv.gift.n) - S.hints; S.hints += lv.gift.n; commit();
      lv.fx.confetti(isRtlNow() ? 110 : 610, 760, 50); lv.fx.spark(isRtlNow() ? 110 : 610, 780, 14); AU.sfx('arp'); AU.sfx('star', 1.2);
    },
    skipFtue: () => { S.ftue = true; if (lv) lv.ftue = false; bgAsk = true; commit(); },
    replay: () => { go.gift(); if (lv) openLevel(lv.n); },
    // a full gift box can be opened straight from its HUD cell (it is handed over on the next solved picture otherwise)
    giftCell: () => {
      if (!lv || lv.fixed || !giftMeter(giftT, giftsGiven).due) return;
      const h0 = S.hints; S.hints = Math.min(HINT_MAX, S.hints + TUNE.giftHints); giftT = 0; giftsGiven++; giftGot = { t: time, n: S.hints - h0 }; commit();
      lv.fx.confetti(275, 1180, 40); lv.fx.spark(275, 1190, 12); AU.sfx('arp'); AU.sfx('star', 1.2);
    },
    share: () => {
      if (!lv || !lv.fixed) return;
      lv.autoOff = true;   // a player who shares stays on this card until they tap NEXT
      const report = (e) => { try { window.lib.log('world share failed: ' + String(e)); } catch (ignored) { /* optional log */ } };
      try { Promise.resolve(lv.worldEnd && !lv.daily ? UI.shareWorld(lv, S.rec) : UI.shareWeek(S.week.n)).catch(report); } catch (e) { report(e); }
    },
    shareAll: () => {
      const report = (e) => { try { window.lib.log('share failed: ' + String(e)); } catch (ignored) { /* optional log */ } };
      try { Promise.resolve(UI.shareAll()).catch(report); } catch (e) { report(e); }
    },
    more: () => { const n = firstBelow(); if (!busy && n) { UI.mapFocus(n); show('map'); } },
    hint: () => { if (lv && !lv.fixed && S.hints > 0) { S.hints--; lv.hint(); commit(); } },
  };

  const pos = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * VIEW.th / r.height - VIEW.oy };
  };

  const onDown = (e) => {
    AU.unlock(); down = true; consumed = false; if (lv) lv.autoS = 0;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* pointer capture is optional */ }
    if (busy || scr === 'loading') { consumed = true; return; }
    const p = pos(e), h = UI.pick(p);
    if (h) { consumed = true; if (h.fn !== go.play && performance.now() - shownAt < 320) return; AU.sfx('tap'); h.fn(); return; }
    if (scr === 'menu') { consumed = true; go.play(); return; }
    if (scr === 'play' && lv && UI.wipeGrab(lv, p)) { wiping = true; consumed = true; lv.wipeAuto = false; lv.wipeK = UI.wipeAt(p); AU.sfx('tap'); return; }
    if (scr === 'play' && lv) lv.down(p);
  };
  let wiping = false;   // a finger holds the before/after handle
  const onMove = (e) => { if (down && wiping && lv) { lv.wipeK = UI.wipeAt(pos(e)); if (Math.abs(lv.wipeK - (lv.wipeTick ?? 2)) > 0.045) { lv.wipeTick = lv.wipeK; AU.sfx('tick', 1.35 + lv.wipeK * 0.5, 0.32); } } else if (down && !consumed && scr === 'play' && lv) lv.move(pos(e)); };
  const release = () => { down = false; wiping = false; if (lv) { lv.up(); lv.autoS = 0; } };
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
  cv.addEventListener('lostpointercapture', release);   // a lift the host swallowed must not hold the card's auto NEXT forever

  const bgS = document.createElement('canvas'); bgS.width = 1; bgS.height = 2; const bgC = bgS.getContext('2d', { willReadFrequently: true });
  let prev = performance.now(), slowSec = 0, quality = 2;
  function applyQuality() {
    setFxQuality(quality >= 2 ? 1 : 0.5);
    resScale = quality >= 1 ? 1 : 0.75;
    if (cv.width !== Math.round(W * resScale)) { cv.width = Math.round(W * resScale); cv.height = Math.round(VIEW.th * resScale); }
  }
  /** Copies a square of the solved scene, centred on the fixed thing, into a small canvas for the world poster (drawImage only: the game canvas is never read back). */
  function snapScene(l) {
    try {
      const side = 560, who = l.main || l.things.find((o) => o.role === 'actor') || l.target, c0 = who ? who.center(l.t) : { x: 360, y: 640 }, c = { x: c0.x, y: c0.y - (l.curLift || 0) };   // the happy hero, where it stands once the scene has panned up
      const sx = Math.max(STAGE.x, Math.min(STAGE.x + STAGE.w - side, c.x - side / 2)), sy = Math.max(STAGE.y, Math.min(STAGE.y + STAGE.h - side, c.y - side / 2));
      const sn = document.createElement('canvas'); sn.width = sn.height = 112;
      sn.getContext('2d').drawImage(cv, sx * resScale, (sy + VIEW.oy) * resScale, side * resScale, side * resScale, 0, 0, 112, 112);
      UI.snaps.set(l.n, sn);
    } catch (e) { /* the poster falls back to the scene's background */ }
  }
  /** Copies the scene as the player found it into a canvas of the same sharpness, for the before/after handle on the finished picture (drawImage only). */
  function snapBefore(l) {
    try {
      const fh = STAGE.h + 2 * VIEW.oy;   // the whole picture frame (taller on a tall phone), which starts at canvas y STAGE.y
      const b = document.createElement('canvas'); b.width = Math.round(STAGE.w * resScale); b.height = Math.round(fh * resScale);
      b.getContext('2d').drawImage(cv, STAGE.x * resScale, STAGE.y * resScale, STAGE.w * resScale, fh * resScale, 0, 0, b.width, b.height);
      l.before = b;
    } catch (e) { l.before = null; /* no handle on this picture */ }
  }
  function frame(now) {
    if (!active) return;
    const raw = (now - prev) / 1000, dt = Math.max(0, Math.min(0.11, raw));   // a first frame stamped before prev must not run time backwards
    prev = now; time += dt;
    // ADAPTIVE QUALITY: frames slower than TUNE.fpsLow for TUNE.fpsWindow s of play drop one step (fewer particles, then 0.75 resolution); a long gap (tab hidden, loading) is ignored
    if ((scr === 'play' || scr === 'menu') && raw > 0 && raw < 0.5) {
      slowSec = raw > 1 / TUNE.fpsLow ? slowSec + raw : Math.max(0, slowSec - raw * 0.5);
      const q = qualityStep(quality, slowSec);
      if (q !== quality) { quality = q; slowSec = 0; applyQuality(); }
    }
    g.setTransform(resScale, 0, 0, resScale, 0, VIEW.oy * resScale);
    UI.hits.length = 0;
    const uiTime = S.prefs.reduceMotion ? (scr === 'menu' ? 3.5 : 0) : time;
    g.fillStyle = scr === 'loading' ? INK : COL.bg; g.fillRect(0, -VIEW.oy, W, VIEW.th);
    if (scr === 'loading') UI.drawLoading(g, pct, uiTime);
    else if (scr === 'menu') UI.drawMenu(g, uiTime, info(), go);
    else if (scr === 'map') UI.drawMap(g, uiTime, info(), go);
    else if (scr === 'settings') UI.drawSettings(g, uiTime, S.prefs, go);
    else if (scr === 'end') UI.drawEnd(g, uiTime, dt, info(), go);
    else if (scr === 'play' && lv) {
      lv.update(dt); lv.draw(g); giftT += dt;
      // the solved picture flows into the next one: NEXT's bar runs down while nobody touches the screen, then it opens by itself (no card is an end)
      if (lv.resultReady() && !lv.ftue && !lv.autoOff && !down && !busy && lv.n < LEVEL_COUNT && (lv.autoS = (lv.autoS || 0) + dt) > UI.autoSec(lv)) { lv.autoOff = true; go.next(); }
      if (lv.before === undefined) { if (lv.fixed || (lv.n <= 2 && !lv.touched)) lv.before = null; else snapBefore(lv); }   // the picture as it was found, on its first frame; none while the coach hand is on it
      UI.drawWipe(g, lv, dt, wiping);
      if (lv.fixed && lv.s >= 1.15 && !lv.snapped) { lv.snapped = true; snapScene(lv); }   // the happy scene, before the HUD and card cover it: the world poster's picture of this level
      const inf = info();
      UI.drawHud(g, lv, uiTime, inf, go); UI.drawResult(g, lv, uiTime, go, inf);
      if (lv.ftue && !S.ftue) { UI.drawFtue(g, lv, uiTime, go); if ((bgTick += dt) > 0.5) { bgTick = 0; bgAsk = true; } }   // the tour's dim fades in and out: the page behind follows it
    }
    // the page behind the canvas (the bars above and below it on tall phones) takes the screen's own top and bottom colours, so the scene runs to the screen edges
    // (the two pixels are copied to a tiny scratch canvas and read there, so the game canvas itself is never read back)
    // other screens keep the 1280 layout: the strips above and below it continue its own top and bottom rows
    if (VIEW.oy > 0 && scr !== 'play') { const o = Math.round(VIEW.oy * resScale), h0 = Math.round(H * resScale); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cv, 0, o + 1, cv.width, 1, 0, 0, cv.width, o + 1); g.drawImage(cv, 0, o + h0 - 2, cv.width, 1, 0, o + h0 - 1, cv.width, cv.height - o - h0 + 1); g.setTransform(resScale, 0, 0, resScale, 0, VIEW.oy * resScale); }
    if (bgAsk) { bgAsk = false; try { bgC.drawImage(cv, 8, 2, 1, 1, 0, 0, 1, 1); bgC.drawImage(cv, 8, cv.height - 3, 1, 1, 0, 1, 1, 1); const d = bgC.getImageData(0, 0, 1, 2).data; document.body.style.background = 'linear-gradient(rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ') 50%,rgb(' + d[4] + ',' + d[5] + ',' + d[6] + ') 50%)'; } catch (e) { document.body.style.background = ''; } }
    if (fade > 0) { fade -= dt; g.globalAlpha = Math.max(0, fade / 0.24); g.fillStyle = INK; g.fillRect(0, -VIEW.oy, W, VIEW.th); g.globalAlpha = 1; }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  window.__RUB_CLEANUP = () => {
    active = false; down = false; cancelAnimationFrame(raf); window.removeEventListener('resize', resize);
    cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove);
    cv.removeEventListener('pointerup', release); cv.removeEventListener('pointercancel', release); cv.removeEventListener('lostpointercapture', release);
    AU.configureAudio({ music: false, effects: false }); document.body.style.background = '';
  };

  if (window.__RUB_DEV) {
    window.__rub = () => ({ scr, n: lv ? lv.n : 0, fixed: lv ? lv.fixed : false, result: lv ? lv.resultReady() : false, errors: lv ? lv.errors : 0, stars: lv ? lv.stars : 0, progress: lv ? lv.progress() : 0, reached: S.reached, prefs: { ...S.prefs } });
    window.__rubS = S; window.__rubGift = (sec) => { giftT = sec; }; window.__rubQ = (q) => { if (q != null) { quality = q; applyQuality(); } return { quality, resScale, slowSec, giftT, giftsGiven }; }; window.__rubGo = (n, mode) => { if (mode !== 'daily') S.reached = Math.max(S.reached, n); openLevel(n, mode); }; window.__rubGoFn = go; window.__rubLv = () => lv; window.__rubHits = () => UI.hits.map((h) => ({ x: h.x, y: h.y, w: h.w, h: h.h, fn: h.fn.name }));
  }

  startRead().then(() => { if (active) applyPrefs(); });
  applyPrefs();
  return loadMany(LEVEL_ASSETS[0], (p) => { pct = p; }).then(() => {
    if (!active) return;
    ready.add(1); show('menu');
    // the level PLAY opens and today's picture (and tomorrow's teaser) load first, then the rest in order
    (async () => {
      const d = daily(), first = [playN(), d.n, d.tomorrowN].filter((n) => n > 1), order = [...new Set([...first, ...Array.from({ length: LEVEL_COUNT - 1 }, (_, i) => i + 2)])];
      for (const n of order) { if (!active) return; if (ready.has(n)) continue; await loadMany(LEVEL_ASSETS[n - 1]); if (active) ready.add(n); }
    })();
  });
}
