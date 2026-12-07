/* Pure, DOM-free Bus Telolet rules. UMD-compatible so the production iframe bundler can load it as a classic script. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.BTLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function nearMissTier(prevDs, ds, dx, wid, busV, vehV) {
    if (!(prevDs > 0 && ds <= 0)) return 0;
    if (busV < 11 || busV - vehV < 2.5) return 0;
    const gap = Math.abs(dx) - (2.5 + wid) / 2;
    if (gap < 0 || gap > 0.95) return 0;
    return gap < 0.45 ? 2 : 1;
  }
  function nearMissPay(chain, tier) {
    return Math.min(chain, 8) * (tier === 2 ? 150 : 80);
  }

  const STICKERS = [
    ['s_shift', '🚌'], ['s_tel5', '📯'], ['s_tel10', '🔥'], ['s_near', '💨'],
    ['s_near5', '⚡'], ['s_rival', '🏁'], ['s_boss', '👑'], ['s_rain', '🌧️'],
    ['s_night', '🌙'], ['s_perf', '⭐'], ['s_km', '🛣️'], ['s_rich', '💰'], ['s_route', '🗺️'],
    ['s_event', '🎉'],
  ];
  function stickersEarned(c) {
    const ok = {
      s_shift: c.shifts >= 1,
      s_tel5: c.combo >= 5,
      s_tel10: c.combo >= 10,
      s_near: c.near >= 1,
      s_near5: c.chain >= 5,
      s_rival: c.rw >= 1,
      s_boss: c.rw >= 5,
      s_rain: c.rain,
      s_night: c.night,
      s_perf: c.perfect >= 10,
      s_km: c.km >= 10000,
      s_rich: c.earn >= 50000,
      s_route: c.route,
      s_event: !!c.event,
    };
    return STICKERS.map((x) => x[0]).filter((k) => ok[k] && !(c.have || []).includes(k));
  }
  /* rival boss ladder: every win promotes the next rival */
  const BOSSES = ['Si Kancil', 'Raja Pantura', 'Bos Terminal', 'Sultan Jalanan', 'Legenda Telolet'];
  function bossFor(wins) {
    const tier = Math.min(wins, BOSSES.length - 1);
    return { name: BOSSES[tier], tier, pay: 5000 + 2500 * tier, speed: 0.93 + 0.025 * tier };
  }
  /* daily streak: driving on consecutive days pays a growing bonus (capped at day 7) */
  function dayNum(k) {
    const [y, m, d] = String(k).split('-').map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / 864e5);
  }
  function streakNext(prevKey, prevStreak, todayK) {
    if (prevKey === todayK) return { streak: prevStreak || 1, reward: 0 };
    const gap = prevKey ? dayNum(todayK) - dayNum(prevKey) : 99;
    const streak = gap === 1 ? Math.min((prevStreak || 0) + 1, 999) : 1;
    return { streak, reward: 1000 * Math.min(streak, 7) };
  }
  /* colour-blind helper: every stop colour also has a shape */
  const STOP_GLYPH = ['\u25B2', '\u25CF', '\u25A0', '\u25C6'];
  /* LIVE EVENTS (calendar, no server): [id, emoji, earnings multiplier] for a date */
  const EID = ['2025-3-31', '2026-3-20', '2027-3-10', '2028-2-27', '2029-2-14', '2030-2-5'];
  function eventFor(y, m, d) {
    const n = dayNum(y + '-' + m + '-' + d);
    for (const e of EID) {
      const k = dayNum(e) - n;
      if (k <= 10 && k >= -3) return ['ev_mudik', '\u{1F54C}', 1.25];
    }
    if (m === 8 && d >= 10 && d <= 24) return ['ev_merdeka', '\u{1F1EE}\u{1F1E9}', 1.17];
    if ((m === 12 && d >= 24) || (m === 1 && d <= 2)) return ['ev_newyear', '\u{1F386}', 1.2];
    return null;
  }
  const DAILY_ROUTES = [
    { key: 'dr_rice', biome: 'rice', night: false, emoji: '\u{1F33E}' },
    { key: 'dr_beach', biome: 'beach', night: false, emoji: '\u{1F3D6}\u{FE0F}' },
    { key: 'dr_city', biome: 'city', night: true, emoji: '\u{1F303}' },
    { key: 'dr_mountain', biome: 'mount', night: false, emoji: '\u{26F0}\u{FE0F}' },
    { key: 'dr_market', biome: 'market', night: false, emoji: '\u{1F3EE}' },
  ];
  function dailyRouteFor(dayKey, bonus = 8000) {
    const n = dayNum(dayKey);
    const i = ((n % DAILY_ROUTES.length) + DAILY_ROUTES.length) % DAILY_ROUTES.length;
    return { ...DAILY_ROUTES[i], day: dayKey, bonus };
  }
  function dailyRoutePayout(paidDay, route) {
    if (!route || !route.day || paidDay === route.day) return null;
    return { day: route.day, coins: route.bonus };
  }
  // 2. Early-match pacing director: shapes the first 90 s without changing rules.
//    pacing(t) -> { weakShare, aggro, protect } for spawn mix / AI aggression / player protection.
function pacing(t, o = {}) {
  const c = Object.assign({ calm: 20, firstThreat: 45, protectEnd: 90 }, o);
  if (t < c.calm) return { weakShare: 0.6, aggro: 0, protect: 1 };
  if (t < c.firstThreat)
    return {
      weakShare: 0.45,
      aggro: ((t - c.calm) / (c.firstThreat - c.calm)) * 0.5,
      protect: 0.6,
    };
  if (t < c.protectEnd)
    return {
      weakShare: 0.3,
      aggro: 0.5 + ((t - c.firstThreat) / (c.protectEnd - c.firstThreat)) * 0.5,
      protect: 0.3,
    };
  return { weakShare: 0.2, aggro: 1, protect: 0 };
}

// 3. Encounter router: if no rival is near for `alone` seconds, ask for one to be sent
//    to a point between near[0] and near[1] from the player. tick(dt, nearestDist) -> distance or 0.
function createEncounterRouter(o = {}, rnd = Math.random) {
  const c = Object.assign({ alone: 4, radius: 650, near: [400, 650], cooldown: [5, 7] }, o);
  let lonely = 0,
    cool = 0;
  return {
    tick(dt, nearest) {
      cool = Math.max(0, cool - dt);
      lonely = nearest > c.radius ? lonely + dt : 0;
      if (lonely < c.alone || cool > 0) return 0;
      lonely = 0;
      cool = c.cooldown[0] + rnd() * (c.cooldown[1] - c.cooldown[0]);
      return c.near[0] + rnd() * (c.near[1] - c.near[0]);
    },
  };
}

  // 8. Pickup pitch ramp: rapid pickups climb in pitch (max +0.3 within 0.5 s).
function createPitchRamp(win = 0.5, step = 0.05, max = 0.3) {
  const times = new Float64Array(16);
  let head = 0,
    n = 0;
  return {
    next(now) {
      times[head] = now;
      head = (head + 1) % times.length;
      n = Math.min(n + 1, times.length);
      let k = 0;
      for (let i = 0; i < n; i++) if (now - times[i] <= win) k++;
      return 1 + Math.min((k - 1) * step, max);
    },
  };
}


  const SAVE_V = 1;
  function defaultSave() {
    return {
      v: SAVE_V, coins: 0, best: 0, bestDist: 0, bestCombo: 0, total: 0, shifts: 0,
      lang: null, langOrder: null, liv: 0, horn: 1, ownLiv: [0], ownHorn: [0, 1],
      up: { tank: 0, brake: 0, cap: 0, tip: 0 }, tut: { swipe: 0, brake: 0, tel: 0 },
      snd: 1, mus: 1, vib: 1, mis: { day: '', list: [] },
      stats: { km: 0, riders: 0, perfect: 0 }, pend: 0, used: [], stk: [], ds: '', dsN: 0, rw: 0, drPaid: '', drOn: 1,
    };
  }
  function sanitizeSave(o, languages, stickerIds) {
    const d = defaultSave();
    if (!o || typeof o !== 'object') return d;
    const clampN = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const num = (x, dv) => {
      x = Number(x);
      return Number.isFinite(x) ? Math.max(0, Math.round(x)) : dv;
    };
    const lang = o.lang === 'pt' ? 'bn' : o.lang;
    const order = Array.isArray(o.langOrder) ? o.langOrder.map((l) => l === 'pt' ? 'bn' : l) : null;
    if (languages.includes(lang)) d.lang = lang;
    if (order && order.length === 7 && languages.every((l) => order.includes(l))) d.langOrder = order.slice();
    for (const k of ['coins', 'best', 'bestDist', 'bestCombo', 'total', 'shifts']) d[k] = num(o[k], 0);
    d.liv = clampN(num(o.liv, 0), 0, 8);
    d.horn = clampN(num(o.horn, 1), 0, 5);
    if (Array.isArray(o.ownLiv)) d.ownLiv = [...new Set([0, ...o.ownLiv.map((x) => clampN(num(x, 0), 0, 8))])];
    if (Array.isArray(o.ownHorn)) d.ownHorn = [...new Set([0, 1, ...o.ownHorn.map((x) => clampN(num(x, 0), 0, 5))])];
    if (!d.ownLiv.includes(d.liv)) d.liv = 0;
    if (!d.ownHorn.includes(d.horn)) d.horn = 1;
    if (o.up) for (const k in d.up) d.up[k] = clampN(num(o.up[k], 0), 0, 5);
    if (o.tut) for (const k in d.tut) d.tut[k] = o.tut[k] ? 1 : 0;
    d.snd = o.snd === 0 ? 0 : 1; d.mus = o.mus === 0 ? 0 : 1; d.vib = o.vib === 0 ? 0 : 1;
    if (o.mis && typeof o.mis.day === 'string' && Array.isArray(o.mis.list))
      d.mis = { day: o.mis.day, list: o.mis.list.slice(0, 3).map((m) => ({
        k: String(m.k || 'm_pass'), n: num(m.n, 1), p: num(m.p, 0), c: m.c ? 1 : 0, r: num(m.r, 5000),
      })) };
    if (o.stats) for (const k in d.stats) d.stats[k] = num(o.stats[k], 0);
    d.pend = num(o.pend, 0);
    if (Array.isArray(o.stk)) d.stk = [...new Set(o.stk.filter((k) => stickerIds.includes(k)))];
    d.rw = num(o.rw, 0);
    if (typeof o.ds === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(o.ds)) d.ds = o.ds;
    d.dsN = num(o.dsN, 0);
    if (typeof o.drPaid === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(o.drPaid)) d.drPaid = o.drPaid;
    d.drOn = o.drOn === 0 ? 0 : 1;
    if (Array.isArray(o.used)) d.used = o.used.filter((k) => typeof k === 'string' && /^[lh]\d$/.test(k)).slice(0, 16);
    return d;
  }

  return Object.freeze({ defaultSave, sanitizeSave, pacing, createEncounterRouter, createPitchRamp, nearMissTier, nearMissPay, STICKERS, stickersEarned, BOSSES, bossFor, dayNum, streakNext, STOP_GLYPH, EID, eventFor, DAILY_ROUTES, dailyRouteFor, dailyRoutePayout });
});
