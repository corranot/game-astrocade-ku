// Tiptoe & Hatch: Jungle Escape - game shell (3D world, guardians AI, input, HUD, audio, save).
// Sneak into dino nests, grab eggs, outrun the mama dinos, hatch and collect 30 dinos across 6 biomes.
import { LANGS, I } from './i18n.js';
import { clamp, lerp, damp, rand, angW, fmt } from './util.js';
import { RCOL, EGGC, EGGS, RB, DELIV, HATCHV, PEN, UP_R, MUT, SP, SPN, BIC, MAMAS, UPG, upCost, pickMutation } from './data.js';
import { HAPTIC_MAP, HAP_FORCE } from './haptics.js';
import { guardScale, applyPity, nextSinceMut, eventFor, markFunnel, firstTripSpeed } from './balance.js';
      // ================= touch guard (first) =================
      const stage = document.getElementById('stage');
      const NATIVE = (e) => e.target && e.target.closest && e.target.closest('.scrl');
      for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel'])
        document.addEventListener(
          ev,
          (e) => {
            if (!NATIVE(e)) e.preventDefault();
          },
          { capture: true, passive: false }
        );
      document.addEventListener('contextmenu', (e) => e.preventDefault());
      document.addEventListener('gesturestart', (e) => e.preventDefault());

      let SCALE = 1,
        SW = 405; // stage width in design units (Astrocade: always 405; CrazyGames desktop: follows the window, landscape)
      function fit() {
        
        SCALE = Math.min(innerWidth / SW, innerHeight / 720);
        stage.style.transform = `translate(-50%,-50%) scale(${SCALE})`;
      }
      fit();
      addEventListener('resize', fit);

      const $ = (id) => document.getElementById(id);
      // errors are never shown to the player (they read as a broken game): platform log only (+ console in the QA build)
      function report(where, e) {
        try {
          
          const l = window.lib;
          l && l.log && l.log('ERR ' + where + ' ' + ((e && e.stack) || e));
        } catch (_) {}
      }

      // ================= i18n =================
      let lang = 'en',
        langOrder = LANGS.slice();
      (function detect() {
        try {
          const map = { in: 'id', ms: 'id', jv: 'id', su: 'id', ur: 'ar', fa: 'ar' };
          for (const l of navigator.languages || [navigator.language || 'en']) {
            let c = String(l).toLowerCase().split('-')[0];
            c = map[c] || c;
            if (LANGS.includes(c)) {
              lang = c;
              break;
            }
          }
        } catch (_) {}
        langOrder = [lang, ...LANGS.filter((x) => x !== lang)];
      })();
      function tr(k, ...a) {
        let s = (I[lang] && I[lang][k]) ?? I.en[k] ?? k;
        a.forEach((v, i) => {
          s = s.split('{' + i + '}').join(v);
        });
        return s;
      }

      // ================= data =================
      const spn = (i) => (SPN[lang] ? SPN[lang][i] : SP[i][0]);
      const heroSpeed = () => (5.4 + 0.34 * S.up[0]) * (1 + budPerk() / 100) * firstTripSpeed(S.steals,S.hatched,S.runs);
      const bagCap = () => 1 + S.up[1];
      const penSlots = () => 6 + S.up[2];

      // ================= clock (TOFF = debug-only time travel, always 0 in release) =================
      let TOFF = 0;
      const now = () => Date.now() + TOFF;
      let dayC = 0,
        dayCT = -1e15;
      const dayIdx = () => {
        const t = now();
        if (Math.abs(t - dayCT) < 1000) return dayC; // cached for a second (called every frame by HUD/coach)
        dayCT = t;
        return (dayC = Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 864e5));
      };
      // daily quest pool: [i18n key, possible targets, available?]
      const QP = [
        ['q0', [5, 8, 12]],
        ['q1', [3, 5], () => S.gate >= 1],
        ['q2', [2, 4], () => S.gate >= 2],
        ['q3', [4, 6]],
        ['q4', [2, 3]],
        ['q5', [2, 3]],
        ['q6', [30, 50]],
        ['q7', [1, 2], () => S.hatched >= 5],
        ['q8', [5, 8]],
        ['q9', [10, 15]],
        ['q10', [1]],
        ['q11', [2, 3], () => S.gate >= 3],
        ['q12', [2, 3], () => S.gate >= 4],
        ['q13', [1], () => S.gate >= 5],
      ];
      const QIC = ['🥚', '🌴', '🌋', '🐣', '💨', '🤫', '🪙', '🚨', '🌧️', '⚡', '✨', '❄️', '💎', '👑'];
      // 7-day streak: coins (x seconds of current income) or an egg of a rarity; day 7 also gives the crown
      const STK = [['c', 60], ['e', 1], ['c', 120], ['e', 2], ['c', 240], ['e', 3], ['e', 4]];
      const INC = [0, 0, 0, 600e3, 2700e3, 10800e3]; // incubator warm-up (ms) for Legendary / Mythic / Secret eggs

      // ================= save =================
      const S = {
        v: 1,
        cash: 0,
        up: [0, 0, 0, 0],
        gate: 0,
        zc: [0, 0, 0, 0, 0, 0],
        zv: [0, 0, 0, 0, 0, 0],
        zl: [-1, -1, -1, -1, -1, -1],
        seen: 0,
        pen: [],
        own: new Array(30).fill(0),
        mm: new Array(30).fill(0),
        pads: [-1, -1, -1, -1],
        runs: 0,
        chases: 0,
        steals: 0,
        hatched: 0,
        visits: 0,
        lastSit: -1,
        snd: 1,
        vib: 1, // haptics on/off
        fails: 0, // catches in a row since the last delivery (comeback assist)
        sinceMut: 0, // hatches since the last mutation (pity timer)
        fun: 0, // funnel milestones already logged (bitmask, see balance.js FUNNEL)
        paradeSeenDay: -1,
        paradeGiftDay: -1,
        fps: 0, // Settings -> Show FPS (FPS / Hz / tier / half rate) so the player can check smoothness on the phone
        lang: null,
        langOrder: null,
        coach: { grab: 0, base: 0, hatch: 0, dash: 0, shop: 0, buy: 0, coin: 0, tip: 0, lava: 0, gate: 0, daily: 0, vault: 0, shadow: 0, ice: 0, crystal: 0, wave: 0, rank: 0, idx: 0, reb: 0, inc: 0, goldE: 0, mutE: 0, aR: 0, aA: 0, aS: 0, aK: 0, aH: 0, snk: 0, sus: 0, fT: 0, fB: 0, mT: 0, mB: 0, aT: 0, aB: 0, soc: 0, like: 0 },
        newD: 0,
        last: 0,
        day: { l: -1, n: 0 }, // streak: last claimed day index, days claimed in the current streak
        q: { d: -1, t: [], g: [], p: [], c: [], b: 0 }, // today's quests: pool index, target, progress, claimed, bonus given
        padT: [0, 0, 0, 0], // incubator ready-at (ms) per pad
        vault: 0,
        gn: -1, // day the Golden Nest egg was delivered
        earn: 0,
        raids: 0,
        crown: 0,
        reb: 0, // rebirths: coins x2 each
        bud: -1, // buddy species (-1 none)
        cam: 1, // camera: 0 top-down chase, 1 third person (default since v5.15, the Pet Thief view players liked)
        camV: 2, // camera default version: saves from before v5.15 (no camV) move to third person once
        sk: 0, // sneak streak: sneaky deliveries in a row (coins x1.25..x2)
      };
      let loaded = false,
        lbT = 0,
        lbSent = 0,
        saveT = null,
        MODE = 'play';
      function sanitize(s) {
        if (!s || typeof s !== 'object') return;
        const n = (x) => Math.max(0, Number(x) || 0);
        if (s.cash !== undefined) S.cash = n(s.cash);
        if (Array.isArray(s.up)) for (let i = 0; i < 4; i++) S.up[i] = Math.min(UPG[i].max, Math.round(n(s.up[i])));
        if (s.gate !== undefined) S.gate = Math.min(ZN.length - 1, Math.round(n(s.gate)));
        for (const k of ['zc', 'zv']) if (Array.isArray(s[k])) for (let i = 0; i < ZN.length; i++) S[k][i] = Math.round(n(s[k][i]));
        if (Array.isArray(s.zl)) for (let i = 0; i < ZN.length; i++) S.zl[i] = Math.round(Number(s.zl[i]) || 0);
        if (s.seen !== undefined) S.seen = Math.round(n(s.seen)) & 63;
        if (Array.isArray(s.pen))
          S.pen = s.pen
            .filter((p) => Array.isArray(p) && p.length === 2)
            .map((p) => [Math.min(29, Math.round(n(p[0]))), Math.min(4, Math.round(n(p[1])))])
            .slice(0, 16);
        for (const k of ['own', 'mm'])
          if (Array.isArray(s[k])) for (let i = 0; i < 30; i++) S[k][i] = Math.round(n(s[k][i]));
        if (Array.isArray(s.pads))
          for (let i = 0; i < 4; i++) {
            const v = Math.round(Number(s.pads[i]));
            S.pads[i] = Number.isFinite(v) && v >= 0 && v <= 35 && v % 10 <= 5 ? v : -1;
          }
        if (s.day && typeof s.day === 'object') {
          const l = Math.round(Number(s.day.l));
          S.day.l = Number.isFinite(l) ? l : -1;
          S.day.n = Math.min(7, Math.round(n(s.day.n)));
        }
        if (s.q && typeof s.q === 'object' && Array.isArray(s.q.t) && s.q.t.length === 3 && s.q.t.every((k) => Number.isInteger(k) && k >= 0 && k < QP.length)) {
          const d = Math.round(Number(s.q.d)),
            A = (a, i) => (Array.isArray(a) ? a[i] : 0);
          if (Number.isFinite(d))
            S.q = { d, t: s.q.t.slice(), g: [0, 1, 2].map((i) => Math.max(1, Math.round(n(A(s.q.g, i))))), p: [0, 1, 2].map((i) => Math.round(n(A(s.q.p, i)))), c: [0, 1, 2].map((i) => (A(s.q.c, i) ? 1 : 0)), b: s.q.b ? 1 : 0 };
        }
        if (Array.isArray(s.padT)) for (let i = 0; i < 4; i++) S.padT[i] = n(s.padT[i]);
        for (const k of ['vault', 'earn', 'raids']) if (s[k] !== undefined) S[k] = n(s[k]);
        if (s.gn !== undefined) {
          const v = Math.round(Number(s.gn));
          S.gn = Number.isFinite(v) ? v : -1;
        }
        if (s.crown !== undefined) S.crown = s.crown ? 1 : 0;
        if (s.reb !== undefined) S.reb = Math.min(40, Math.round(n(s.reb)));
        if (s.bud !== undefined) {
          const b = Math.round(Number(s.bud));
          S.bud = Number.isInteger(b) && b >= 0 && b < 30 ? b : -1;
        }
        for (const k of ['runs', 'chases', 'steals', 'hatched', 'visits', 'last', 'sk']) if (s[k] !== undefined) S[k] = n(s[k]);
        if (s.lastSit !== undefined) S.lastSit = Math.round(Number(s.lastSit) || 0);
        if (s.snd !== undefined) S.snd = s.snd ? 1 : 0;
        if (s.fps !== undefined) S.fps = s.fps ? 1 : 0;
        if (s.vib !== undefined) S.vib = s.vib ? 1 : 0;
        for (const k of ['fails', 'sinceMut', 'fun']) if (s[k] !== undefined) S[k] = Math.round(n(s[k]));
        for (const k of ['paradeSeenDay', 'paradeGiftDay']) if (s[k] !== undefined) { const v = Math.round(Number(s[k])); S[k] = Number.isFinite(v) && v >= -1 && v <= dayIdx() + 1 ? v : -1; }
        if (s.cam !== undefined && s.camV === 2) S.cam = s.cam ? 1 : 0; // older saves: third person once (user 2026-10-04)
        if (s.newD !== undefined) S.newD = s.newD ? 1 : 0;
        if (s.coach && typeof s.coach === 'object')
          for (const k of Object.keys(S.coach)) if (s.coach[k] !== undefined) S.coach[k] = Math.min(99, n(s.coach[k]));
        // Portuguese left the set for Bengali (audience data 2026-10-04): keep the player's own choice and chip order
        if (Array.isArray(s.langOrder)) s.langOrder = s.langOrder.map((l) => (l === 'pt' ? 'bn' : l));
        // a language added later joins the end of the saved chip order, so the player's choice is kept
        if (Array.isArray(s.langOrder)) for (const l of LANGS) if (!s.langOrder.includes(l)) s.langOrder.push(l);
        if (
          LANGS.includes(s.lang) &&
          Array.isArray(s.langOrder) &&
          s.langOrder.length === LANGS.length &&
          LANGS.every((l) => s.langOrder.includes(l)) &&
          s.langOrder[0] === s.lang
        ) {
          lang = s.lang;
          langOrder = s.langOrder.slice();
        }
      }
      function saveNow() {
        if (!loaded || MODE === 'edit') return;
        try {
          S.last = now();
          S.lang = lang;
          S.langOrder = langOrder;
          const l = window.lib;
          l &&
            l.saveUserGameState &&
            Promise.resolve(l.saveUserGameState(JSON.parse(JSON.stringify(S)))).catch((e) => report('save', e));
          // cumulative "Dino Power" global leaderboard (lifetime coins earned), at most every 30 s
          if (Date.now() - lbT > 30e3) {
            lbT = Date.now();
            lbSubmit();
          }
        } catch (e) {
          report('save', e);
        }
      }
      function lbSubmit() {
        const l = window.lib,
          sc = Math.floor(S.earn);
        if (!l || !l.addPlayerScoreToLeaderboard || MODE === 'edit' || sc < 1 || sc <= lbSent) return null;
        lbSent = sc;
        return Promise.resolve(l.addPlayerScoreToLeaderboard(sc, 10)).catch(() => (lbSent = 0));
      }
      function save() {
        clearTimeout(saveT);
        saveT = setTimeout(saveNow, 1500);
      }
      const withTO = (p, ms) => Promise.race([Promise.resolve(p), new Promise((r) => setTimeout(() => r(null), ms))]);
      function mockLib() {
        let save = null; // session memory: the Astrocade sandbox has no browser storage (quality-mandate 0ac)
        window.lib = {
          __mock: true,
          log: () => {},
          saveUserGameState: (s) => {
            save = JSON.parse(JSON.stringify(s));
            return Promise.resolve();
          },
          getUserGameState: () => Promise.resolve({ state: save }),
          addPlayerScoreToLeaderboard: (sc) => {
            window.lib.__score = sc;
            return Promise.resolve();
          },
          getTopNEntriesFromLeaderboard: () => {
            const sc = window.lib.__score;
            return Promise.resolve(sc ? { entries: [{ username: 'You', score: sc }], userRank: 1 } : { entries: [] });
          },
        };
      }
      
      window.gameConfig = window.gameConfig || { rexSpeed: 1, coinMult: 1, mutLuck: 1, assist: true };
      const EVT = () => eventFor(new Date());
      const coinMul = () => CFG().coin * EVT().coin * Math.pow(2, S.reb);
      const CFG = () => {
        let c = window.gameConfig;
        if (typeof c === 'string') {
          try {
            c = JSON.parse(c);
          } catch (_) {
            c = {};
          }
        }
        return {
          rex: clamp(Number(c && c.rexSpeed) || 1, 0.5, 1.6),
          coin: clamp(Number(c && c.coinMult) || 1, 1, 10),
          luck: clamp(Number(c && c.mutLuck) || 1, 1, 5),
          assist: !(c && c.assist === false),
        };
      };
      const THREE_SPEC = 'three';
      const realRun = async function (mode) {
        MODE = mode === 'edit' ? 'edit' : 'play';
        if (MODE === 'edit') { stopParade(); clearTimeout(hatchShareTimer); hatchShareData=null; hatchShareUntil=0; $('hatchShare').classList.remove('on'); }
        if (window.lib && window.lib.showGameParameters && !window.__paramsShown) {
          window.__paramsShown = true;
          window.lib.showGameParameters({
            name: 'Tiptoe & Hatch',
            params: {
              'Mama Rex Speed': {
                key: 'rexSpeed',
                type: 'slider',
                min: 0.5,
                max: 1.6,
                step: 0.1,
                onChange: (v) => {
                  if (typeof window.gameConfig !== 'object') window.gameConfig = {};
                  window.gameConfig.rexSpeed = v;
                },
              },
              'Coin Multiplier': {
                key: 'coinMult',
                type: 'slider',
                min: 1,
                max: 10,
                step: 1,
                onChange: (v) => {
                  if (typeof window.gameConfig !== 'object') window.gameConfig = {};
                  window.gameConfig.coinMult = v;
                },
              },
              'Mutation Luck': {
                key: 'mutLuck',
                type: 'slider',
                min: 1,
                max: 5,
                step: 0.5,
                onChange: (v) => {
                  if (typeof window.gameConfig !== 'object') window.gameConfig = {};
                  window.gameConfig.mutLuck = v;
                },
              },
              'Beginner & Comeback Assist': {
                key: 'assist',
                type: 'checkbox',
                onChange: (v) => {
                  if (typeof window.gameConfig !== 'object') window.gameConfig = {};
                  window.gameConfig.assist = !!v;
                },
              },
            },
          });
        }
      };
      window.run = realRun;
      if (window.__pendingRun) {
        const m = window.__pendingRun;
        window.__pendingRun = null;
        realRun(m);
      }

      // ================= util =================

      // ================= audio: adaptive layered BGM + SFX (WebAudio synthesis) =================
      let AC = null,
        master = null,
        sfxBus = null,
        bgmBus = null,
        bgmF = null,
        LG = null,
        noiseBuf = null,
        musMode = 'title',
        musZone = 0;
      const SEQ = { step: 0, next: 0 };
      const N2F = (m) => 440 * Math.pow(2, (m - 69) / 12);
      const BPM = 112,
        SD = 60 / BPM / 4;
      const CHORDS = [
        [60, 64, 67],
        [57, 60, 64],
        [53, 57, 60],
        [55, 59, 62],
      ]; // C - Am - F - G
      // playful lead motif (64 steps, 0 = rest)
      const MEL = [
        72, 0, 0, 74, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0, 0, 0, 69, 0, 0, 72, 76, 0, 74, 0, 72, 0, 69, 0, 67, 0, 0, 0,
        65, 0, 0, 69, 72, 0, 74, 0, 72, 0, 69, 0, 65, 0, 67, 0, 67, 0, 71, 0, 74, 0, 79, 0, 77, 0, 74, 0, 71, 0, 0, 0,
      ];
      const MIX = {
        title: [0.75, 0, 0],
        calm: [1, 0, 0],
        sneak: [0.3, 1, 0],
        chase: [0.45, 0, 1],
        rain: [1, 0, 0.55],
      };
      const VOL = 1,
        BGMV = 0.42;
      function audioInit() {
        if (AC) {
          if (AC.state === 'suspended') AC.resume().catch(() => {});
          return;
        }
        try {
          AC = new (window.AudioContext || window.webkitAudioContext)();
          if (AC.state === 'suspended') AC.resume().catch(() => {});
          // loud but never clipping: glue compressor -> makeup gain -> brickwall limiter (phone speakers need ~+9 dB)
          master = AC.createGain();
          master.gain.value = S.snd ? VOL : 0;
          const comp = AC.createDynamicsCompressor();
          comp.threshold.value = -20;
          comp.knee.value = 10;
          comp.ratio.value = 3.5;
          comp.attack.value = 0.005;
          comp.release.value = 0.2;
          const mk_ = AC.createGain();
          mk_.gain.value = 2.4;
          const lim = AC.createDynamicsCompressor();
          lim.threshold.value = -1.5;
          lim.knee.value = 0;
          lim.ratio.value = 20;
          lim.attack.value = 0.001;
          lim.release.value = 0.06;
          master.connect(comp);
          comp.connect(mk_);
          mk_.connect(lim);
          lim.connect(AC.destination);
          
          sfxBus = AC.createGain();
          sfxBus.gain.value = 1.3;
          sfxBus.connect(master);
          bgmBus = AC.createGain();
          bgmBus.gain.value = BGMV;
          bgmF = AC.createBiquadFilter();
          bgmF.type = 'lowpass';
          bgmF.frequency.value = 5200;
          bgmBus.connect(bgmF);
          bgmF.connect(master);
          const mk = (fq) => {
            const g = AC.createGain();
            g.gain.value = 0;
            if (fq) {
              const f = AC.createBiquadFilter();
              f.type = 'lowpass';
              f.frequency.value = fq;
              g.connect(f);
              f.connect(bgmBus);
            } else g.connect(bgmBus);
            return g;
          };
          LG = [mk(0), mk(1100), mk(2600)];
          const m = MIX[musMode];
          LG.forEach((g, i) => (g.gain.value = m[i]));
          const n = Math.floor(AC.sampleRate * 1);
          noiseBuf = AC.createBuffer(1, n, AC.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
          SEQ.next = AC.currentTime + 0.06;
        } catch (e) {
          AC = null;
        }
      }
      function nt(bus, f, dur, type, vol, t, f2) {
        if (!bus) return;
        
        try {
          const A = bus.context,
            o = A.createOscillator(),
            g = A.createGain();
          o.type = type;
          o.frequency.setValueAtTime(f, t);
          if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          o.connect(g);
          g.connect(bus);
          o.start(t);
          o.stop(t + dur + 0.02);
        } catch (_) {}
      }
      function nz(bus, dur, vol, t, type, fq, q, fq2) {
        if (!bus || !noiseBuf) return;
        
        try {
          const A = bus.context,
            s = A.createBufferSource(),
            f = A.createBiquadFilter(),
            g = A.createGain();
          s.buffer = noiseBuf;
          f.type = type || 'lowpass';
          f.frequency.setValueAtTime(fq || 1000, t);
          if (fq2) f.frequency.exponentialRampToValueAtTime(fq2, t + dur);
          f.Q.value = q || 0.8;
          g.gain.setValueAtTime(vol, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          s.connect(f);
          f.connect(g);
          g.connect(bus);
          s.start(t, Math.random() * 0.5);
          s.stop(t + dur + 0.02);
        } catch (_) {}
      }
      // sustained pad voice (slow attack, hold, release): fills the gaps between plucks so the music reads as full, not faint
      function pad(bus, f, dur, vol, t) {
        if (!bus) return;
        try {
          const A = bus.context,
            o = A.createOscillator(),
            o2 = A.createOscillator(),
            g = A.createGain();
          o.type = 'triangle';
          o2.type = 'sine';
          o.frequency.value = f;
          o2.frequency.value = f * 1.006;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(vol, t + 0.25);
          g.gain.setValueAtTime(vol, t + dur - 0.3);
          g.gain.linearRampToValueAtTime(0, t + dur);
          o.connect(g);
          o2.connect(g);
          g.connect(bus);
          o.start(t);
          o2.start(t);
          o.stop(t + dur + 0.02);
          o2.stop(t + dur + 0.02);
        } catch (_) {}
      }
      const kick = (bus, v, t) => nt(bus, 120, 0.12, 'sine', v, t, 40);
      const snare = (bus, v, t) => (nz(bus, 0.12, v, t, 'bandpass', 1800, 0.7), nt(bus, 190, 0.08, 'triangle', v * 0.5, t, 140));
      const hat = (bus, v, t) => nz(bus, 0.03, v, t, 'highpass', 7000);
      function schedStep(s, t, L3, zone) {
        const bar = (s >> 4) & 3,
          st = s & 15,
          ch = CHORDS[bar],
          G = L3[0],
          Sn = L3[1],
          C = L3[2];
        // groove layer: warm chord pad + bouncy bass + marimba arps + light kick/shaker + lead motif
        if (st === 0) for (const n of ch) pad(G, N2F(n), SD * 16, 0.045, t);
        if (st === 0 || st === 6 || st === 10) nt(G, N2F(ch[0] - 24), SD * 2.4, 'triangle', 0.26, t);
        if (st % 2 === 0) {
          const k = (st >> 1) % 4,
            nn = (k === 3 ? ch[1] + 12 : ch[k % 3]) + 12;
          nt(G, N2F(nn), SD * 1.5, 'sine', 0.08, t);
          nt(G, N2F(nn + 12), SD * 0.5, 'triangle', 0.02, t);
        }
        if (st === 0 || st === 8) kick(G, 0.2, t);
        if (st % 4 === 2) hat(G, 0.03, t);
        if (MEL[s]) nt(G, N2F(MEL[s]), SD * 3.2, 'triangle', 0.07, t);
        // sneak layer: tiptoe pizzicato + ticking hat
        if (st % 2 === 0) nt(Sn, N2F(ch[(st >> 1) % 3] - 12 + (st % 8 === 4 ? 7 : 0)), SD * 0.7, 'triangle', 0.24, t);
        if (st % 2 === 1) hat(Sn, 0.018, t);
        if (st === 0) nt(Sn, N2F(ch[0] - 24), SD * 3, 'sine', 0.2, t);
        // chase layer: tense pad, four-on-the-floor, backbeat, pumping bass, brass stabs, tom fill
        if (st === 0) for (const n of ch) pad(C, N2F(n + 12), SD * 16, 0.03, t);
        if (st % 4 === 0) kick(C, 0.34, t);
        if (st === 4 || st === 12) snare(C, 0.18, t);
        hat(C, st % 2 ? 0.014 : 0.03, t);
        if (st % 2 === 0) nt(C, N2F(ch[0] - 24 + (st % 4 === 2 ? 12 : 0)), SD * 0.9, 'sawtooth', 0.08, t);
        if (st === 0 || st === 3 || st === 6 || st === 10)
          for (const n of ch) nt(C, N2F(n + (st === 10 ? 12 : 0)), SD * 1.3, 'sawtooth', 0.03, t);
        if (bar === 3 && st >= 12) nt(C, 150 - (st - 12) * 18, 0.16, 'sine', 0.16, t, 60);
        if (zone === 1 && (st % 4 === 3 || st === 6 || st === 14)) {
          nt(G, st % 8 === 3 ? 540 : 400, 0.08, 'triangle', 0.11, t, 300);
          nt(C, st % 8 === 3 ? 560 : 420, 0.07, 'triangle', 0.09, t, 320);
        }
        if (zone === 4 && st % 4 === 1) {
          // Crystal Cave: high glassy plinks
          const f = N2F(ch[(st >> 2) % 3] + 36);
          nt(G, f, 0.25, 'triangle', 0.035, t);
          nt(C, f * 1.5, 0.2, 'sine', 0.03, t);
        }
        if (zone === 5 && st === 0)
          // Sky Nest: a soft choir pad on every chord
          for (const n of ch) {
            nt(G, N2F(n + 12), SD * 15, 'sine', 0.03, t);
            nt(G, N2F(n + 12) * 1.004, SD * 15, 'sine', 0.022, t);
            nt(C, N2F(n + 24), SD * 12, 'sine', 0.02, t);
          }
        if (zone === 3 && st % 4 === 2) {
          // Frozen: glassy bells on the chord tones
          const f = N2F(ch[(st >> 2) % 3] + 24);
          nt(G, f, 0.55, 'sine', 0.05, t);
          nt(G, f * 2.01, 0.3, 'sine', 0.015, t);
          nt(C, f, 0.4, 'sine', 0.04, t);
        }
        if (zone === 2 && (st === 0 || st === 10)) {
          nt(G, 78, 0.45, 'sine', 0.3, t, 46);
          nz(G, 0.12, 0.08, t, 'lowpass', 400);
          nt(C, 70, 0.4, 'sine', 0.32, t, 42);
        }
      }
      // The music loop (64 steps, 3 layers) is synthesised ONCE per zone in an OfflineAudioContext and then looped from
      // buffers: live synthesis built ~15 audio nodes per step for all 3 layers (2 of them muted) = ~9% of the main thread
      // on a phone-speed CPU + GC + a busy audio thread (heat). The live scheduler only bridges the moment a zone's loop
      // is still rendering. Layer mix (calm/sneak/chase) still goes through LG gains, so state changes stay instant.
      const LOOPL = 64 * SD,
        BGMSR = 24000,
        BGMBUF = {},
        BGM = { zone: -1, t0: 0, src: null, g: null };
      async function renderLoop(zone) {
        if (BGMBUF[zone]) return;
        BGMBUF[zone] = 'busy';
        try {
          // two loops rendered, the 2nd kept: it already carries the 1st loop's ringing tails = a seamless wrap
          const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext,
            n = Math.ceil(LOOPL * BGMSR),
            O = new OAC(3, 2 * n, BGMSR),
            mg = O.createChannelMerger(3),
            L3 = [0, 1, 2].map((i) => {
              const g = O.createGain();
              g.connect(mg, 0, i);
              return g;
            });
          mg.connect(O.destination);
          // zone 0 renders on the title screen, before the first tap made the live AudioContext: own noise buffer then
          if (!noiseBuf) {
            noiseBuf = O.createBuffer(1, BGMSR, BGMSR);
            const d = noiseBuf.getChannelData(0);
            for (let i = 0; i < BGMSR; i++) d[i] = Math.random() * 2 - 1;
          }
          // the graph (~2,000 nodes) is built in time slices, not all at once (a visible hitch): 2 ms per tick while playing,
          // 8 ms on the title / behind panels. A fixed 2 steps per tick never finished on a slow phone (timers starved by long
          // frames), so the costly live scheduler kept running for minutes
          let tb = performance.now();
          for (let s = 0; s < 128; s++) {
            schedStep(s % 64, s * SD, L3, zone);
            if (performance.now() - tb > (state === 'play' && !panel ? 2 : 8)) {
              await new Promise((r) => setTimeout(r, 16));
              tb = performance.now();
            }
          }
          const out = await new Promise((res, rej) => {
            O.oncomplete = (e) => res(e.renderedBuffer); // older Safari: callback only
            const pr = O.startRendering();
            if (pr && pr.then) pr.then(res, rej);
          });
          BGMBUF[zone] = [0, 1, 2].map((i) => {
            const b = O.createBuffer(1, n, BGMSR);
            b.getChannelData(0).set(out.getChannelData(i).subarray(n, 2 * n));
            return b;
          });
          // keep at most 2 zones in memory (current + the one before)
          const ks = Object.keys(BGMBUF).filter((k) => +k !== zone && +k !== BGM.zone && Array.isArray(BGMBUF[k]));
          for (const k of ks) delete BGMBUF[k];
        } catch (e) {
          BGMBUF[zone] = 'fail';
          report('bgmRender', e);
        }
      }
      function bgmStop(t) {
        if (!BGM.src) return;
        BGM.g.forEach((g) => {
          g.gain.cancelScheduledValues(t);
          g.gain.setValueAtTime(g.gain.value, t);
          g.gain.linearRampToValueAtTime(0, t + 0.06);
        });
        BGM.src.forEach((s) => s.stop(t + 0.08));
        BGM.src = BGM.g = null;
        BGM.zone = -1;
      }
      function bgmStart(zone, t, t0) {
        const old = BGM.src ? BGM : null;
        if (old) bgmStop(t);
        BGM.zone = zone;
        BGM.t0 = t0;
        BGM.g = [];
        BGM.src = BGMBUF[zone].map((b, i) => {
          const s = AC.createBufferSource(),
            g = AC.createGain();
          s.buffer = b;
          s.loop = true;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(1, t + (old ? 0.06 : 0.01));
          s.connect(g);
          g.connect(LG[i]);
          s.start(t, (((t - t0) % LOOPL) + LOOPL) % LOOPL);
          BGM.g.push(g);
          return s;
        });
      }
      function updateBgm() {
        if (!AC || AC.state !== 'running') return;
        const now = AC.currentTime;
        if (!S.snd) return void bgmStop(now);
        const z = musZone,
          buf = BGMBUF[z];
        if (!buf) renderLoop(z);
        // the next zone's loop is prepared while walking toward its open gate, not while crossing it with a mama behind
        else if (state === 'play' && z < 5 && z + 1 <= S.gate && !BGMBUF[z + 1] && G.z < ZN[z + 1].gz + 16) renderLoop(z + 1);
        if (Array.isArray(buf)) {
          if (BGM.zone !== z) {
            // continue the beat where it is: from the live scheduler's next step, or the playing loop's clock
            const t = BGM.src ? now + 0.05 : Math.max(SEQ.next, now + 0.02),
              t0 = BGM.src ? BGM.t0 : t - SEQ.step * SD;
            bgmStart(z, t, t0);
          }
          const pos = (((now - BGM.t0) % LOOPL) + LOOPL) % LOOPL;
          SEQ.step = Math.floor(pos / SD) % 64;
          SEQ.next = now + SD - (pos % SD);
          return;
        }
        if (BGM.src) return; // previous zone's loop keeps playing until this zone's loop is ready
        if (SEQ.next < now) SEQ.next = now + 0.05;
        while (SEQ.next < now + 0.16) {
          schedStep(SEQ.step, SEQ.next, LG, z);
          SEQ.next += SD;
          SEQ.step = (SEQ.step + 1) % 64;
        }
      }
      
      function setMusic(mode) {
        if (musMode === mode) return;
        musMode = mode;
        if (!AC || !LG) return;
        // switch on the next beat so layers change in time with the music
        const beat = (4 - (SEQ.step % 4)) % 4,
          t = Math.max(AC.currentTime, SEQ.next + beat * SD - 0.01);
        const m = MIX[mode];
        LG.forEach((g, i) => {
          g.gain.cancelScheduledValues(t);
          g.gain.setTargetAtTime(m[i], t, mode === 'chase' ? 0.04 : 0.15);
        });
      }
      function duck(amt, dur) {
        if (!AC || !bgmBus) return;
        const t = AC.currentTime;
        bgmBus.gain.cancelScheduledValues(t);
        bgmBus.gain.setTargetAtTime(BGMV * amt, t, 0.03);
        bgmBus.gain.setTargetAtTime(BGMV, t + dur, 0.25);
      }
      const T0 = () => AC.currentTime;
      const pv = (a = 0.08) => 1 + rand(-a, a); // pitch variation
      const SFX = {
        click: () => AC && nt(sfxBus, 700 * pv(0.05), 0.07, 'triangle', 0.12, T0(), 1000),
        no: () => AC && nt(sfxBus, 220, 0.14, 'square', 0.07, T0(), 150),
        step: (v) => AC && nz(sfxBus, 0.05, 0.05 * v, T0(), 'lowpass', 900 * pv(0.2)),
        pop: (i) => {
          if (!AC) return;
          const f = 620 * Math.pow(2, i / 12) * pv(0.03);
          nt(sfxBus, f, 0.12, 'square', 0.08, T0(), f * 1.6);
          nt(sfxBus, f * 1.5, 0.18, 'triangle', 0.08, T0() + 0.06);
        },
        dash: () => {
          if (!AC) return;
          nz(sfxBus, 0.28, 0.4, T0(), 'bandpass', 700, 1.2, 3200);
          nt(sfxBus, 260 * pv(), 0.2, 'sine', 0.12, T0(), 520);
        },
        roar: (big, intensity = 1) => {
          if (!AC) return;
          try {
            const t = T0(),
              p = pv(0.1),
              L = big ? 1.1 : 0.8,
              o = AC.createOscillator(),
              f = AC.createBiquadFilter(),
              g = AC.createGain(),
              lfo = AC.createOscillator(),
              lg = AC.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(150 * p, t);
            o.frequency.linearRampToValueAtTime(105 * p, t + 0.25);
            o.frequency.linearRampToValueAtTime(70 * p, t + L);
            lfo.frequency.value = 26 * p;
            lg.gain.value = 22;
            lfo.connect(lg);
            lg.connect(o.frequency);
            f.type = 'lowpass';
            f.frequency.setValueAtTime(1100, t);
            f.frequency.linearRampToValueAtTime(420, t + L);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(0.55 * clamp(intensity,0.35,1.25), t + 0.07);
            g.gain.setValueAtTime(0.5 * clamp(intensity,0.35,1.25), t + L * 0.6);
            g.gain.exponentialRampToValueAtTime(0.0001, t + L + 0.1);
            o.connect(f);
            f.connect(g);
            g.connect(sfxBus);
            o.start(t);
            lfo.start(t);
            o.stop(t + L + 0.15);
            lfo.stop(t + L + 0.15);
            nz(sfxBus, L, 0.4, t, 'bandpass', 520 * p, 1.1, 300);
            nt(sfxBus, 58 * p, L, 'sine', 0.35, t, 42);
            duck(0.35, L);
          } catch (_) {}
        },
        // gate doors: a wooden creak when they swing open, a heavy thud when they slam shut
        creak: (v, st) => {
          if (!AC || v < 0.05) return;
          const f = (st >= 2 ? 330 : 150) * pv(0.12);
          nt(sfxBus, f, 0.42, 'sawtooth', 0.035 * v, T0(), f * 0.72);
          nt(sfxBus, f * 1.5, 0.3, 'triangle', 0.03 * v, T0() + 0.08, f * 1.1);
          nz(sfxBus, 0.3, 0.05 * v, T0(), 'bandpass', 1400 * pv(0.2));
        },
        thud: (v) => {
          if (!AC || v < 0.05) return;
          nt(sfxBus, 95 * pv(0.08), 0.2, 'sine', 0.4 * v, T0(), 45);
          nz(sfxBus, 0.12, 0.22 * v, T0(), 'lowpass', 420);
        },
        stomp: (v) => {
          if (!AC || v < 0.03) return;
          nt(sfxBus, 70 * pv(0.1), 0.22, 'sine', 0.5 * v, T0(), 38);
          nz(sfxBus, 0.16, 0.25 * v, T0(), 'lowpass', 300);
        },
        snap: () => {
          if (!AC) return;
          nz(sfxBus, 0.09, 0.5, T0(), 'bandpass', 2400, 2);
          nt(sfxBus, 180, 0.1, 'square', 0.12, T0(), 90);
        },
        whoosh: () => AC && nz(sfxBus, 0.35, 0.3, T0(), 'bandpass', 2600, 1.4, 500),
        clutch: () => {
          if (!AC) return;
          [0, 4, 7, 12].forEach((k, i) => nt(sfxBus, N2F(79 + k), 0.16, 'square', 0.07, T0() + i * 0.045));
          nt(sfxBus, N2F(91), 0.4, 'triangle', 0.08, T0() + 0.18);
        },
        spot: () => {
          if (!AC) return;
          nt(sfxBus, 880, 0.08, 'square', 0.1, T0());
          nt(sfxBus, 1320, 0.14, 'square', 0.1, T0() + 0.08);
        },
        deposit: () => {
          if (!AC) return;
          nt(sfxBus, 160, 0.18, 'sine', 0.3, T0(), 80);
          [72, 76, 79, 84].forEach((k, i) => nt(sfxBus, N2F(k), 0.22, 'triangle', 0.09, T0() + 0.05 + i * 0.07));
          duck(0.5, 0.6);
        },
        crack: (k) => {
          if (!AC) return;
          nz(sfxBus, 0.07, 0.45, T0(), 'highpass', 2500);
          nt(sfxBus, (500 + k * 220) * pv(0.04), 0.1, 'triangle', 0.12, T0(), (500 + k * 220) * 1.3);
        },
        hatch: (r) => {
          if (!AC) return;
          nz(sfxBus, 0.25, 0.35, T0(), 'highpass', 1800);
          const seq = [0, 4, 7, 12, 16, 19, 24].slice(0, 3 + r);
          seq.forEach((k, i) => nt(sfxBus, N2F(72 + k), 0.28 + (i === seq.length - 1 ? 0.5 : 0), 'triangle', 0.1, T0() + 0.08 + i * 0.08));
          if (r >= 2) seq.forEach((k, i) => nt(sfxBus, N2F(84 + k), 0.2, 'sine', 0.04, T0() + 0.12 + i * 0.08));
          duck(0.45, 0.8 + r * 0.1);
        },
        coin: (c) => {
          if (!AC) return;
          const f = 988 * Math.pow(2, Math.min(c, 14) / 12);
          nt(sfxBus, f, 0.09, 'square', 0.05, T0());
          nt(sfxBus, f * 1.5, 0.14, 'square', 0.045, T0() + 0.05);
        },
        buy: () => {
          if (!AC) return;
          nt(sfxBus, 784, 0.08, 'square', 0.08, T0());
          nt(sfxBus, 1175, 0.16, 'square', 0.08, T0() + 0.07);
          nz(sfxBus, 0.2, 0.15, T0() + 0.05, 'highpass', 5000);
        },
        caught: () => {
          if (!AC) return;
          nt(sfxBus, 120, 0.3, 'sine', 0.4, T0(), 50);
          [67, 63, 60, 55].forEach((k, i) => nt(sfxBus, N2F(k), 0.2, 'triangle', 0.09, T0() + 0.2 + i * 0.12));
        },
        respawn: () => {
          if (!AC) return;
          nt(sfxBus, 400, 0.2, 'sine', 0.12, T0(), 1200);
          nz(sfxBus, 0.2, 0.15, T0(), 'highpass', 4000);
        },
        snore: () => AC && nz(sfxBus, 0.9, 0.06, T0(), 'lowpass', 380, 0.6, 180),
        plink: () => AC && nt(sfxBus, 1400 * pv(0.15), 0.08, 'sine', 0.05, T0(), 900),
        fanfare: () => {
          if (!AC) return;
          [72, 76, 79, 84, 79, 84].forEach((k, i) => nt(sfxBus, N2F(k), i === 5 ? 0.5 : 0.14, 'square', 0.07, T0() + i * 0.09));
        },
        chime: () => {
          if (!AC) return;
          [880, 1175, 1568].forEach((f, i) => nt(sfxBus, f * pv(0.02), 0.2, 'triangle', 0.09, T0() + i * 0.07));
        },
        alarm: () => {
          if (!AC) return;
          for (let i = 0; i < 3; i++) {
            nt(sfxBus, 620, 0.16, 'square', 0.06, T0() + i * 0.32, 920);
            nt(sfxBus, 920, 0.14, 'square', 0.05, T0() + i * 0.32 + 0.16, 620);
          }
        },
        boing: () => AC && nt(sfxBus, 240 * pv(0.05), 0.32, 'sine', 0.14, T0(), 760),
        screech: () => {
          if (!AC) return;
          nt(sfxBus, 1400 * pv(0.06), 0.5, 'sawtooth', 0.07, T0(), 700);
          nt(sfxBus, 1900 * pv(0.06), 0.35, 'square', 0.035, T0() + 0.05, 900);
          nz(sfxBus, 0.35, 0.08, T0(), 'bandpass', 2400, 2, 1200);
        },
        flap: (v) => AC && nz(sfxBus, 0.16, 0.09 * v, T0(), 'lowpass', 420 * pv(0.1), 0.8, 180),
      };
      function setSnd(on) {
        S.snd = on ? 1 : 0;
        if (master && AC) master.gain.setTargetAtTime(S.snd ? VOL : 0, AC.currentTime, 0.03);
        $('tgSnd').classList.toggle('on', !!S.snd);
        $('tgCam').classList.toggle('on', !!S.cam);
        save();
      }

      function setFps(on) {
        S.fps = on ? 1 : 0;
        $('tgFps').classList.toggle('on', !!S.fps);
        $('fpsT').classList.toggle('on', !!S.fps);
        save();
      }
      function setVib(on) {
        S.vib = on ? 1 : 0;
        $('tgVib').classList.toggle('on', !!S.vib);
        if (S.vib) HAP('tap');
        save();
      }
      // ================= haptics =================
      // Every physical moment already plays an SFX; HAPTIC_MAP pairs those sounds with a vibration so
      // touch players *feel* grabs, hatches, stomps and close calls. Throttled so chains never buzz.
      let hapT = 0,
        hbT = 0;
      function HAP(e, force) {
        if (!window.lib || !S.vib || MODE === 'edit') return;
        const now = performance.now();
        if (!force && now - hapT < 70) return;
        hapT = now;
        try {
          lib.haptics.play(e);
        } catch (_) {}
      }
      for (const k in HAPTIC_MAP) {
        const f = SFX[k];
        if (typeof f !== 'function') continue;
        SFX[k] = function (...a) {
          const e = HAPTIC_MAP[k](...a);
          if (e) HAP(e, HAP_FORCE[k]);
          return f.apply(this, a);
        };
      }
      function setCam(on) {
        S.cam = on ? 1 : 0;
        CAM.glide = 0.6; // glide into the new view instead of a cut (the camera keeps its direction)
        $('tgCam').classList.toggle('on', !!S.cam);
        save();
      }

      // ================= UI helpers =================
      function tap(el, fn) {
        if (!el) return;
        let sx = 0,
          sy = 0,
          id = null;
        el.addEventListener('pointerdown', (e) => {
          id = e.pointerId;
          sx = e.clientX;
          sy = e.clientY;
        });
        el.addEventListener('pointerup', (e) => {
          if (id !== e.pointerId) return;
          id = null;
          if (Math.hypot(e.clientX - sx, e.clientY - sy) > 14 * SCALE) return;
          audioInit();
          try {
            fn(e);
          } catch (err) {
            report('ui', err);
          }
        });
        el.addEventListener('pointercancel', () => {
          id = null;
        });
      }
      function toast(msg) {
        const t = $('toast');
        t.firstChild.textContent = msg;
        t.classList.add('on');
        clearTimeout(toast.t);
        toast.t = setTimeout(() => t.classList.remove('on'), 2600);
      }
      // A light, non-modal hatch share card. It never pauses movement and only appears for a new, epic+ or mutated dino.
      let hatchShareData = null,
        hatchShareTimer = null,
        hatchShareUntil = 0,
        shareBusy = false;
      function paintDino(ctx, w, h, s, m, glow) {
        const base = SP[s] || SP[0];
        const c1 = m ? MUTPAL[m][0] : base[3], c2 = m ? MUTPAL[m][1] : base[4], c3 = m ? MUTPAL[m][2] : base[5];
        const color = m ? MUTPAL[m][0] : RCOL[base[1]];
        ctx.save();
        ctx.translate(w * 0.5, h * 0.64);
        const unit = Math.min(w / 4.6, h / 3.8);
        ctx.scale(unit, unit);
        const halo = ctx.createRadialGradient(0, -0.3, .1, 0, -.3, 2.1);
        halo.addColorStop(0, color + '99'); halo.addColorStop(1, color + '00');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, -.3, 2.1, 0, Math.PI * 2); ctx.fill();
        if (m) {
          ctx.save(); ctx.globalAlpha = .36;
          for (let i = 0; i < 16; i++) {
            const a = i * Math.PI / 8; ctx.strokeStyle = color; ctx.lineWidth = .05;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * .65, -.4 + Math.sin(a) * .65); ctx.lineTo(Math.cos(a) * 2, -.4 + Math.sin(a) * 2); ctx.stroke();
          }
          ctx.restore();
        }
        // friendly, readable baby-dino silhouette built from vector shapes (no remote images / no network)
        ctx.fillStyle = c1;
        ctx.beginPath(); ctx.moveTo(-.48,-.25); ctx.quadraticCurveTo(-1.15,-.65,-1.8,-.5); ctx.quadraticCurveTo(-1.45,-.08,-.72,.1); ctx.fill();
        ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(-.02,.02,.95,.64,0,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(.05,.19,.68,.35,0,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(.32,-.2); ctx.quadraticCurveTo(.34,-1.15,.9,-1.17); ctx.quadraticCurveTo(1.18,-1.22,1.28,-.92); ctx.lineTo(1.66,-.82); ctx.quadraticCurveTo(1.83,-.72,1.58,-.65); ctx.lineTo(1.18,-.56); ctx.quadraticCurveTo(.87,-.15,.48,.16); ctx.fill();
        ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(1.15,-.72,.53,.2,0,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = c1; for (const x of [-.5,.32]) { ctx.beginPath(); ctx.roundRect(x-.15,.3,.31,.65,.12); ctx.fill(); ctx.fillRect(x-.27,.83,.48,.13); }
        ctx.fillStyle = c3; for (let i=0;i<5;i++) { const x=-.45+i*.34,y=-.5-Math.sin(i/4*Math.PI)*.25; ctx.beginPath(); ctx.moveTo(x-.14,y+.18); ctx.lineTo(x,y-.18); ctx.lineTo(x+.15,y+.18); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(1.12,-.93,.13,.16,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1b1b22';ctx.beginPath();ctx.arc(1.16,-.94,.065,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=c3;ctx.beginPath();ctx.arc(1.69,-.78,.045,0,Math.PI*2);ctx.fill();
        ctx.restore();
      }
      function shareArt(s, r, m) {
        const c = document.createElement('canvas'); c.width = 720; c.height = 1080;
        const x = c.getContext('2d'); if (!x) return c;
        const bg = x.createLinearGradient(0,0,720,1080); bg.addColorStop(0,'#183f45'); bg.addColorStop(.55,'#2b7047'); bg.addColorStop(1,'#102e37');
        x.fillStyle=bg;x.fillRect(0,0,720,1080);
        x.save(); x.globalAlpha=.12; x.fillStyle='#b9ed79'; for(let i=0;i<18;i++){const px=(i*173+61)%720,py=(i*233+99)%1080;x.beginPath();x.ellipse(px,py,12+(i%3)*5,45+(i%4)*8,(i%2?-.5:.5),0,Math.PI*2);x.fill();} x.restore();
        x.strokeStyle=m?MUTPAL[m][0]:RCOL[r];x.lineWidth=12;x.strokeRect(14,14,692,1052);
        x.textAlign='center'; x.fillStyle='#fff5d0'; x.font="900 40px 'Baloo 2',sans-serif"; x.fillText('TIPTOE & HATCH',360,86);
        const rar=m?(tr('m'+m)+' '+tr('r'+r)).toUpperCase():tr('r'+r).toUpperCase();
        x.fillStyle=m?MUTPAL[m][0]:RCOL[r];x.font="900 30px 'Baloo 2',sans-serif";x.fillText(rar,360,142);
        x.fillStyle='rgba(255,238,153,.12)';x.beginPath();x.roundRect(80,180,560,580,34);x.fill();
        paintDino(x,720,760,s,m,true);
        x.fillStyle='#fff';x.font="900 56px 'Baloo 2',sans-serif";x.fillText((m?tr('m'+m)+' ':'')+spn(s),360,850);
        x.fillStyle='#ffe45e';x.font="800 34px 'Baloo 2',sans-serif";x.fillText(tr('found',S.own[s]),360,914);
        x.fillStyle='rgba(255,255,255,.8)';x.font="700 22px 'Baloo 2',sans-serif";x.fillText(tr('shareTagline'),360,1015);
        return c;
      }
      function showHatchShare(s,r,m) {
        if (MODE === 'edit') return;
        hatchShareData={s,r,m}; shareBusy=false;
        const preview=$('hatchPreview'), x=preview.getContext('2d');
        if(x){x.clearRect(0,0,180,180);paintDino(x,180,180,s,m,true);}
        $('hatchShareName').textContent=(m?tr('m'+m)+' ':'')+spn(s);
        $('hatchShareInfo').textContent=tr('r'+r)+' · '+S.own[s]+'/30';
        $('hatchShareBtn').textContent=tr('share'); $('hatchShareBtn').disabled=false;
        hatchShareUntil=performance.now()+(r>=2||m>0||S.own[s]===1?9500:5500);
        $('hatchShare').classList.add('on');
        clearTimeout(hatchShareTimer); hatchShareTimer=setTimeout(()=>{ $('hatchShare').classList.remove('on'); hatchShareData=null; },hatchShareUntil-performance.now());
      }
      function queueHatchShare(s,r,m) {
        clearTimeout(hatchShareTimer); const born=performance.now(), maxWait=16000;
        const reveal=()=>{
          if(MODE==='edit'||state!=='play')return;
          if(anyChase()||G.carry.length){if(performance.now()-born<maxWait)hatchShareTimer=setTimeout(reveal,900);return;}
          showHatchShare(s,r,m);
        };
        hatchShareTimer=setTimeout(reveal,r>=2||m>0||S.own[s]===1?3800:2200);
      }
      async function shareHatch() {
        if(MODE==='edit'||!hatchShareData||shareBusy)return;
        if(!window.lib||!window.lib.share){toast(tr('shareUnavailable'));return;}
        shareBusy=true; const btn=$('hatchShareBtn'); btn.disabled=true;
        const {s,r,m}=hatchShareData, image=shareArt(s,r,m), name=(m?tr('m'+m)+' ':'')+spn(s);
        try { await lib.share({title:'Tiptoe & Hatch — '+name,description:name+' · '+tr('r'+r)+' · '+S.own[s]+'/30 dinos',text:'I hatched '+name+'! '+S.own[s]+'/30 dinos'}); }
        catch(e){report('share',e);}
        finally {shareBusy=false;if(btn.isConnected)btn.disabled=false;}
      }

      // Daily dino parade: nine low-poly InstancedMesh parts, with shared geometry/materials and at most three instances.
      const PARADE=[]; let paradeUntil=0, paradeT=0;
      let PARADE_MESHES=[];
      function buildParadeMeshes(){
        if(PARADE_MESHES.length)return;
        const configs=[
          ['body',RBOX,3,(x)=>[0,.62,0,.53,.36,.66],0],
          ['belly',RBOX,3,(x)=>[0,.48,.18,.41,.22,.45],1],
          ['head',RBOX,3,(x)=>[.3,1.08,.38,.4,.33,.38],0],
          ['snout',BOX,3,(x)=>[.32,.98,.68,.35,.13,.22],1],
          ['tail',RBOX,3,(x)=>[-.78,.72,-.14,.43,.12,.13],2],
          ['legs',BOX,6,(x,j)=>[j%2? .27:-.27,.19,j%3===0?.18:-.16,.14,.29,.16],0],
          ['crest',CONE,9,(x,j)=>[-.46+(j%3)*.25,.99,-.05,.11,.2,.11],2],
          ['eyes',SPH,6,(x,j)=>[j%2?.43:.19,1.17,.68,.095,.11,.07],-1],
          ['pupils',SPH,6,(x,j)=>[j%2?.46:.16,1.17,.738,.044,.06,.035],-2],
        ];
        for(const [name,geo,count,pose,colorSlot] of configs){
          const mesh=new THREE.InstancedMesh(geo,M('#ffffff'),count);mesh.name='parade-'+name;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          for(let i=0;i<count;i++){dummy.position.set(0,-40,0);dummy.scale.setScalar(0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
          mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);PARADE_MESHES.push({name,mesh,count,pose,colorSlot});
        }
      }
      function tintParade(){
        for(const part of PARADE_MESHES)for(let j=0;j<part.count;j++){const p=PARADE[Math.floor(j/(part.count>3?part.count/3:1))];let c='#ffffff';if(p&&part.colorSlot>=0){const row=SP[p.s], pal=p.m?MUTPAL[p.m]:[row[3],row[4],row[5]];c=pal[part.colorSlot];}else if(part.colorSlot===-2)c='#17191c';part.mesh.setColorAt(j,new THREE.Color(c));}
        for(const p of PARADE_MESHES){if(p.mesh.instanceColor)p.mesh.instanceColor.needsUpdate=true;p.mesh.visible=PARADE.length>0;}
      }
      function stopParade(){PARADE.length=0;paradeUntil=0;for(const p of PARADE_MESHES)p.mesh.visible=false;$('paradeChip').classList.remove('on');}
      function startParade(){
        if(MODE==='edit'||state!=='play'||S.hatched<1||S.paradeSeenDay===dayIdx()||PARADE.length)return;
        const picks=[];for(let i=0;i<30;i++)if(S.own[i]>0){let m=0;for(let k=4;k>=1;k--)if(S.mm[i]&(1<<k)){m=k;break;}picks.push({s:i,m,r:SP[i][1]});}
        picks.sort((a,b)=>b.r-a.r||b.m-a.m);const chosen=picks.slice(0,3);if(!chosen.length)return;while(chosen.length<3)chosen.push({...chosen[chosen.length%picks.length]});
        S.paradeSeenDay=dayIdx();paradeT=0;paradeUntil=gameT+16;chosen.forEach((p,i)=>PARADE.push({...p,i,n:3,phase:i*Math.PI*2/3,x:0,z:0}));
        tintParade();save();SFX.chime();
      }
      function paradeUpdate(dt){
        if(!PARADE.length)return;paradeT+=dt;if(gameT>=paradeUntil){stopParade();return;}
        for(const p of PARADE){const a=paradeT*.9+p.phase;p.x=Math.sin(a)*2.8;p.z=9.8+Math.cos(a)*1.55;p.y=.04+Math.abs(Math.sin(paradeT*5+p.i))*.12;p.yaw=a+Math.PI/2;}
        for(const part of PARADE_MESHES){
          for(let j=0;j<part.count;j++){
            const idx=Math.floor(j/(part.count/3)),p=PARADE[idx];if(!p){dummy.position.set(0,-40,0);dummy.scale.setScalar(0);}else{
              const q=part.pose(p,j),lx=q[0],ly=q[1],lz=q[2],co=Math.cos(p.yaw),si=Math.sin(p.yaw);
              dummy.position.set(p.x+lx*co+lz*si,p.y+ly,p.z-lx*si+lz*co);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(q[3]*.62,q[4]*.62,q[5]*.62);
            }
            dummy.updateMatrix();part.mesh.setMatrixAt(j,dummy.matrix);
          }
          part.mesh.instanceMatrix.needsUpdate=true;
        }
      }
      function paradeHud(){
        const el=$('paradeChip');if(!PARADE.length||state!=='play'||panel||anyChase()||G.carry.length||S.paradeGiftDay===dayIdx()){el.classList.remove('on');return;}
        const [x,y]=proj(0,1.45,9.8);if(!Number.isFinite(x)||!Number.isFinite(y)){el.classList.remove('on');return;}
        el.textContent=tr('paradeTap');el.classList.add('on');setSty('paradeChip','transform','translate('+Math.round(clamp(x,72,333))+'px,'+Math.round(clamp(y,125,610))+'px) translate(-50%,-50%)');
      }
      function claimParade(){
        if(MODE==='edit'||!PARADE.length||S.paradeGiftDay===dayIdx())return;
        S.paradeGiftDay=dayIdx();const gift=Math.max(20,nice(rate()*5));S.cash+=gift;cashPop();for(const p of PARADE)burst(p.x,.8,p.z,8,'#ffe45e',2.5,3,.12,.55);
        SFX.coin(2);banner(tr('parade'),tr('paradeGot',fmt(gift)),'#ffe45e');save();$('paradeChip').classList.remove('on');
      }
      const banQ = [];
      let banBusy = false;
      function banner(a, b = '', col) {
        if (banQ.length > 2) banQ.shift();
        banQ.push([a, b, col]);
        if (!banBusy) nextBan();
      }
      function nextBan() {
        const it = banQ.shift();
        if (!it) {
          banBusy = false;
          return;
        }
        banBusy = true;
        const el = $('banner');
        el.children[0].textContent = it[0];
        el.children[0].style.color = it[2] || '#ffd33d';
        el.children[1].textContent = it[1];
        fitTxt(el.children[0], 385);
        fitTxt(el.children[1], 385);
        el.classList.remove('on');
        void el.offsetWidth;
        el.classList.add('on');
        setTimeout(nextBan, 1450);
      }
      const FLS = [];
      for (let i = 0; i < 10; i++) {
        const d = document.createElement('div');
        d.className = 'fl sx';
        $('fls').appendChild(d);
        FLS.push(d);
      }
      let flI = 0;
      function floatTxt(txt, x, y, col, big) {
        const d = FLS[flI++ % FLS.length];
        d.textContent = txt;
        d.style.left = clamp(x, 40, 365) + 'px';
        d.style.top = clamp(y, 60, 690) + 'px';
        d.style.color = col || '#fff';
        d.classList.toggle('big', !!big);
        d.classList.remove('on');
        void d.offsetWidth;
        d.classList.add('on');
      }
      function applyLang() {
        document.documentElement.lang = lang;
        document.querySelectorAll('[data-i]').forEach((e) => (e.textContent = tr(e.dataset.i)));
        document
          .querySelectorAll('.card,#tagl,#banner,#toast,#ldTip,#dragHint')
          .forEach((c) => (c.dir = lang === 'ar' ? 'rtl' : 'ltr'));
        buildLangBtns();
        $('ldTip').textContent = tr('tip' + (tipI % 3));
        if (ldTaps) $('ldTap').textContent = '🪙 +' + Math.min(ldTaps * 2, 50);
        fitTxt(document.querySelector('#logo .l1'), 372);
        fitTxt(document.querySelector('#logo .l2'), 372);
        fitTxt($('ldT'), 372);
        fitTxt(document.querySelector('#bDash b'), 76);
        fitTxt($('bPlay'), 150);
        // title promise with real numbers (Players' Choice pattern): biomes, baby dinos, distinct guardian moms
        $('promoT').textContent = ZN && ZN.length && GD.length ? tr('promo', ZN.length, SP.length, new Set(GD.map((q) => q.type)).size) : '';
        rkDraw(true);
        for (const k in TXT) delete TXT[k];
        HW.lk = '';
        if (panel === 'pShop') buildShop();
        if (panel === 'pDino') buildDino();
        if (panel === 'pDay') buildDay();
        CO.key = '';
      }
      function langBtn(l, onTap) {
        const b = document.createElement('button');
        b.className = 'lb pe fl-' + l;
        b.textContent = l.toUpperCase();
        tap(b, onTap);
        return b;
      }
      function pickLang(l) {
        if (l === lang) return;
        const i = langOrder.indexOf(l);
        langOrder[i] = lang;
        langOrder[0] = l;
        lang = l;
        SFX.click();
        applyLang();
        save();
      }
      function buildLangBtns() {
        const a = $('langs'),
          g = $('langs2'),
          c = $('lcur');
        a.innerHTML = '';
        g.innerHTML = '';
        c.innerHTML = '';
        for (const l of langOrder.slice(1)) {
          a.appendChild(langBtn(l, () => pickLang(l)));
          g.appendChild(langBtn(l, () => pickLang(l)));
        }
        c.appendChild(langBtn(lang, () => {}));
      }

      // ================= loader =================
      let tipI = 0,
        ldTaps = 0,
        ldPaid = false,
        ldDone = 0,
        ldShown = 0,
        ldLast = 0,
        ldCover = true; // the opaque loader still hides the canvas: the 3D scene is not drawn (nobody can see it)
      const LD_TOTAL = 100;
      const ldTipTimer = setInterval(() => {
        tipI++;
        const t = $('ldTip');
        t.textContent = tr('tip' + (tipI % 3));
        t.classList.remove('ch');
        void t.offsetWidth;
        t.classList.add('ch');
      }, 1600);
      function ldFrame(ts) {
        // time-based (not per frame): a slow device's long frames must not stretch the last percents into seconds
        const ms = ldLast ? Math.min(ts - ldLast, 250) : 16.7;
        ldLast = ts;
        ldShown = Math.min(ldDone, ldShown + Math.max(0.09 * ms, (ldDone - ldShown) * (1 - Math.exp(-ms / 58))));
        const p = Math.floor((ldShown / LD_TOTAL) * 100);
        $('ldFill').style.transform = 'scaleY(' + p / 100 + ')';
        const done = ldShown >= LD_TOTAL;
        $('ldP').textContent = (done ? tr('ready') + ' ' : '') + p + '%';
        if (done) {
          $('ldCrack').classList.add('on');
          $('ldDino').classList.add('on');
        }
        if (!(done && ldDone >= LD_TOTAL)) requestAnimationFrame(ldFrame);
      }
      const yieldF = () =>
        new Promise((r) => {
          let d = false;
          const f = () => {
            if (!d) {
              d = true;
              r();
            }
          };
          requestAnimationFrame(f);
          setTimeout(f, 60);
        });
      async function task(w, fn, to = 8000) {
        try {
          await withTO(fn(), to);
        } catch (e) {
          report('load', e);
        }
        ldDone += w;
        
        await yieldF();
      }
      $('ldTip').textContent = tr('tip0');
      requestAnimationFrame(ldFrame);
      // the loading egg is a toy: every tap squashes it and banks +2 coins (max 50) that land in the game when it opens,
      // so the first touch (Astrocade's time-to-first-interaction) happens while the game is still loading
      const ldBonus = () => Math.min(ldTaps * 2, 50);
      tap($('ldEgg'), () => {
        const e = $('ldEgg');
        e.classList.remove('pk');
        void e.offsetWidth;
        e.classList.add('pk');
        if (ldPaid) return;
        ldTaps++;
        const r = e.getBoundingClientRect(),
          l = $('loader').getBoundingClientRect(),
          k = (l.height / 720) || 1,
          pop = document.createElement('div');
        pop.className = 'ldPop num';
        pop.textContent = ldBonus() < 50 ? '+2' : tr('max');
        pop.style.left = ((r.left - l.left) / k + 30 + Math.random() * 50) + 'px';
        pop.style.top = ((r.top - l.top) / k + 10 + Math.random() * 30) + 'px';
        $('loader').appendChild(pop);
        setTimeout(() => pop.remove(), 650);
        $('ldTap').textContent = '🪙 +' + ldBonus();
      });

      // ================= 3D core =================
      let THREE, ADD, R, scene, cam, sun, hemi, BOX, RBOX, SPH, CYL, CONE, TOR, GEO, VCM, VCMS, SKDEPTH, VCL, dummy, sky;
      const MERGE = new Set();
      const MC = new Map(),
        MLC = new Map();
      let LOWFX = false;
      function M(c, o) {
        const key = c + (o ? JSON.stringify(o) : '');
        let m = MC.get(key);
        if (!m) {
          m = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.62, metalness: 0 }, o || {}));
          MC.set(key, m);
        }
        return m;
      }
      function ML(c) {
        let m = MLC.get(c);
        if (!m) {
          m = new THREE.MeshLambertMaterial({ color: c });
          MLC.set(c, m);
        }
        return m;
      }
      function mk(p, geo, sx, sy, sz, x, y, z, c, cast) {
        const m = new THREE.Mesh(geo, typeof c === 'string' ? M(c) : c);
        m.scale.set(sx, sy, sz);
        m.position.set(x, y, z);
        if (cast) m.castShadow = true;
        p.add(m);
        return m;
      }
      // tiny parts (eyes, claws, trims) never show the bevel: plain box = 12 tris instead of 108
      const bx = (p, w, h, d, x, y, z, c, cast) => mk(p, GEO === RBOX && Math.max(w, h, d) < 0.3 ? BOX : GEO, w, h, d, x, y, z, c, cast);
      const sp = (p, rx, ry, rz, x, y, z, c, cast) => mk(p, SPH, rx, ry, rz, x, y, z, c, cast);
      const cy = (p, r, h, x, y, z, c, cast) => mk(p, CYL, r, h, r, x, y, z, c, cast);
      const cn = (p, r, h, x, y, z, c, cast) => mk(p, CONE, r, h, r, x, y, z, c, cast);
      const tor = (p, r, x, y, z, c) => mk(p, TOR, r, r, r, x, y, z, c, 0);
      const rounded = (fn) => {
        const pg = GEO;
        GEO = RBOX;
        try {
          return fn();
        } finally {
          GEO = pg;
        }
      };
      const NI = new Map();
      function baseGeo(g) {
        let b = NI.get(g);
        if (!b) {
          b = g.index ? g.toNonIndexed() : g.clone();
          for (const k of Object.keys(b.attributes)) if (k !== 'position' && k !== 'normal') b.deleteAttribute(k);
          NI.set(g, b);
        }
        return b;
      }
      function colorize(g, c) {
        const n = g.attributes.position.count,
          col = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          col[i * 3] = c.r;
          col[i * 3 + 1] = c.g;
          col[i * 3 + 2] = c.b;
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      }
      // merge opaque primitive meshes under `root` (skipping userData.keep subtrees) into one vertex-colored mesh
      function flatten(root, cast, mat) {
        root.updateMatrixWorld(true);
        const inv = root.matrixWorld.clone().invert(),
          list = [];
        (function walk(o) {
          for (const c of o.children) {
            if (c.userData.keep) continue;
            if (c.isMesh && MERGE.has(c.geometry) && !c.material.transparent && !c.material.emissive.getHex()) list.push(c);
            walk(c);
          }
        })(root);
        if (list.length < 1) return null;
        const geos = [],
          mx = new THREE.Matrix4();
        for (const m of list) {
          const g = baseGeo(m.geometry).clone();
          mx.multiplyMatrices(inv, m.matrixWorld);
          g.applyMatrix4(mx);
          colorize(g, m.material.color);
          geos.push(g);
          m.parent.remove(m);
        }
        const merged = ADD.mergeGeometries(geos, false);
        geos.forEach((g) => g.dispose());
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, mat || VCM);
        mesh.castShadow = !!cast;
        mesh.receiveShadow = true;
        root.add(mesh);
        return mesh;
      }
      // rigid skin: a hierarchy of pivot groups (userData.pivot) holding primitive meshes becomes ONE SkinnedMesh
      // (each vertex 100% on its pivot's bone) -> 1 draw call for a whole animated creature
      function rigidSkin(root, mat) {
        root.userData.pivot = true;
        root.updateMatrixWorld(true);
        const inv = root.matrixWorld.clone().invert(),
          bones = [],
          B = {};
        (function mkBone(g, pb) {
          const b = new THREE.Bone();
          b.name = g.name || 'b' + bones.length;
          if (pb) {
            b.position.copy(g.position);
            b.quaternion.copy(g.quaternion);
            pb.add(b);
          }
          g.userData.bi = bones.length;
          bones.push(b);
          B[b.name] = b;
          for (const c of g.children) if (c.userData.pivot) mkBone(c, b);
        })(root, null);
        const geos = [],
          mx = new THREE.Matrix4();
        root.traverse((o) => {
          if (!o.isMesh || !MERGE.has(o.geometry)) return;
          let p = o.parent;
          while (p && !p.userData.pivot) p = p.parent;
          const bi = p ? p.userData.bi : 0;
          const g = baseGeo(o.geometry).clone();
          mx.multiplyMatrices(inv, o.matrixWorld);
          g.applyMatrix4(mx);
          colorize(g, o.material.color);
          const n = g.attributes.position.count,
            si = new Uint16Array(n * 4),
            sw = new Float32Array(n * 4);
          for (let i = 0; i < n; i++) {
            si[i * 4] = bi;
            sw[i * 4] = 1;
          }
          g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
          g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
          geos.push(g);
        });
        const geo = ADD.mergeGeometries(geos, false);
        geos.forEach((g) => g.dispose());
        const mesh = new THREE.SkinnedMesh(geo, mat || VCMS);
        // own shadow-depth material for every skinned caster: three's single shared depth material flipped between
        // skinned and static casters, rebuilding program parameters several times per frame in the shadow pass
        mesh.customDepthMaterial = SKDEPTH || (SKDEPTH = new THREE.MeshDepthMaterial());
        mesh.add(bones[0]);
        mesh.updateMatrixWorld(true);
        mesh.bind(new THREE.Skeleton(bones));
        mesh.castShadow = true;
        mesh.frustumCulled = false;
        for (const b of bones) b.userData.q0 = b.quaternion.clone();
        return { mesh, B };
      }
      function pivot(p, name, x, y, z) {
        const g = new THREE.Group();
        g.name = name;
        g.userData.pivot = true;
        g.position.set(x, y, z);
        p.add(g);
        return g;
      }

      // ---- procedural canvas textures (sRGB, mipmaps, anisotropy)
      function canvasTex(w, h, draw, rs, rt) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        draw(c.getContext('2d'), w, h);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = rs ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
        t.wrapT = rt ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
        t.anisotropy = Math.min(4, R.capabilities.getMaxAnisotropy());
        return t;
      }
      function speck(x, w, h, n, cols, r0, r1, wrap) {
        for (let i = 0; i < n; i++) {
          const px = Math.random() * w,
            py = Math.random() * h,
            r = r0 + Math.random() * (r1 - r0);
          x.fillStyle = cols[(Math.random() * cols.length) | 0];
          for (const [ox, oy] of wrap ? [[0, 0], [-w, 0], [w, 0], [0, -h], [0, h]] : [[0, 0]]) {
            x.beginPath();
            x.ellipse(px + ox, py + oy, r, r * rand(0.6, 1), Math.random() * 3, 0, 6.283);
            x.fill();
          }
        }
      }
      let TX = {};
      function buildTextures() {
        TX.grass = canvasTex(
          512,
          512,
          (x, w, h) => {
            x.fillStyle = '#5da544';
            x.fillRect(0, 0, w, h);
            x.globalAlpha = 0.18;
            speck(x, w, h, 40, ['#4c9136', '#6dba52', '#7cc45c'], 20, 60, true);
            x.globalAlpha = 1;
            const cols = ['#4f9c3a', '#6cc04f', '#7ccf5a', '#58a843', '#8bd866', '#447f30'];
            x.lineCap = 'round';
            for (let i = 0; i < 5200; i++) {
              const px = Math.random() * w,
                py = Math.random() * h,
                l = 3 + Math.random() * 6,
                a = -1.57 + rand(-0.5, 0.5);
              x.strokeStyle = cols[(Math.random() * cols.length) | 0];
              x.lineWidth = 1 + Math.random() * 1.4;
              for (const [ox, oy] of [[0, 0], [-w, 0], [w, 0], [0, -h], [0, h]]) {
                x.beginPath();
                x.moveTo(px + ox, py + oy);
                x.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l);
                x.stroke();
              }
            }
          },
          1,
          1
        );
        TX.grass.repeat.set(36, 36);
        TX.dirt = canvasTex(
          128,
          256,
          (x, w, h) => {
            const g = x.createLinearGradient(0, 0, w, 0);
            g.addColorStop(0, 'rgba(176,134,84,0)');
            g.addColorStop(0.18, 'rgba(176,134,84,1)');
            g.addColorStop(0.82, 'rgba(176,134,84,1)');
            g.addColorStop(1, 'rgba(176,134,84,0)');
            x.fillStyle = g;
            x.fillRect(0, 0, w, h);
            x.globalCompositeOperation = 'source-atop';
            speck(x, w, h, 260, ['#9a7248', '#c49a66', '#8a6440', '#d2ad7a'], 1, 3.5, true);
          },
          0,
          1
        );
        TX.dirt.repeat.set(1, 5);
        TX.yard = canvasTex(
          256,
          256,
          (x, w, h) => {
            x.fillStyle = '#d8bf88';
            x.fillRect(0, 0, w, h);
            speck(x, w, h, 900, ['#c9ad74', '#e6d19f', '#bf9f66', '#efdcae'], 0.8, 2.6, true);
            x.globalAlpha = 0.12;
            speck(x, w, h, 30, ['#b8965c', '#f0e0b8'], 12, 30, true);
          },
          1,
          1
        );
        TX.yard.repeat.set(5, 3);
        TX.nestDirt = canvasTex(
          256,
          256,
          (x, w, h) => {
            const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
            g.addColorStop(0, 'rgba(140,100,60,1)');
            g.addColorStop(0.75, 'rgba(150,110,66,1)');
            g.addColorStop(1, 'rgba(150,110,66,0)');
            x.fillStyle = g;
            x.fillRect(0, 0, w, h);
            x.globalCompositeOperation = 'source-atop';
            speck(x, w, h, 500, ['#7a5a36', '#b08654', '#6b4a2a', '#c9a06a'], 1, 3.5);
          },
          0,
          0
        );
        TX.straw = canvasTex(
          128,
          128,
          (x, w, h) => {
            x.fillStyle = '#c99a3a';
            x.fillRect(0, 0, w, h);
            const cols = ['#e8c15a', '#d4a73c', '#f5d77a', '#b8862c'];
            for (let i = 0; i < 700; i++) {
              const px = Math.random() * w,
                py = Math.random() * h,
                a = rand(-0.5, 0.5),
                l = rand(6, 16);
              x.strokeStyle = cols[(Math.random() * 4) | 0];
              x.lineWidth = rand(1, 2);
              x.beginPath();
              x.moveTo(px, py);
              x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
              x.stroke();
            }
          },
          1,
          1
        );
        TX.straw.repeat.set(6, 1);
        TX.strawMat = new THREE.MeshStandardMaterial({ map: TX.straw, roughness: 0.9 });
        TX.jungle = canvasTex(
          256,
          256,
          (x, w, h) => {
            x.fillStyle = '#3f7a34';
            x.fillRect(0, 0, w, h);
            x.globalAlpha = 0.25;
            speck(x, w, h, 30, ['#2f6a2a', '#4f8f3e'], 14, 34, true);
            x.globalAlpha = 1;
            speck(x, w, h, 420, ['#2e6b2a', '#5a9a44', '#7a5a2e', '#6b8a3a', '#8a6a3a'], 1.5, 5, true);
          },
          1,
          1
        );
        TX.jungle.repeat.set(12, 4);
        TX.ash = canvasTex(
          256,
          256,
          (x, w, h) => {
            x.fillStyle = '#4a3f3a';
            x.fillRect(0, 0, w, h);
            x.globalAlpha = 0.3;
            speck(x, w, h, 30, ['#3a3230', '#5a4e48'], 14, 34, true);
            x.globalAlpha = 1;
            speck(x, w, h, 600, ['#3a322e', '#5e524a', '#2e2826', '#6a5a50'], 1, 3.5, true);
            speck(x, w, h, 40, ['#ff6a1a', '#ffb02e'], 0.8, 1.6, true);
          },
          1,
          1
        );
        TX.ash.repeat.set(12, 6);
        TX.ice = canvasTex(
          256,
          256,
          (x, w, h) => {
            x.fillStyle = '#d6eefc';
            x.fillRect(0, 0, w, h);
            x.globalAlpha = 0.35;
            speck(x, w, h, 26, ['#bfe2f7', '#eaf7ff', '#ffffff'], 16, 40, true);
            x.globalAlpha = 0.5;
            x.strokeStyle = '#9ccbe8';
            x.lineWidth = 1.2;
            for (let i = 0; i < 26; i++) {
              let px = Math.random() * w,
                py = Math.random() * h;
              x.beginPath();
              x.moveTo(px, py);
              for (let k = 0; k < 4; k++) x.lineTo((px += rand(-22, 22)), (py += rand(-22, 22)));
              x.stroke();
            }
            x.globalAlpha = 1;
            speck(x, w, h, 260, ['#ffffff', '#c8e8fa', '#e8f6ff'], 1, 3, true);
          },
          1,
          1
        );
        TX.ice.repeat.set(12, 6);
        TX.crystal = canvasTex(
          256,
          256,
          (x, w, h) => {
            x.fillStyle = '#2e2448';
            x.fillRect(0, 0, w, h);
            x.globalAlpha = 0.35;
            speck(x, w, h, 30, ['#3a2f5a', '#241c3a', '#40345f'], 14, 34, true);
            x.globalAlpha = 1;
            speck(x, w, h, 500, ['#2a2140', '#463a6a', '#1f1a30'], 1, 3.5, true);
            speck(x, w, h, 70, ['#c8a8ff', '#7ff3ff', '#ff9ae8'], 0.8, 1.8, true);
          },
          1,
          1
        );
        TX.crystal.repeat.set(12, 6);
        TX.cloud = canvasTex(
          256,
          256,
          (x, w, h) => {
            x.fillStyle = '#eef6ff';
            x.fillRect(0, 0, w, h);
            x.globalAlpha = 0.5;
            speck(x, w, h, 40, ['#ffffff', '#dcecff', '#f8fbff'], 18, 46, true);
            x.globalAlpha = 1;
            speck(x, w, h, 120, ['#ffffff', '#e4f0ff'], 2, 6, true);
          },
          1,
          1
        );
        // soft top/bottom edge fade for the zone floors (alpha map: its own UVs, never repeated)
        TX.fade = canvasTex(4, 128, (x, w, h) => {
          const g = x.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#000');
          g.addColorStop(0.12, '#fff');
          g.addColorStop(0.88, '#fff');
          g.addColorStop(1, '#000');
          x.fillStyle = g;
          x.fillRect(0, 0, w, h);
        });
        TX.fade.colorSpace = THREE.NoColorSpace;
      }
      // egg shells: per rarity spotted texture (+ golden); cracks drawn live on a per-egg copy
      const EGG_TEX = [];
      function eggCanvas(r) {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d'),
          gold = r === 6;
        x.fillStyle = gold ? '#ffd23f' : EGGC[r];
        x.fillRect(0, 0, 128, 128);
        const sp = gold ? '#fff3a6' : EGGS[r];
        x.globalAlpha = 0.85;
        for (let i = 0; i < 16; i++) {
          x.fillStyle = sp;
          const px = Math.random() * 128,
            py = 18 + Math.random() * 92,
            rr = rand(4, 10);
          for (const ox of [0, -128, 128]) {
            x.beginPath();
            x.ellipse(px + ox, py, rr, rr * rand(0.6, 1), Math.random() * 3, 0, 6.283);
            x.fill();
          }
        }
        x.globalAlpha = 1;
        return c;
      }
      function makeEggTex(c) {
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = THREE.RepeatWrapping;
        t.anisotropy = 4;
        return t;
      }
      function crackCanvas(src, stage, seed) {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d');
        x.drawImage(src, 0, 0);
        let s = seed;
        const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
        x.strokeStyle = 'rgba(60,30,10,.9)';
        x.lineWidth = 2.6;
        x.lineJoin = 'round';
        for (let k = 0; k < stage; k++) {
          for (let j = 0; j < 2; j++) {
            let px = rnd() * 128,
              py = 50 + rnd() * 30;
            x.beginPath();
            x.moveTo(px, py);
            for (let i = 0; i < 6 + k * 2; i++) {
              px += rand(6, 12) * (rnd() < 0.5 ? -1 : 1);
              py += rand(-9, 9);
              x.lineTo(px, py);
            }
            x.strokeStyle = 'rgba(255,236,148,.92)'; x.lineWidth = 3.8; x.shadowColor = '#fff0a0'; x.shadowBlur = 5 + stage * 2; x.stroke();
            x.shadowBlur = 0; x.strokeStyle = 'rgba(60,30,10,.92)'; x.lineWidth = 1.5; x.stroke();
          }
        }
        return c;
      }
      let EGG_GEO, EGG_CANVAS = [];

      // ================= world =================
      // zones run north from the base: Plains -> Jungle -> Volcano -> Frozen -> Crystal Cave -> Sky Nest (King Rex)
      const SAFE_Z = 2,
        LOCK_Z = -145,
        ZN = [
          { i: 0, gz: SAFE_Z, top: -23, nest: { x: 0, z: -14 }, meat: { x: -7, z: -17.5 }, sleep: [{ x: 4.2, z: -18.4, yaw: -0.75 }], price: 0 },
          { i: 1, gz: -23, top: -45, nest: { x: 0.5, z: -33 }, meat: { x: 6.2, z: -37.5 }, sleep: [{ x: -4.6, z: -38.2, yaw: 0.7 }, { x: -1.8, z: -40.2, yaw: 0.2 }], price: 1500 },
          { i: 2, gz: -45, top: -67, nest: { x: -0.5, z: -55 }, meat: { x: -6.6, z: -59 }, sleep: [{ x: 4.8, z: -60, yaw: -0.6 }], price: 11000 },
          { i: 3, gz: -67, top: -89, nest: { x: 0.5, z: -77 }, meat: { x: 6.4, z: -81.5 }, sleep: [{ x: -5.4, z: -81, yaw: 0.6 }], price: 180000 },
          { i: 4, gz: -89, top: -111, nest: { x: -0.5, z: -99 }, meat: { x: -6.6, z: -104 }, sleep: [{ x: 5, z: -104.5, yaw: -0.6 }], price: 4.5e6 },
          { i: 5, gz: -111, top: LOCK_Z, nest: { x: 0, z: -127 }, meat: { x: 6.6, z: -134 }, sleep: [{ x: -1, z: -137.5, yaw: 0 }], price: 1e8 },
        ],
        PADS = [-3.4, -1.15, 1.15, 3.4].map((x) => ({ x, z: 5.4 })),
        PAD_ORDER = [1, 2, 0, 3],
        BOUND = { x0: -9.5, x1: 9.5, z1: 12.4 };
      ZN.forEach((Z) => {
        Z.eggs = [];
        Z.sus = 0;
        Z.hearT = 0;
        Z.noise = 0;
        Z.vis = { alt: 0, sit: 0, gold: false, rainT: 0, rainSpawn: 0, woke: false, first: false, next: 0, emptyT: 0, tipShown: false, roared: 0, counted: 0 };
      });
      const NEST = ZN[0].nest;
      const zoneOf = (z) => {
        for (let i = ZN.length - 1; i > 0; i--) if (z <= ZN[i].gz) return i;
        return 0;
      };
      const SOLID = []; // collision circles {x,z,r}
      const SOLIDB = []; // collision boxes {x,z,hx,hz} (base buildings; hero physics only)
      const SOLIDH = []; // hero-only circles (things a guardian must still reach, e.g. her feeding pile)
      // a prop placed at random must never plug the path, a nest or a feeding spot
      const freeSpot = (x, z) => Math.abs(x) > 2.2 && ZN.every((Z) => Math.hypot(x - Z.nest.x, z - Z.nest.z) > 3.8 && Math.hypot(x - Z.meat.x, z - Z.meat.z) > 2.4);
      const GATES = []; // {z, L, R (door leaves), open 0..1, tgt}
      let padRings = [],
        safeLine,
        smoke,
        archMesh,
        pillar,
        pathArrows,
        lavaGlow;
      const CRACKS = [];
      const SKY_TOP = '#3f9cff',
        SKY_BOT = '#d4efff';
      const FERN_DATA=[];
      let WATERFALL=null;
      function buildWorld() {
        BOX = new THREE.BoxGeometry(1, 1, 1);
        RBOX = new ADD.RoundedBoxGeometry(1, 1, 1, 1, 0.14);
        SPH = new THREE.IcosahedronGeometry(1, 1);
        CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
        CONE = new THREE.ConeGeometry(1, 1, 10);
        TOR = new THREE.TorusGeometry(1, 0.075, 6, 32, Math.PI);
        [BOX, RBOX, SPH, CYL, CONE, TOR].forEach((g) => MERGE.add(g));
        GEO = BOX;
        VCM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0 });
        // skinned creatures get their OWN material: one material shared by skinned and static meshes made three.js rebuild the
        // program parameters (getParameters) at every skinned/static switch, several times per frame in both passes
        VCMS = new THREE.MeshLambertMaterial({ vertexColors: true }); // Lambert: a giant filling the screen costs far less per pixel than PBR
        VCL = new THREE.MeshLambertMaterial({ vertexColors: true });
        dummy = new THREE.Object3D();
        scene = new THREE.Scene();
        const pm = new THREE.PMREMGenerator(R);
        // 64 px is plenty for a soft room light at intensity .35 on rough materials, and ~16x less GPU work than the default
        // 256 (fewer pixels and blur levels): the default cost ~3 s of the boot on a software GPU
        scene.environment = pm.fromScene(new ADD.RoomEnvironment(), 0.04, 0.1, 100, { size: 64 }).texture;
        scene.environmentIntensity = 0.35;
        pm.dispose();
        cam = new THREE.PerspectiveCamera(50, 720 / 1280, 0.5, 600);
        hemi = new THREE.HemisphereLight('#d6f0ff', '#5f8a38', 1.05);
        scene.add(hemi);
        sun = new THREE.DirectionalLight('#fff0d2', 2.5);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        const sc = sun.shadow.camera;
        sc.left = -17;
        sc.right = 17;
        sc.top = 20;
        sc.bottom = -20;
        sc.near = 1;
        sc.far = 90;
        sun.shadow.bias = -0.0012;
        sun.shadow.normalBias = 0.035;
        scene.add(sun, sun.target);
        buildTextures();
        // sky
        sky = new THREE.Mesh(
          new THREE.SphereGeometry(400, 24, 12),
          new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            uniforms: { top: { value: new THREE.Color(SKY_TOP) }, bot: { value: new THREE.Color(SKY_BOT) } },
            vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader:
              'uniform vec3 top;uniform vec3 bot;varying vec3 vP;void main(){float h=clamp(vP.y*1.6+.1,0.,1.);gl_FragColor=vec4(mix(bot,top,pow(h,.7)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
          })
        );
        sky.frustumCulled = false;
        sky.renderOrder = -2;
        scene.add(sky);
        // ground: grass everywhere + per-zone floors that fade in/out at their edges
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshLambertMaterial({ map: TX.grass }));
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        scene.add(ground);
        const flat = (w, h, x, z, mat, ro) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
          m.rotation.x = -Math.PI / 2;
          m.position.set(x, 0.02 + (ro || 0) * 0.01, z);
          m.receiveShadow = true;
          m.renderOrder = ro || 0;
          scene.add(m);
          return m;
        };
        const tm = (map) =>
          new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
        const zoneFloor = (map, z0, z1, zi) =>
          DZ.push({ o: flat(
            90,
            z0 - z1,
            0,
            (z0 + z1) / 2,
            new THREE.MeshLambertMaterial({ map, alphaMap: TX.fade, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
            1
          ), a: z0, b: z1, zi });
        zoneFloor(TX.jungle, -20, -48, 1);
        zoneFloor(TX.ash, -42.5, -69.5, 2);
        zoneFloor(TX.ice, -64.5, -91.5, 3);
        zoneFloor(TX.crystal, -86.5, -113.5, 4);
        // Sky Nest: a wide cloud deck over everything (the nest sits above the clouds)
        const cloudDeck = flat(220, 60, 0, -138, new THREE.MeshLambertMaterial({ map: TX.cloud, alphaMap: TX.fade, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 1);
        cloudDeck.material.map.repeat.set(20, 5);
        DZ.push({ o: cloudDeck, a: -108, b: -168, zi: 5 });
        flat(3.4, 144, 0, (SAFE_Z - 142) / 2 - 1, tm(TX.dirt), 2).material.map.repeat.set(1, 40);
        const yard = flat(19.4, 11.2, 0, 7.6, new THREE.MeshLambertMaterial({ map: TX.yard }), 3);
        yard.position.y = 0.035;
        // all nest + feeding-spot dirt patches in one mesh (one draw call)
        const patches = [];
        for (const Z of ZN)
          for (const [w, x, z] of [[10, Z.nest.x, Z.nest.z], [7, Z.meat.x, Z.meat.z]]) {
            const pg = new THREE.PlaneGeometry(w, w);
            pg.rotateX(-Math.PI / 2);
            pg.translate(x, 0.06, z);
            patches.push(pg);
          }
        const pm_ = new THREE.Mesh(ADD.mergeGeometries(patches, false), tm(TX.nestDirt));
        patches.forEach((g) => g.dispose());
        pm_.receiveShadow = true;
        pm_.renderOrder = 4;
        scene.add(pm_);
        // ---- static decor (merged into one Lambert mesh + one far mesh without shadows)
        let deco = new THREE.Group();
        const far = new THREE.Group();
        scene.add(deco, far);
        const tree = (x, z, s, pal, dead) => {
          const t = new THREE.Group();
          t.position.set(x, 0, z);
          t.scale.setScalar(s);
          t.rotation.y = Math.random() * 6;
          cy(t, 0.35, 3.2, 0, 1.6, 0, dead ? '#4a3a32' : '#8a5a2b', 1);
          if (dead) {
            for (let i = 0; i < 3; i++) {
              const b = cy(t, 0.12, 1.6, 0, 2.6 + i * 0.4, 0, '#4a3a32', 1);
              b.rotation.set(0, (i / 3) * 6.28, 0.9);
              b.position.x = Math.cos((i / 3) * 6.28) * 0.5;
              b.position.z = Math.sin((i / 3) * 6.28) * 0.5;
            }
          } else {
            sp(t, 2.1, 1.7, 2.1, 0, 4.1, 0, pal[0], 1);
            sp(t, 1.5, 1.3, 1.5, 0.9, 5.2, 0.3, pal[1], 1);
            sp(t, 1.3, 1.1, 1.3, -0.8, 4.9, -0.6, pal[1], 1);
          }
          deco.add(t);
        };
        const palm = (x, z, s, lc) => {
          const t = new THREE.Group();
          t.position.set(x, 0, z);
          t.scale.setScalar(s);
          t.rotation.y = Math.random() * 6;
          for (let i = 0; i < 5; i++) cy(t, 0.3 - i * 0.03, 1.1, i * 0.08, 0.55 + i * 1.05, 0, i % 2 ? '#9a6a3a' : '#8a5a2b', 1);
          for (let i = 0; i < 6; i++) {
            const l = bx(t, 0.6, 0.12, 2.6, 0, 5.6, 0, i % 2 ? lc || '#3f9e3a' : '#4fb847', 1);
            l.rotation.set(0.45, (i / 6) * 6.283, 0);
            l.position.set(Math.sin((i / 6) * 6.283) * 1.1, 5.4, Math.cos((i / 6) * 6.283) * 1.1);
          }
          deco.add(t);
        };
        const fern = (x, z, s, c1, c2) => {
          // Store frond transforms; a small per-biome InstancedMesh is animated after the static scenery is merged.
          FERN_DATA.push({x,z,s,c1:c1||'#3f9e3a',c2:c2||'#5bbd4a',phase:Math.random()*6.283});
        };
        const rock = (x, z, s, solid, col) => {
          const r = sp(deco, 1.2 * s, 0.85 * s, 1.0 * s, x, 0.45 * s, z, col || (Math.random() < 0.5 ? '#9aa39a' : '#8a938a'), 1);
          r.rotation.set(Math.random(), Math.random() * 6, Math.random() * 0.3);
          if (solid) (s < 0.8 ? SOLIDH : SOLID).push({ x, z, r: 1.15 * s }); // pebbles block the hero only (a giant dino just steps over)
        };
        const inFar = (fn) => {
          const nd = deco;
          deco = far;
          fn();
          deco = nd;
        };
        const PAL = [
          ['#3f9e3a', '#57b94a'],
          ['#2f8f3a', '#46a84a'],
          ['#4fae3e', '#7ccf5a'],
        ];
        const JPAL = [
          ['#1f6f2a', '#2f8f3a'],
          ['#236b30', '#3a9a3f'],
          ['#1b5e2a', '#2e7f3a'],
        ];
        // side walls per zone: plains trees -> dense jungle -> dead volcanic trees + basalt
        // pine for the Frozen zone: one dark green for every layer (user: no light/white layers)
        const pine = (x, z, s) => {
          const t = new THREE.Group();
          t.position.set(x, 0, z);
          t.scale.setScalar(s);
          t.rotation.y = Math.random() * 6;
          cy(t, 0.3, 2, 0, 1, 0, '#6b5a4a', 1);
          cn(t, 2, 2.6, 0, 2.8, 0, '#2f7a4f', 1);
          cn(t, 1.75, 1.2, 0, 3.55, 0, '#2f7a4f', 1);
          cn(t, 1.45, 2.2, 0, 4.4, 0, '#2f7a4f', 1);
          cn(t, 1.05, 1.5, 0, 5.3, 0, '#2f7a4f', 1);
          deco.add(t);
        };
        const ice = (x, z, s, solid) => {
          const t = new THREE.Group();
          t.position.set(x, 0, z);
          t.scale.setScalar(s);
          t.rotation.y = Math.random() * 6;
          for (let i = 0; i < 4; i++) {
            const c = cn(t, rand(0.25, 0.45), rand(1.4, 2.6), rand(-0.5, 0.5), 0.6, rand(-0.5, 0.5), i % 2 ? '#bfe8ff' : '#8fd0f5', 1);
            c.rotation.set(rand(-0.35, 0.35), 0, rand(-0.35, 0.35));
          }
          deco.add(t);
          if (solid) SOLID.push({ x, z, r: 0.9 * s });
        };
        const crys = (x, z, s, c1, c2) => {
          const t = new THREE.Group();
          t.position.set(x, 0, z);
          t.scale.setScalar(s);
          t.rotation.y = Math.random() * 6;
          for (let k = 0; k < 4; k++) {
            const c = cn(t, rand(0.3, 0.55), rand(1.8, 3.6), rand(-0.6, 0.6), 0.9, rand(-0.6, 0.6), k % 2 ? c1 || '#b98cff' : c2 || '#e0c8ff', 1);
            c.rotation.set(rand(-0.35, 0.35), 0, rand(-0.35, 0.35));
          }
          deco.add(t);
        };
        const cloud = (x, y, z, s) => {
          const t = new THREE.Group();
          t.position.set(x, y, z);
          t.scale.setScalar(s);
          for (let k = 0; k < 4; k++) sp(t, rand(1.2, 2), rand(0.8, 1.2), rand(1, 1.6), rand(-1.6, 1.6), rand(-0.2, 0.4), rand(-0.8, 0.8), k % 2 ? '#ffffff' : '#eef6ff');
          deco.add(t);
        };
        const column = (x, z, h) => {
          const t = new THREE.Group();
          t.position.set(x, 0, z);
          cy(t, 0.55, 0.3, 0, 0.15, 0, '#f4e2a8', 1);
          cy(t, 0.4, h, 0, h / 2 + 0.3, 0, '#fff4d6', 1);
          cy(t, 0.6, 0.3, 0, h + 0.45, 0, '#ffcf33', 1);
          deco.add(t);
          SOLID.push({ x, z, r: 0.7 });
        };
        for (let z = 18; z > -148; z -= 4.2) {
          const zi = zoneOf(z);
          if (zi >= 4) {
            for (const sx of [-1, 1]) {
              const x = sx * rand(11.6, 13.5);
              if (zi === 4) Math.random() < 0.6 ? crys(x, z + rand(-1.4, 1.4), rand(1.2, 1.8)) : rock(x, z, rand(1.2, 1.8), false, '#3a2f52');
              else cloud(x, rand(0.5, 1.5), z + rand(-1.4, 1.4), rand(1.1, 1.7));
              inFar(() => (zi === 4 ? crys(sx * rand(16, 24), z + rand(-2, 2), rand(1.6, 2.6), '#8a5ad8', '#c8a8ff') : cloud(sx * rand(16, 28), rand(-0.5, 2), z + rand(-2, 2), rand(1.6, 2.6))));
            }
            continue;
          }
          for (const sx of [-1, 1]) {
            const x = sx * rand(11.6, 13.5);
            if (zi === 0) Math.random() < 0.25 ? palm(x, z + rand(-1, 1), rand(0.9, 1.2)) : tree(x, z + rand(-1.4, 1.4), rand(0.9, 1.3), PAL[(Math.random() * 3) | 0]);
            else if (zi === 1) Math.random() < 0.6 ? palm(x, z + rand(-1, 1), rand(1, 1.35), '#2a8a3a') : tree(x, z + rand(-1.4, 1.4), rand(1.1, 1.5), JPAL[(Math.random() * 3) | 0]);
            else if (zi === 2) Math.random() < 0.5 ? tree(x, z + rand(-1.4, 1.4), rand(0.9, 1.3), null, true) : rock(x, z, rand(1.2, 1.8), false, '#4a4242');
            else Math.random() < 0.7 ? pine(x, z + rand(-1.4, 1.4), rand(1, 1.4)) : ice(x, z, rand(1.2, 1.8));
            inFar(() => (zi === 3 ? pine(sx * rand(16, 24), z + rand(-2, 2), rand(1.2, 1.8)) : zi === 2 ? rock(sx * rand(16, 24), z + rand(-2, 2), rand(1.6, 2.6), false, '#3e3838') : tree(sx * rand(16, 24), z + rand(-2, 2), rand(1.1, 1.6), (zi ? JPAL : PAL)[(Math.random() * 3) | 0])));
            if (Math.random() < 0.7 && zi < 2) fern(sx * rand(10, 11.2), z + rand(-2, 2), rand(0.8, 1.3) * (zi ? 1.5 : 1), zi ? '#2a7a32' : null, zi ? '#3f9e3a' : null);
          }
        }
        inFar(() => {
          for (let i = 0; i < 14; i++) tree(rand(-40, 40), rand(22, 40), rand(1.2, 1.8), PAL[(Math.random() * 3) | 0]);
          // beyond the Sky Nest: a sea of clouds + floating islands
          for (let i = 0; i < 14; i++) cloud(rand(-40, 40), rand(-1, 3), rand(-150, -175), rand(2, 3.4));
          for (const [x, z] of [[-26, -128], [28, -118], [-30, -100], [34, -140]]) {
            const t = new THREE.Group();
            t.position.set(x, 9 + rand(0, 5), z);
            cn(t, 4, 5, 0, -2.5, 0, '#8a6a4a', 0).rotation.x = Math.PI;
            cy(t, 4, 0.8, 0, 0.4, 0, '#5bbd4a', 0);
            tree(x, z, 1, PAL[0]);
            deco.children[deco.children.length - 1].position.y = t.position.y + 0.8;
            deco.add(t);
          }
        });
        // landmark rocks inside the field (solid: routing choices on the escape)
        rock(-5.2, -6.5, 1.1, true);
        rock(6.2, -9.5, 1.3, true);
        rock(-7.5, -20.5, 1.1, true);
        rock(7.8, -21, 1.0, true);
        for (let i = 0; i < 14; i++) fern(rand(-9, 9), rand(-21, -3), rand(0.6, 1));
        for (let i = 0; i < 10; i++) {
          const x = rand(-10, 10) * (Math.random() < 0.5 ? 1 : -1),
            z = rand(-21, -2);
          rock(x, z, rand(0.25, 0.45), false); // pebbles (<40 cm) are stepped over, never a wall: running straight into one stuck the hero
        }
        // jungle: giant ferns, fallen logs (solid), mossy rocks
        for (let i = 0; i < 16; i++) fern(rand(-9, 9), rand(-43, -25), rand(1.2, 2), '#2a7a32', '#3f9e3a');
        for (const [x, z, a] of [[-5.5, -28.5, 0.3], [5.6, -41.5, -0.4]]) {
          const lg = cy(deco, 0.55, 4.2, x, 0.5, z, '#7a5230', 1);
          lg.rotation.set(0, a, Math.PI / 2);
          SOLID.push({ x: x - 1.2 * Math.cos(a), z: z + 1.2 * Math.sin(a), r: 0.9 }, { x, z, r: 0.9 }, { x: x + 1.2 * Math.cos(a), z: z - 1.2 * Math.sin(a), r: 0.9 });
        }
        rock(6.8, -27, 1.2, true, '#6f8a64');
        rock(-7, -43, 1.0, true, '#6f8a64');
        // A narrow, translucent waterfall at the jungle's far edge (off the readable running path).
        const wfMat=new THREE.MeshBasicMaterial({color:'#92eff0',transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false});
        WATERFALL=new THREE.Mesh(new THREE.PlaneGeometry(2.2,5.6),wfMat);WATERFALL.position.set(-8.75,2.8,-34);WATERFALL.rotation.y=-.08;deco.add(WATERFALL);
        // volcano: basalt rocks + vents
        rock(5.8, -49.5, 1.3, true, '#4a4242');
        rock(-6.2, -63, 1.4, true, '#4a4242');
        rock(7, -64, 1.1, true, '#4a4242');
        for (let i = 0; i < 12; i++) {
          const x = rand(-9.5, 9.5),
            z = rand(-66, -47);
          const rs = rand(0.3, 0.6);
          rock(x, z, rs, rs >= 0.48 && freeSpot(x, z), '#3e3838'); // only knee-high basalt blocks; pebbles are stepped over
        }
        for (const [x, z] of [[-7.8, -50], [8.2, -58]]) {
          SOLID.push({ x, z, r: 1.3 });
          cn(deco, 1.4, 1.2, x, 0.6, z, '#3e3838', 1);
          cy(deco, 0.45, 0.1, x, 1.22, z, '#ff7a2e', 0);
        }
        // frozen: ice spikes (solid), snowdrifts, a few pines inside the field, a frozen pond
        ice(-6, -71, 1.2, true);
        ice(6.5, -73.5, 1.1, true);
        ice(-7.2, -86, 1.3, true);
        ice(7.4, -87, 1.0, true);
        for (let i = 0; i < 10; i++) sp(deco, rand(0.8, 1.8), rand(0.25, 0.45), rand(0.8, 1.6), rand(-9.5, 9.5), 0.1, rand(-88, -68), '#f4fbff', 0);
        for (const [x, z] of [[-8.6, -77], [8.8, -79], [-8.8, -84]]) {
          const sc = rand(0.9, 1.1);
          pine(x, z, sc);
          SOLID.push({ x, z, r: 1.2 * sc });
        }
        flat(6.5, 4.5, -4.8, -83, new THREE.MeshLambertMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 5);
        // crystal cave: stalagmites + crystal clusters (the ringing alarm crystals are added as their own objects)
        for (const [x, z, s] of [[-6.5, -92.5, 1.2], [7, -95, 1.1], [-7.4, -108, 1.3], [7.6, -109, 1.0]]) {
          crys(x, z, s, '#8a5ad8', '#c8a8ff');
          SOLID.push({ x, z, r: 0.9 * s });
        }
        for (let i = 0; i < 12; i++) {
          const r = rand(0.3, 0.7),
            x = rand(-9.5, 9.5),
            z = rand(-110, -90);
          cn(deco, r, rand(1, 2.6), x, 0.6, z, Math.random() < 0.5 ? '#3a2f52' : '#4a3d66', 1);
          if (freeSpot(x, z)) SOLIDH.push({ x, z, r: r + 0.1 });
        }
        for (const c of CRYS) {
          crys(c.x, c.z, 0.5, '#7ff3ff', '#ff9ae8'); // the ringing ones: bright, right next to the path (solid: you brush past them)
          SOLIDH.push({ x: c.x, z: c.z, r: 0.5 });
        }
        // sky nest: golden columns along the path, a golden pedestal under the nest, a rainbow over the path
        for (const z of [-114, -120, -126, -132, -138]) for (const sx of [-1, 1]) column(sx * 5.4, z, 3.2);
        cy(deco, 3.4, 0.35, ZN[5].nest.x, 0.17, ZN[5].nest.z, '#ffd24a', 1);
        // rainbow behind the golden nest (backdrop, never between the camera and the hero)
        ['#ff5a5a', '#ff9a3c', '#ffe14a', '#7dff6a', '#5ad8ff', '#b88bff'].forEach((c, k) => tor(deco, 9.5 - k * 0.6, 0, 0, -143, c));
        // big volcano + hills in the distance (world landmark)
        const vol = new THREE.Group();
        vol.position.set(62, 0, -150);
        cn(vol, 38, 46, 0, 22, 0, '#7a5a4a', 0);
        cn(vol, 26, 18, 0, 38, 0, '#6b4a3a', 0);
        cy(vol, 9, 2, 0, 47.5, 0, '#ff7a2e', 0);
        // own mesh (not in a zone band): the landmark and its smoke column are always seen together, title included
        scene.add(vol);
        flatten(vol, false, VCL);
        for (let i = 0; i < 9; i++) sp(far, rand(20, 34), rand(8, 16), rand(14, 22), (i % 2 ? 1 : -1) * rand(60, 100), 0, -60 - i * 14, i % 2 ? '#8a8a9a' : '#7a7a8a', 0);
        // lava cracks on the volcano floor (one emissive mesh)
        const lv = new THREE.Group();
        for (let i = 0; i < 16; i++) {
          const c = bx(lv, rand(1.5, 3.5), 0.03, rand(0.12, 0.22), rand(-9, 9), 0.06, rand(-66, -47), '#ff6a1a');
          c.rotation.y = rand(0, 3);
        }
        lavaGlow = flatten(lv, false, new THREE.MeshBasicMaterial({ vertexColors: true, color: '#ffffff' }));
        lavaGlow.receiveShadow = false;
        scene.add(lv);
        // zone walls with a gate opening in the middle (door leaves are their own meshes so they can swing open)
        // gate lintels live in their own merged mesh: it fades while the hero walks under/just past a gate (no x-ray through it)
        const LNT = new THREE.Group();
        scene.add(LNT);
        const wall = (gz, style) => {
          const w = new THREE.Group();
          w.position.set(0, 0, gz);
          for (let x = -12.5; x <= 12.5; x += 1.1) {
            if (Math.abs(x) < 2.6) continue;
            if (style === 0) {
              const h = rand(2.8, 3.6);
              bx(w, 0.8, h, 0.8, x, h / 2, rand(-0.15, 0.15), Math.round(x * 10) % 2 ? '#8a5a2b' : '#7a4d24', 1);
            } else if (style === 1) {
              const h = rand(2.4, 3.4);
              rounded(() => bx(w, 1.05, h, 1.1, x, h / 2, rand(-0.2, 0.2), Math.random() < 0.5 ? '#5a5050' : '#4a4242', 1));
            } else if (style === 4) {
              const h = rand(2.4, 3.4);
              cy(w, 0.5, h, x, h / 2, rand(-0.2, 0.2), Math.random() < 0.5 ? '#fff4d6' : '#ffffff', 1);
              sp(w, 0.8, 0.5, 0.8, x, h + 0.1, 0, '#ffffff', 1);
            } else if (style === 2) {
              const h = rand(3, 4.4);
              bx(w, 1.1, h, 1.2, x, h / 2, rand(-0.2, 0.2), Math.random() < 0.5 ? '#bfe8ff' : '#dff4ff', 1);
            } else {
              const h = rand(3, 5);
              const c = cn(w, 0.62, h, x, h / 2, rand(-0.25, 0.25), Math.random() < 0.5 ? '#b98cff' : '#d8b8ff', 1);
              c.rotation.z = rand(-0.2, 0.2);
            }
          }
          const pc = style === 4 ? '#ffcf33' : style === 3 ? '#8a5ad8' : style === 2 ? '#9fd8f5' : style === 1 ? '#3a3232' : '#6b4520';
          bx(w, 0.9, 5, 0.9, -2.6, 2.5, 0, pc, 1);
          bx(w, 0.9, 5, 0.9, 2.6, 2.5, 0, pc, 1);
          bx(LNT, 6.2, 0.8, 0.9, 0, 4.7, gz, pc, 1);
          if (style === 0) for (let i = 0; i < 18; i++) sp(w, rand(0.5, 0.9), rand(0.4, 0.7), rand(0.4, 0.7), (i % 2 ? 1 : -1) * rand(3.4, 12), rand(3, 4.4), rand(-0.4, 0.4), '#2f8f3a', 1);
          if (style === 1) for (const sx of [-1, 1]) cn(w, 0.35, 1.2, sx * 2.6, 5.6, 0, '#f0e6d0', 1); // horn spikes
          deco.add(w);
          // door: two leaves hinged at the posts
          const leaves = [];
          for (const sx of [-1, 1]) {
            const L = new THREE.Group();
            L.position.set(sx * 2.15, 0, gz);
            const inner = new THREE.Group();
            if (style >= 2) {
              rounded(() => bx(inner, 2.1, 4, 0.8, -sx * 1.05, 2, 0, style === 4 ? '#fff4d6' : style === 3 ? '#cdb0ff' : '#cfeeff', 1));
              bx(inner, 1.2, 1.1, 0.25, -sx * 1.05, 2.3, 0.5, style === 4 ? '#ffcf33' : style === 3 ? '#9a6ae8' : '#9fd8f5', 1);
            } else {
              for (let i = 0; i < 2; i++) bx(inner, 0.62, 3.8, 0.5, -sx * (0.4 + i * 1.05), 1.9, 0.1, style === 1 ? '#5a4a3a' : '#8a5a2b', 1);
              bx(inner, 2.1, 0.3, 0.55, -sx * 1.05, 2.8, 0.15, style === 1 ? '#3a3232' : '#6b4520', 1);
              bx(inner, 2.1, 0.3, 0.55, -sx * 1.05, 1.0, 0.15, style === 1 ? '#3a3232' : '#6b4520', 1);
              if (sx < 0) {
                bx(inner, 1.4, 1.2, 0.3, -sx * 2.1 + 0.05, 2.3, 0.45, '#ffcf33', 1); // lock plate
                bx(inner, 0.8, 0.6, 0.35, -sx * 2.1 + 0.05, 3.05, 0.45, '#9aa39a', 1); // shackle
              }
            }
            L.add(inner);
            flatten(inner, true);
            scene.add(L);
            leaves.push(L);
            DZ.push({ o: L, a: gz + 1, b: gz - 1, zi: GATES.length + 1 });
          }
          GATES.push({ z: gz, L: leaves, open: 0, tgt: 0, v: 0, hold: 0, st: style });
        };
        wall(ZN[1].gz, 0);
        wall(ZN[2].gz, 1);
        wall(ZN[3].gz, 2);
        wall(ZN[4].gz, 3);
        wall(ZN[5].gz, 4);
        wall(LOCK_Z, 4);
        LINT = flatten(LNT, true, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }));
        // base: fence (back + sides), arch gate, hut, props
        const base = new THREE.Group();
        const post = (x, z) => bx(base, 0.3, 1.5, 0.3, x, 0.75, z, '#8a5a2b', 1);
        for (let x = -9.6; x <= 9.61; x += 1.6) post(x, 13);
        for (let z = 2.4; z <= 13; z += 1.6) {
          post(-9.8, z);
          post(9.8, z);
        }
        for (const y of [0.55, 1.15]) {
          bx(base, 19.6, 0.18, 0.14, 0, y, 13, '#b07a3f', 1);
          bx(base, 0.14, 0.18, 10.8, -9.8, y, 7.6, '#b07a3f', 1);
          bx(base, 0.14, 0.18, 10.8, 9.8, y, 7.6, '#b07a3f', 1);
        }
        const arch = new THREE.Group();
        for (const sx of [-1, 1]) {
          SOLID.push({ x: sx * 3.2, z: SAFE_Z, r: 0.42 });
          bx(arch, 0.55, 4.2, 0.55, sx * 3.2, 2.1, SAFE_Z, '#8a5a2b', 1);
          sp(arch, 0.5, 0.5, 0.5, sx * 3.2, 4.4, SAFE_Z, '#ffcf33', 1);
        }
        bx(arch, 7.2, 0.9, 0.35, 0, 3.6, SAFE_Z, '#ff9a1f', 1);
        bx(arch, 7.4, 0.2, 0.4, 0, 3.1, SAFE_Z, '#c96a10', 1);
        scene.add(arch);
        archMesh = flatten(arch, true, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 1 }));
        rounded(() => {
          bx(base, 3.4, 2.4, 3, 6.6, 1.2, 10.6, '#c98d4e', 1);
          const roof = bx(base, 4.2, 0.4, 3.8, 6.6, 2.8, 10.6, '#d8452f', 1);
          roof.rotation.z = 0.08;
          bx(base, 1, 1.5, 0.2, 6.6, 0.75, 9.05, '#6b4520', 0);
          bx(base, 1.4, 0.9, 1, -7.4, 0.45, 11.6, '#e0b84a', 1);
          bx(base, 1.4, 0.9, 1, -6.1, 0.45, 11.9, '#d4a73c', 1);
          bx(base, 1.3, 0.9, 1, -6.8, 1.35, 11.7, '#e8c15a', 1);
          bx(base, 2.2, 0.6, 0.9, -7.6, 0.3, 8.6, '#8a5a2b', 1);
        });
        SOLIDB.push({ x: 6.6, z: 10.6, hx: 1.75, hz: 1.55 }, { x: -6.75, z: 11.75, hx: 1.4, hz: 0.65 }, { x: -7.6, z: 8.6, hx: 1.1, hz: 0.45 });
        for (const p of PADS) {
          cy(base, 1.05, 0.35, p.x, 0.17, p.z, '#b8b0a0', 1);
          cy(base, 0.95, 0.06, p.x, 0.37, p.z, '#d6cdb8', 0);
        }
        deco.add(base);
        // the 4 straw pad rims: one merged mesh (static, one draw call)
        const rims = PADS.map((p) => new THREE.TorusGeometry(0.72, 0.2, 8, 20).rotateX(-Math.PI / 2).translate(p.x, 0.45, p.z));
        const rim = new THREE.Mesh(ADD.mergeGeometries(rims, false), TX.strawMat);
        rims.forEach((g) => g.dispose());
        rim.receiveShadow = true;
        scene.add(rim);
        for (const p of PADS) {
          const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.35, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(p.x, 0.06, p.z);
          ring.renderOrder = 4;
          scene.add(ring);
          padRings.push(ring);
        }
        // nests (straw bowls) + feeding spots per zone
        for (const Z of ZN) {
          const nt_ = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.55, 10, 28), TX.strawMat);
          nt_.rotation.x = -Math.PI / 2;
          nt_.position.set(Z.nest.x, 0.35, Z.nest.z);
          nt_.scale.z = 0.8;
          nt_.castShadow = nt_.receiveShadow = true;
          scene.add(nt_);
          Z.nestD = { o: nt_, a: Z.nest.z + 3, b: Z.nest.z - 3, zi: Z.i };
          DZ.push(Z.nestD);
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * 6.283 + rand(-0.2, 0.2);
            const s = bx(deco, 0.12, 0.12, rand(1.2, 2), Z.nest.x + Math.cos(a) * 2.6, 0.55, Z.nest.z + Math.sin(a) * 2.6, Z.i === 2 ? '#3a2e2a' : '#8a5a2b', 1);
            s.rotation.set(rand(-0.3, 0.3), -a + rand(-0.6, 0.6), 0.3);
          }
          const meat = new THREE.Group();
          meat.position.set(Z.meat.x, 0, Z.meat.z);
          SOLIDH.push({ x: Z.meat.x, z: Z.meat.z, r: 0.9 }); // the hero can't wade through the pile (the mama still eats from it)
          for (let i = 0; i < 5; i++) {
            if (Z.i === 2) {
              // herbivore mama: a pile of giant fern leaves
              const l = bx(meat, 0.5, 0.12, 1.8, rand(-0.6, 0.6), 0.2 + i * 0.12, rand(-0.6, 0.6), i % 2 ? '#3f9e3a' : '#5bbd4a', 1);
              l.rotation.y = Math.random() * 3;
            } else {
              sp(meat, 0.6, 0.45, 0.5, rand(-0.8, 0.8), 0.35 + i * 0.12, rand(-0.8, 0.8), '#c8453a', 1);
              const b = cy(meat, 0.1, 1.1, rand(-0.8, 0.8), 0.4 + i * 0.1, rand(-0.8, 0.8), '#f4ecd8', 1);
              b.rotation.z = 1.5;
              b.rotation.y = Math.random() * 3;
            }
          }
          deco.add(meat);
        }
        // one merged mesh per zone band so frustum culling skips the zones the camera cannot see
        const flattenZones = (root, cast) => {
          const bands = ZN.map(() => new THREE.Group());
          for (const c of [...root.children]) bands[zoneOf(c.position.z)].add(c);
          bands.forEach((b, i) => {
            root.add(b);
            flatten(b, cast, VCL);
            if (i >= 4) FARB.push(b);
            ZBAND[i].push(b);
          });
        };
        flattenZones(deco, true);
        flattenZones(far, false);
        buildFernInstancing();
        // clouds
        const clouds = new THREE.Group();
        rounded(() => {
          for (let i = 0; i < 12; i++) {
            const c = new THREE.Group();
            c.position.set(rand(-70, 70), rand(34, 52), rand(-170, -30));
            const n = 3 + ((Math.random() * 3) | 0);
            for (let j = 0; j < n; j++) bx(c, rand(6, 11), rand(3, 5), rand(5, 8), j * 5 - n * 2.5, rand(-1, 1), rand(-1.5, 1.5), '#ffffff');
            clouds.add(c);
          }
        });
        flatten(clouds, false, new THREE.MeshBasicMaterial({ vertexColors: true }));
        scene.add(clouds);
        // volcano + vent smoke (instanced puffs)
        smoke = new THREE.InstancedMesh(SPH, new THREE.MeshLambertMaterial({ color: '#8a8a8a', transparent: true, opacity: 0.55, depthWrite: false }), 11);
        smoke.frustumCulled = false;
        smoke.userData.p = [...Array(11)].map((_, i) => ({ t: i / 11 }));
        scene.add(smoke);
        // safe line + escape-path arrows
        const sg = [];
        for (let x = -9.2; x <= 9.21; x += 1.15) {
          const d = new THREE.PlaneGeometry(0.7, 0.22);
          d.rotateX(-Math.PI / 2);
          d.translate(x, 0.06, SAFE_Z);
          sg.push(d);
        }
        safeLine = new THREE.Mesh(ADD.mergeGeometries(sg, false), new THREE.MeshBasicMaterial({ color: '#7dff6a', transparent: true, opacity: 0.85, depthWrite: false }));
        sg.forEach((g) => g.dispose());
        safeLine.renderOrder = 5;
        scene.add(safeLine);
        const arrowGeo = new THREE.ShapeGeometry(
          new THREE.Shape([new THREE.Vector2(-0.55, 0.25), new THREE.Vector2(0, -0.35), new THREE.Vector2(0.55, 0.25), new THREE.Vector2(0.3, 0.25), new THREE.Vector2(0, -0.03), new THREE.Vector2(-0.3, 0.25)])
        );
        arrowGeo.rotateX(-Math.PI / 2);
        pathArrows = new THREE.InstancedMesh(arrowGeo, new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0, depthWrite: false }), 9);
        pathArrows.renderOrder = 6;
        pathArrows.frustumCulled = false;
        scene.add(pathArrows);
        pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.9, 1.1, 14, 20, 1, true),
          new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
        );
        pillar.visible = false;
        pillar.renderOrder = 8;
        scene.add(pillar);
        // lava crack hazards (volcano chase): warning disc + ring
        for (let i = 0; i < 4; i++) {
          const m = new THREE.Mesh(new THREE.CircleGeometry(1.35, 28), new THREE.MeshBasicMaterial({ color: '#ff6a1a', transparent: true, opacity: 0, depthWrite: false }));
          m.rotation.x = -Math.PI / 2;
          m.renderOrder = 7;
          m.visible = false;
          scene.add(m);
          CRACKS.push({ m, st: 'off', t: 0, x: 0, z: 0 });
        }
        // egg geometry: wider bottom, pointed top
        EGG_GEO = new THREE.SphereGeometry(0.5, 18, 12);
        const pa = EGG_GEO.attributes.position;
        for (let i = 0; i < pa.count; i++) {
          const y = pa.getY(i) / 0.5,
            k = 1 - 0.16 * y;
          pa.setXYZ(i, pa.getX(i) * k, pa.getY(i) * 1.28, pa.getZ(i) * k);
        }
        EGG_GEO.computeVertexNormals();
        EGG_GEO.translate(0, 0.5 * 1.28, 0);
        for (let r = 0; r < 7; r++) {
          EGG_CANVAS[r] = eggCanvas(r);
          EGG_TEX[r] = makeEggTex(EGG_CANVAS[r]);
        }
        buildFx();
        buildCoins();
        buildRain();
        buildBlobs();
        buildWaves();
      }
      const EGGMAT = [];
      const eggMat = (r) =>
        EGGMAT[r] ||
        (EGGMAT[r] = new THREE.MeshStandardMaterial({
          map: EGG_TEX[r],
          roughness: r === 6 || r >= 3 ? 0.25 : 0.45,
          metalness: r === 6 ? 0.45 : 0,
          emissive: r >= 1 && r !== 6 ? EGGC[r] : '#000000',
          emissiveIntensity: r >= 1 && r !== 6 ? 0.1 : 0,
        }));
      function buildFernInstancing(){
        if(!fernParent){fernParent=new THREE.Object3D();fernTmp=new THREE.Object3D();fernMat=new THREE.Matrix4();}
        const by=ZN.map(()=>[]);for(const f of FERN_DATA)by[zoneOf(f.z)].push(f);
        const parent=new THREE.Object3D(),leaf=new THREE.Object3D(),mx=new THREE.Matrix4();
        by.forEach((list,zi)=>{if(!list.length)return;const group=new THREE.Group(),mesh=new THREE.InstancedMesh(BOX,M('#ffffff'),list.length*5);mesh.name='swaying-fern-fronds-z'+zi;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh);scene.add(group);ZBAND[zi].push(group);
          list.forEach((f,i)=>{f.zone=zi;f.mesh=mesh;f.start=i*5;parent.position.set(f.x,0,f.z);parent.scale.setScalar(f.s);parent.updateMatrix();for(let j=0;j<5;j++){leaf.position.set(Math.sin(j/5*6.283)*.5,.35,Math.cos(j/5*6.283)*.5);leaf.rotation.set(-.6,j/5*6.283+f.phase,0);leaf.scale.set(.35,.08,1.4);leaf.updateMatrix();mx.multiplyMatrices(parent.matrix,leaf.matrix);mesh.setMatrixAt(f.start+j,mx);mesh.setColorAt(f.start+j,new THREE.Color(j%2?f.c1:f.c2));}});
          mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
        });
      }
      function makeEgg(r, gold) {
        const m = new THREE.Mesh(EGG_GEO, eggMat(gold ? 6 : r));
        m.castShadow = true;
        m.userData = { r, gold: !!gold };
        return m;
      }

      // ---- particles: one InstancedMesh pool
      const FXN = 420,
        FX = [];
      let fx,
        fxI = 0;
      const FXC = new Map();
      function buildFx() {
        fx = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), FXN);
        fx.frustumCulled = false;
        fx.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        for (let i = 0; i < FXN; i++) {
          FX.push({ l: 0, on: false });
          fx.setMatrixAt(i, dummy.matrix);
          fx.setColorAt(i, new THREE.Color('#ffffff'));
        }
        scene.add(fx);
        for (let i = 0; i < 6; i++) {
          const m = new THREE.Mesh(
            new THREE.RingGeometry(0.82, 1, 36),
            new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
          );
          m.rotation.x = -Math.PI / 2;
          m.visible = false;
          m.renderOrder = 9;
          scene.add(m);
          RINGS.push({ m, t: 1, d: 1 });
        }
      }
      function burst(x, y, z, n, col, spd, up, size, life, grav = 14) {
        let c = FXC.get(col);
        if (!c) FXC.set(col, (c = new THREE.Color(col)));
        if (LOWFX) n = Math.ceil(n / 2);
        for (let k = 0; k < n; k++) {
          const qi = fxI++ % FXN,
            q = FX[qi];
          const a = Math.random() * 6.283,
            e = Math.random() * 2 - 1,
            r = Math.sqrt(1 - e * e);
          q.x = x;
          q.y = y;
          q.z = z;
          q.vx = Math.cos(a) * r * spd * rand(0.4, 1);
          q.vy = e * spd * 0.5 + up * rand(0.6, 1.2);
          q.vz = Math.sin(a) * r * spd * rand(0.4, 1);
          q.l = q.l0 = life * rand(0.7, 1.2);
          q.s = size * rand(0.6, 1.3);
          q.g = grav;
          q.rx = rand(0, 6);
          fx.setColorAt(qi, c);
        }
        fx.instanceColor.needsUpdate = true;
      }
      function fxUpdate(dt) {
        let any = false,
          hi = -1;
        for (let i = 0; i < FXN; i++) {
          const q = FX[i];
          if (q.l <= 0) {
            if (q.on) {
              q.on = false;
              dummy.scale.setScalar(0);
              dummy.updateMatrix();
              fx.setMatrixAt(i, dummy.matrix);
              any = true;
            }
            continue;
          }
          q.on = true;
          any = true;
          hi = i;
          q.l -= dt;
          q.vy -= q.g * dt;
          q.x += q.vx * dt;
          q.y += q.vy * dt;
          q.z += q.vz * dt;
          if (q.y < 0.05) {
            q.y = 0.05;
            q.vy *= -0.35;
            q.vx *= 0.7;
            q.vz *= 0.7;
          }
          q.rx += dt * 6;
          dummy.position.set(q.x, q.y, q.z);
          dummy.rotation.set(q.rx, q.rx * 0.7, 0);
          dummy.scale.setScalar(q.s * Math.sqrt(Math.max(0, q.l / q.l0)));
          dummy.updateMatrix();
          fx.setMatrixAt(i, dummy.matrix);
        }
        if (any) fx.instanceMatrix.needsUpdate = true;
        // idle pools cost nothing: instances past the last live one are not drawn
        fx.count = hi + 1;
        fx.visible = hi >= 0;
        for (const r of RINGS) {
          if (r.t >= r.d) {
            if (r.m.visible) r.m.visible = false;
            continue;
          }
          r.t += dt;
          const k = clamp(r.t / r.d, 0, 1),
            e = 1 - Math.pow(1 - k, 3);
          r.m.scale.setScalar(lerp(r.s0, r.s1, e));
          r.m.material.opacity = (1 - k) * r.a;
        }
      }
      const RINGS = [];
      let ringI = 0;
      function ring(x, z, col, s0, s1, d, a = 0.85, y = 0.08) {
        const r = RINGS[ringI++ % RINGS.length];
        r.m.visible = true;
        r.m.position.set(x, y, z);
        r.m.material.color.set(col);
        r.t = 0;
        r.d = d;
        r.s0 = s0;
        r.s1 = s1;
        r.a = a;
        r.m.scale.setScalar(s0);
      }

      // ---- coins (instanced, spinning gems on the ground)
      const COINN = 70,
        COINS = [];
      let coinMesh;
      function buildCoins() {
        const g = new THREE.CylinderGeometry(0.26, 0.26, 0.07, 16);
        g.rotateX(Math.PI / 2);
        coinMesh = new THREE.InstancedMesh(g, M('#ffc21a', { metalness: 0.65, roughness: 0.28, emissive: '#ff9a00', emissiveIntensity: 0.12 }), COINN);
        coinMesh.frustumCulled = false;
        coinMesh.castShadow = true;
        coinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        for (let i = 0; i < COINN; i++) {
          coinMesh.setMatrixAt(i, dummy.matrix);
          COINS.push({ on: false });
        }
        scene.add(coinMesh);
      }
      function spawnCoin(x, z, val) {
        let c = COINS.find((q) => !q.on);
        if (!c) {
          // cap reached: add the value to the nearest coin instead of dropping it
          let best = null,
            bd = 1e9;
          for (const q of COINS)
            if (q.st === 'g') {
              const d = (q.x - x) ** 2 + (q.z - z) ** 2;
              if (d < bd) (bd = d), (best = q);
            }
          if (best) best.v += val;
          return null;
        }
        Object.assign(c, { on: true, st: 'g', x, z, y: 0.6, vy: 3.2, vx: rand(-1, 1), vz: rand(-1, 1), v: val, t: 0, ph: Math.random() * 6, nm: 0 });
        COINS.spawned = (COINS.spawned || 0) + 1;
        return c;
      }

      // ---- egg rain: golden mini eggs (instanced) that burst into coins on touch
      const RAINN = 24,
        RAIN = [];
      let rainMesh;
      function buildRain() {
        rainMesh = new THREE.InstancedMesh(EGG_GEO, eggMat(6), RAINN);
        rainMesh.frustumCulled = false;
        rainMesh.castShadow = true;
        rainMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        for (let i = 0; i < RAINN; i++) {
          rainMesh.setMatrixAt(i, dummy.matrix);
          RAIN.push({ on: false });
        }
        scene.add(rainMesh);
      }

      // ================= baby dinos (procedural kit: 7 body plans x palettes) =================
      const MUTPAL = [null, ['#ffcc33', '#fff2b0', '#d18a00'], ['#bff4ff', '#ffffff', '#7fdcff'], ['#ff5a8a', '#ffe14a', '#5ad8ff'], ['#2a1f6b', '#8a6cff', '#ffe14a']];
      function buildBaby(i, raw, mut) {
        return rounded(() => {
          let [, r, k, c1, c2, c3] = SP[i];
          if (mut) [c1, c2, c3] = MUTPAL[mut];
          const g = new THREE.Group(),
            b = new THREE.Group();
          g.add(b);
          const eye = (x, y, z, s = 1) => {
            bx(b, 0.2 * s, 0.24 * s, 0.08, x, y, z, '#ffffff');
            bx(b, 0.1 * s, 0.13 * s, 0.05, x + (x > 0 ? 0.02 : -0.02), y - 0.02, z + 0.05, '#161616');
          };
          let top = 1.2;
          if (k === 'rex' || k === 'raptor') {
            const sl = k === 'raptor' ? 0.8 : 1;
            bx(b, 0.62 * sl, 0.6, 0.7, 0, 0.62, 0, c1, 1);
            bx(b, 0.45 * sl, 0.42, 0.3, 0, 0.56, 0.24, c2);
            bx(b, 0.62 * sl, 0.5, 0.66, 0, 1.12, 0.22, c1, 1);
            bx(b, 0.5 * sl, 0.24, 0.3, 0, 0.98, 0.58, c1);
            bx(b, 0.44 * sl, 0.06, 0.24, 0, 0.9, 0.6, '#ffffff');
            bx(b, 0.2, 0.2, 0.55, 0, 0.62, -0.5, c1, 1);
            bx(b, 0.12, 0.14, 0.4, 0, 0.62, -0.88, c3);
            for (const sx of [-1, 1]) {
              bx(b, 0.18, 0.34, 0.24, sx * 0.2, 0.18, 0.06, c1);
              bx(b, 0.2, 0.08, 0.3, sx * 0.2, 0.04, 0.12, c2);
              bx(b, 0.08, 0.16, 0.08, sx * 0.3, 0.72, 0.36, c1);
            }
            for (let j = 0; j < 3; j++) bx(b, 0.08, 0.16, 0.14, 0, 1.4 - j * 0.18, -0.08 - j * 0.2, c3);
            eye(-0.17 * sl, 1.2, 0.54);
            eye(0.17 * sl, 1.2, 0.54);
            if (k === 'raptor') {
              bx(b, 0.08, 0.28, 0.3, 0, 1.46, 0.1, c3);
              bx(b, 0.22, 0.08, 0.5, 0, 0.66, -1.1, c3);
            }
            top = 1.5;
          } else if (k === 'ptero') {
            bx(b, 0.52, 0.56, 0.52, 0, 0.62, 0, c1, 1);
            bx(b, 0.36, 0.4, 0.2, 0, 0.58, 0.22, c2);
            bx(b, 0.46, 0.42, 0.46, 0, 1.08, 0.08, c1, 1);
            bx(b, 0.14, 0.14, 0.46, 0, 1.0, 0.5, c3);
            bx(b, 0.1, 0.3, 0.42, 0, 1.38, -0.18, c3);
            for (const sx of [-1, 1]) {
              const w = bx(b, 0.62, 0.06, 0.42, sx * 0.55, 0.76, -0.02, c1);
              w.rotation.z = sx * 0.35;
              bx(b, 0.12, 0.26, 0.12, sx * 0.15, 0.16, 0, c3);
            }
            eye(-0.13, 1.14, 0.3);
            eye(0.13, 1.14, 0.3);
            top = 1.5;
          } else {
            // quadrupeds: tri / stego / bronto / ankylo
            const long = k === 'bronto',
              flat = k === 'ankylo';
            bx(b, 0.72, flat ? 0.42 : 0.52, 0.95, 0, flat ? 0.48 : 0.55, 0, c1, 1);
            bx(b, 0.56, 0.2, 0.7, 0, flat ? 0.3 : 0.32, 0.04, c2);
            for (const sx of [-1, 1])
              for (const sz of [-1, 1]) bx(b, 0.2, 0.34, 0.2, sx * 0.24, 0.17, sz * 0.3, c1);
            if (long) {
              const n = bx(b, 0.26, 0.8, 0.26, 0, 1.05, 0.5, c1, 1);
              n.rotation.x = 0.45;
              bx(b, 0.42, 0.34, 0.5, 0, 1.46, 0.78, c1, 1);
              eye(-0.13, 1.54, 1.01, 0.85);
              eye(0.13, 1.54, 1.01, 0.85);
              top = 1.72;
            } else {
              bx(b, 0.56, 0.48, 0.52, 0, flat ? 0.56 : 0.72, 0.62, c1, 1);
              bx(b, 0.44, 0.2, 0.2, 0, flat ? 0.46 : 0.6, 0.9, c2);
              eye(-0.15, flat ? 0.68 : 0.84, 0.88);
              eye(0.15, flat ? 0.68 : 0.84, 0.88);
              top = 1.1;
            }
            bx(b, 0.26, 0.24, 0.6, 0, flat ? 0.5 : 0.56, -0.66, c1);
            if (k === 'tri') {
              bx(b, 0.9, 0.62, 0.1, 0, 1.0, 0.38, c3);
              cn(b, 0.07, 0.34, -0.16, 1.02, 0.84, '#fff4dc');
              cn(b, 0.07, 0.34, 0.16, 1.02, 0.84, '#fff4dc');
              cn(b, 0.06, 0.22, 0, 0.72, 0.98, '#fff4dc');
              top = 1.35;
            } else if (k === 'stego') {
              for (let j = 0; j < 4; j++) {
                const p = bx(b, 0.08, 0.3 + (j % 2) * 0.08, 0.26, 0, 0.98 + (j % 2) * 0.04, 0.3 - j * 0.24, c3);
                p.rotation.x = 0.1;
              }
              for (const sx of [-1, 1]) cn(b, 0.05, 0.22, sx * 0.1, 0.72, -0.96, c3).rotation.z = sx * 1.1;
              top = 1.3;
            } else if (k === 'ankylo') {
              for (let j = 0; j < 6; j++) bx(b, 0.14, 0.1, 0.14, (j % 2 ? 0.2 : -0.2), 0.74, 0.3 - j * 0.12, c3);
              sp(b, 0.24, 0.2, 0.24, 0, 0.5, -1.02, c3);
            }
          }
          // biome look: every zone hatches its own family
          const back = k === 'rex' ? 0.93 : k === 'raptor' ? 0.9 : k === 'ptero' ? 0.92 : k === 'ankylo' ? 0.72 : 0.83,
            neckZ = k === 'rex' || k === 'raptor' ? 0.3 : k === 'ptero' ? 0.2 : k === 'bronto' ? 0.62 : 0.5,
            neckY = k === 'rex' || k === 'raptor' ? 0.92 : k === 'ptero' ? 0.86 : k === 'bronto' ? 0.95 : k === 'ankylo' ? 0.62 : 0.74;
          if (r === 0) {
            // Plains: a daisy behind the ear
            for (let j = 0; j < 4; j++) bx(b, 0.09, 0.04, 0.09, 0.2 + Math.cos(j * 1.57) * 0.07, top - 0.02, 0.05 + Math.sin(j * 1.57) * 0.07, '#ffffff');
            bx(b, 0.07, 0.06, 0.07, 0.2, top, 0.05, '#ffd23f');
          } else if (r === 1) {
            // Jungle: leafy crest + vine collar
            for (let j = 0; j < 3; j++) {
              const l = bx(b, 0.08, 0.26, 0.2, (j - 1) * 0.11, top + 0.04, 0.05 - Math.abs(j - 1) * 0.06, j === 1 ? '#3fae3a' : '#6fd64a');
              l.rotation.z = (j - 1) * 0.5;
            }
            bx(b, 0.5, 0.07, 0.36, 0, neckY, neckZ, '#2f7a2a');
          } else if (r === 2) {
            // Volcano: glowing lava cracks down the back
            for (let j = 0; j < 3; j++) bx(b, 0.12 - j * 0.02, 0.05, 0.16, 0, back + 0.01, 0.12 - j * 0.22, j % 2 ? '#ffcf33' : '#ff6a1f');
          } else if (r === 3) {
            // Frozen: fluffy snow collar + ice spikes
            bx(b, 0.66, 0.2, 0.48, 0, neckY, neckZ, '#ffffff', 1);
            for (let j = 0; j < 2; j++) cn(b, 0.07, 0.24, 0, back + 0.1, -0.05 - j * 0.24, '#bfe8ff');
          } else if (r === 4) {
            // Crystal Cave: gem shards on the back
            for (let j = 0; j < 3; j++) {
              const g_ = cn(b, 0.08, 0.3 - j * 0.05, (j - 1) * 0.12, back + 0.12, 0.05 - j * 0.2, j === 1 ? '#ff7bd5' : '#7ff3ff');
              g_.rotation.z = (j - 1) * -0.35;
            }
          } else if (k !== 'ptero') {
            // Sky Nest: little feather wings
            for (const sx of [-1, 1]) {
              const w = bx(b, 0.42, 0.05, 0.26, sx * 0.42, back - 0.05, 0, '#ffffff');
              w.rotation.z = sx * 0.55;
            }
          }
          if (r >= 3) {
            const cr = '#ffd000';
            bx(b, 0.42, 0.12, 0.42, 0, top + 0.06, 0.1, cr);
            for (const [x, z] of [[-0.15, -0.05], [0.15, -0.05], [-0.15, 0.25], [0.15, 0.25]]) bx(b, 0.08, 0.16, 0.08, x, top + 0.2, z, cr);
          }
          if (r >= 4) bx(b, 0.6, 0.04, 0.6, 0, top + 0.5, 0.1, '#fff6b0');
          if (r === 5) {
            const o = new THREE.Group();
            o.position.y = 0.8;
            for (let j = 0; j < 4; j++) {
              const a = (j * Math.PI) / 2;
              bx(o, 0.16, 0.16, 0.16, Math.cos(a) * 0.8, Math.sin(j) * 0.2, Math.sin(a) * 0.8, [c1, c2, c3, '#ffffff'][j]);
            }
            o.userData.keep = true;
            b.add(o);
            g.userData.orb = o;
            if (!raw) flatten(o, false);
          }
          if (!raw) g.userData.mesh = flatten(b, true);
          g.userData.b = b;
          g.userData.i = i;
          return g;
        });
      }
      // mutation looks: tinted/shiny materials shared per mutation
      const MUTMAT = [];
      function mutMat(m) {
        if (!MUTMAT[m]) {
          const o = [
            null,
            { color: '#ffd24a', metalness: 0.55, roughness: 0.28 },
            { color: '#c9f6ff', metalness: 0.25, roughness: 0.08 },
            { color: '#ffffff', metalness: 0.1, roughness: 0.35 },
            { color: '#8a6cff', metalness: 0.3, roughness: 0.3, emissive: '#3a2a8a', emissiveIntensity: 0.12 },
          ][m];
          MUTMAT[m] = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true }, o));
        }
        return MUTMAT[m];
      }
      const THUMB = [];
      // collection icons: 2D isometric render of the baby's primitives (no GPU readback)
      function bakeThumbs() {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 128;
        const cx = cv.getContext('2d');
        const v = new THREE.Vector3(),
          nmx = new THREE.Matrix3();
        const cyw = Math.cos(-0.6),
          syw = Math.sin(-0.6),
          cp = Math.cos(0.42),
          spp = Math.sin(0.42); // looking a little down: the biome traits on the back show
        const prj = (x, y, z) => {
          const X = x * cyw + z * syw,
            Z = -x * syw + z * cyw;
          return [X, y * cp - Z * spp, y * spp + Z * cp];
        };
        const FACES = [
          [[1, 0, 0], [1, 3, 7, 5]],
          [[-1, 0, 0], [0, 4, 6, 2]],
          [[0, 1, 0], [2, 6, 7, 3]],
          [[0, -1, 0], [0, 1, 5, 4]],
          [[0, 0, 1], [4, 5, 7, 6]],
          [[0, 0, -1], [0, 2, 3, 1]],
        ];
        const L = [0.35, 0.8, 0.45],
          base = new THREE.Color();
        for (let i = 0; i < 30; i++) {
          const g = buildBaby(i, true);
          g.rotation.y = 0.5;
          g.updateMatrixWorld(true);
          const boxes = [];
          g.traverse((m) => {
            if (!m.isMesh) return;
            const pts = [];
            for (let k = 0; k < 8; k++) {
              v.set(k & 1 ? 0.5 : -0.5, k & 2 ? 0.5 : -0.5, k & 4 ? 0.5 : -0.5).applyMatrix4(m.matrixWorld);
              pts.push(prj(v.x, v.y, v.z));
            }
            nmx.getNormalMatrix(m.matrixWorld);
            let depth = 0;
            pts.forEach((p) => (depth += p[2]));
            const fs = [];
            for (const [n, idx] of FACES) {
              v.set(n[0], n[1], n[2]).applyMatrix3(nmx).normalize();
              const rr = prj(v.x, v.y, v.z);
              if (rr[2] <= 0.02) continue;
              fs.push([idx, 0.55 + 0.45 * Math.max(0, v.x * L[0] + v.y * L[1] + v.z * L[2])]);
            }
            boxes.push({ pts, depth, fs, col: '#' + m.material.color.getHexString(THREE.SRGBColorSpace) });
          });
          let x0 = 1e9,
            x1 = -1e9,
            y0 = 1e9,
            y1 = -1e9;
          boxes.forEach((b) =>
            b.pts.forEach((p) => {
              x0 = Math.min(x0, p[0]);
              x1 = Math.max(x1, p[0]);
              y0 = Math.min(y0, p[1]);
              y1 = Math.max(y1, p[1]);
            })
          );
          const sc = 110 / Math.max(x1 - x0, y1 - y0),
            ox = 64 - ((x0 + x1) / 2) * sc,
            oy = 64 + ((y0 + y1) / 2) * sc;
          cx.clearRect(0, 0, 128, 128);
          boxes.sort((a, b) => a.depth - b.depth);
          for (const b of boxes)
            for (const [idx, sh] of b.fs) {
              base.set(b.col).multiplyScalar(sh);
              cx.fillStyle = '#' + base.getHexString();
              cx.beginPath();
              idx.forEach((k, j) => {
                const p = b.pts[k],
                  X = ox + p[0] * sc,
                  Y = oy - p[1] * sc;
                j ? cx.lineTo(X, Y) : cx.moveTo(X, Y);
              });
              cx.closePath();
              cx.fill();
            }
          THUMB[i] = cv.toDataURL('image/png');
        }
      }

      // ================= hero: Hero Motion Kit rig + block body (one SkinnedMesh, pivot at the belly) =================
      let HERO = null,
        BELLY = 1.2,
        player,
        basket,
        spineBone;
      // base64 -> gunzip stream (embedded assets: hero rig, clips, physics wasm)
      // plain index loop: Uint8Array.from(str, fn) calls a closure per byte (~0.65 s for 2.2 MB on a mid phone)
      const gzB64 = (b) => {
        const s = atob(b),
          u = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip')));
      };
      // worker pool for pure CPU jobs (quality-mandate 0ad): inflating the embedded assets needs neither DOM nor GL, so it runs in
      // workers (min(cores - 1, 3), never 0) and the decoded bytes come back as transferable buffers. No Worker = main thread.
      const WK = { pool: null, jobs: 0, fallback: 0, rt: [] };
      window.__threads = WK; // counters for tools/qa/threads.cjs (read-only use)
      const WK_SRC = "self.onmessage=async(e)=>{const d=e.data;try{const s=atob(d.b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const b=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();self.postMessage({id:d.id,buf:b},[b]);}catch(err){self.postMessage({id:d.id,err:String((err&&err.message)||err)});}};";
      function wkPool() {
        if (WK.pool) return WK.pool;
        WK.pool = [];
        try {
          const url = URL.createObjectURL(new Blob([WK_SRC], { type: 'text/javascript' }));
          const n = Math.min(Math.max((navigator.hardwareConcurrency || 2) - 1, 1), 3);
          for (let i = 0; i < n; i++) {
            const w = new Worker(url),
              ent = { w, pend: new Map() };
            w.onmessage = (e) => {
              const f = ent.pend.get(e.data.id);
              ent.pend.delete(e.data.id);
              if (f) f(e.data);
            };
            WK.pool.push(ent);
          }
        } catch (err) {
          WK.pool = [];
          report('worker', err);
        }
        return WK.pool;
      }
      let wkNext = 0,
        wkId = 0;
      function gunzipB64(b) {
        const pool = wkPool();
        if (!pool.length) {
          WK.fallback++;
          return gzB64(b).arrayBuffer();
        }
        const ent = pool[wkNext++ % pool.length],
          id = ++wkId,
          t0 = performance.now();
        WK.jobs++;
        return new Promise((res, rej) => {
          ent.pend.set(id, (m) => {
            WK.rt.push(performance.now() - t0);
            if (m.err) rej(new Error(m.err));
            else res(m.buf);
          });
          ent.w.postMessage({ id, b64: b });
        }).catch((err) => {
          WK.fallback++;
          report('worker', err);
          return gzB64(b).arrayBuffer();
        });
      }
      async function loadHero() {
        const glb = await gunzipB64(JSON.parse($('heroB64').textContent));
        const clips = JSON.parse(new TextDecoder().decode(await gunzipB64(JSON.parse($('clipsB64').textContent)))).map((j) => THREE.AnimationClip.parse(j));
        await ADD.MeshoptDecoder.ready;
        const gltf = await new Promise((res, rej) => new ADD.GLTFLoader().setMeshoptDecoder(ADD.MeshoptDecoder).parse(glb, '', res, rej));
        return { gltf, clips: [...gltf.animations, ...clips] };
      }
      function buildBlockHero(gltf) {
        let src = null;
        gltf.scene.traverse((o) => {
          if (o.isSkinnedMesh && (!src || o.name === 'Beta_Surface')) src = o;
        });
        const skel = src.skeleton,
          bones = skel.bones,
          BI = (n) => {
            const i = bones.findIndex((b) => b.name === 'mixamorig' + n);
            if (i < 0) throw Error('bone ' + n);
            return i;
          };
        const parts = [],
          P3 = (n) => new THREE.Vector3().setFromMatrixPosition(skel.boneInverses[BI(n)].clone().invert());
        const part = (b, c, sz, col) => parts.push({ b: BI(b), c, sz, col: new THREE.Color(col) });
        const V = (x, y, z) => new THREE.Vector3(x, y, z);
        // explorer outfit: safari shirt, shorts, boots, cap
        const skin = '#f2c29b',
          shirt = '#ffb02e',
          shirt2 = '#e8901a',
          pants = '#5a7f3a',
          boot = '#7a4a22',
          sole = '#3a2412',
          hair = '#3b2412',
          capC = '#2f8fe8';
        const hd = P3('Head'),
          spn = P3('Spine'),
          s1 = P3('Spine1'),
          s2 = P3('Spine2'),
          hp = P3('Hips');
        part('Head', V(0, hd.y + 0.1, hd.z + 0.02), V(0.42, 0.4, 0.4), skin);
        part('Head', V(0, hd.y + 0.28, hd.z - 0.02), V(0.46, 0.1, 0.44), hair);
        part('Head', V(0, hd.y + 0.2, hd.z - 0.12), V(0.45, 0.2, 0.22), hair);
        part('Head', V(0, hd.y + 0.35, hd.z + 0.0), V(0.47, 0.1, 0.46), capC); // cap
        part('Head', V(0, hd.y + 0.31, hd.z + 0.28), V(0.4, 0.04, 0.2), capC); // visor
        for (const x of [-0.09, 0.09]) {
          part('Head', V(x, hd.y + 0.12, hd.z + 0.23), V(0.07, 0.1, 0.03), '#1b1b1b');
          part('Head', V(x, hd.y + 0.2, hd.z + 0.23), V(0.1, 0.025, 0.03), hair);
        }
        part('Head', V(0, hd.y + 0.02, hd.z + 0.23), V(0.14, 0.03, 0.03), '#a8323a');
        part('Neck', V(0, P3('Neck').y + 0.04, P3('Neck').z + 0.01), V(0.16, 0.14, 0.16), skin);
        part('Hips', V(0, hp.y + 0.02, hp.z - 0.01), V(0.46, 0.24, 0.28), pants);
        part('Spine', V(0, spn.y - 0.01, spn.z - 0.02), V(0.506, 0.24, 0.32), shirt);
        part('Spine', V(0, spn.y - 0.12, spn.z - 0.02), V(0.515, 0.05, 0.33), '#6b4520'); // belt
        part('Spine1', V(0, s1.y + 0.05, s1.z - 0.03), V(0.497, 0.2, 0.3), shirt);
        part('Spine2', V(0, s2.y + 0.1, s2.z - 0.04), V(0.552, 0.26, 0.32), shirt);
        for (const x of [-0.12, 0.12]) part('Spine2', V(x, s2.y + 0.06, s2.z + 0.13), V(0.12, 0.1, 0.04), shirt2); // pockets
        part('Spine2', V(0, s2.y + 0.2, s2.z + 0.13), V(0.2, 0.08, 0.04), shirt2); // collar
        for (const sd of ['Left', 'Right']) {
          const k = sd === 'Left' ? 1 : -1,
            a = P3(sd + 'Arm'),
            f = P3(sd + 'ForeArm'),
            h = P3(sd + 'Hand');
          const hw = 0.09;
          part(sd + 'Shoulder', V(k * 0.3, a.y - 0.01, a.z + 0.02), V(0.14, 0.2, 0.2), shirt);
          part(sd + 'Arm', V((a.x - k * hw + f.x) / 2, a.y, a.z + 0.02), V(Math.abs(f.x - a.x) + hw, 0.18, 0.18), shirt);
          part(sd + 'ForeArm', V((f.x + h.x) / 2 - k * 0.02, f.y, f.z + 0.02), V(Math.abs(h.x - f.x) - 0.02, 0.15, 0.15), skin);
          part(sd + 'Hand', V(h.x + k * 0.08, h.y, h.z + 0.02), V(0.14, 0.16, 0.12), skin);
          const u = P3(sd + 'UpLeg'),
            l = P3(sd + 'Leg'),
            ft = P3(sd + 'Foot'),
            tb = P3(sd + 'ToeBase');
          part(sd + 'UpLeg', V(u.x, (u.y + l.y) / 2 + 0.02, u.z), V(0.24, Math.abs(u.y - l.y) + 0.06, 0.26), pants);
          part(sd + 'Leg', V(l.x, (l.y + ft.y) / 2 + 0.02, l.z), V(0.2, Math.abs(l.y - ft.y) + 0.02, 0.22), skin);
          part(sd + 'Leg', V(l.x, ft.y + 0.1, l.z), V(0.24, 0.16, 0.25), '#f4f4f4'); // socks
          part(sd + 'Foot', V(ft.x, ft.y - 0.05, (ft.z + tb.z) / 2 + 0.03), V(0.25, 0.17, 0.37), boot);
          part(sd + 'Foot', V(ft.x, ft.y - 0.125, (ft.z + tb.z) / 2 + 0.03), V(0.26, 0.04, 0.38), sole);
        }
        const base = RBOX.index ? RBOX.toNonIndexed() : RBOX.clone();
        for (const k of Object.keys(base.attributes)) if (k !== 'position' && k !== 'normal') base.deleteAttribute(k);
        const geos = parts.map((p) => {
          const g = base.clone();
          g.scale(p.sz.x, p.sz.y, p.sz.z);
          g.translate(p.c.x, p.c.y, p.c.z);
          const n = g.attributes.position.count,
            col = new Float32Array(n * 3),
            si = new Uint16Array(n * 4),
            sw = new Float32Array(n * 4);
          for (let i = 0; i < n; i++) {
            p.col.toArray(col, i * 3);
            si[i * 4] = p.b;
            sw[i * 4] = 1;
          }
          g.setAttribute('color', new THREE.BufferAttribute(col, 3));
          g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
          g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
          return g;
        });
        const geo = ADD.mergeGeometries(geos, false);
        geos.forEach((g) => g.dispose());
        base.dispose();
        const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 }));
        mesh.castShadow = true;
        mesh.frustumCulled = false;
        const ARM_OUT = 0.23;
        for (const sd of ['Left', 'Right']) {
          const clav = P3(sd + 'Arm').distanceTo(P3(sd + 'Shoulder'));
          bones[BI(sd + 'Arm')].position.multiplyScalar((clav + ARM_OUT) / clav);
        }
        src.parent.add(mesh);
        mesh.bind(skel, src.bindMatrix);
        const drop = [];
        gltf.scene.traverse((o) => {
          if (o.isSkinnedMesh && o !== mesh) drop.push(o);
        });
        drop.forEach((o) => {
          o.parent.remove(o);
          o.geometry.dispose();
        });
        return { mesh, skel, bone: (n) => bones[BI(n)] };
      }
      function buildPlayer(pack) {
        const root = new THREE.Group(),
          model = pack.gltf.scene;
        root.add(model);
        const blkHero = buildBlockHero(pack.gltf);
        const mixer = new THREE.AnimationMixer(model);
        const act = {};
        for (const c of pack.clips) {
          if (act[c.name]) continue;
          c.tracks = c.tracks.filter((t) => !/\.position$/.test(t.name) || /Hips\.position$/.test(t.name));
          act[c.name] = mixer.clipAction(c);
        }
        for (const k of ['idle', 'MRun', 'MRJump', 'Wave', 'ThumbsUp', 'Yes', 'Death']) if (!act[k]) throw Error('clip ' + k);
        for (const k of ['Death', 'Wave', 'ThumbsUp', 'Yes']) {
          act[k].setLoop(THREE.LoopOnce, 1);
          act[k].clampWhenFinished = k === 'Death';
        }
        const SC = 1.0;
        model.scale.setScalar(SC);
        act.idle.play();
        mixer.update(0);
        root.updateMatrixWorld(true);
        const w = new THREE.Vector3(),
          b = (n) => blkHero.bone(n).getWorldPosition(w).y;
        const foot = Math.min(b('LeftToeBase'), b('RightToeBase'), b('LeftFoot') - 0.1 * SC),
          belly = (b('Spine') + b('Hips')) / 2;
        model.position.y = -belly;
        BELLY = belly - foot + 0.125 * SC;
        spineBone = blkHero.bone('Spine2');
        // x-ray silhouette: drawn only on pixels where something (a big dino, a gate) hides the hero; faded in by camUpdate.
        // opaque list, renderOrder 1: after the world and the dinos but BEFORE the hero (2), so his own arms/basket never light it up
        const xr = new THREE.SkinnedMesh(blkHero.mesh.geometry, new THREE.MeshBasicMaterial({ color: '#56d2ff', opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.GreaterDepth }));
        xr.frustumCulled = false;
        xr.renderOrder = 1;
        blkHero.mesh.parent.add(xr);
        xr.bind(blkHero.skel, blkHero.mesh.bindMatrix);
        HERO = { root, model, mixer, act, cur: 'idle', gestT: 3, lastG: '', xr, head: blkHero.bone('Head') };
        // egg basket on the back (follows the Spine2 bone each frame)
        basket = new THREE.Group();
        const bk = new THREE.Group();
        rounded(() => {
          bx(bk, 0.62, 0.42, 0.38, 0, 0, 0, '#b07a3f', 1);
          bx(bk, 0.66, 0.08, 0.42, 0, 0.2, 0, '#8a5a2b', 1);
          bx(bk, 0.66, 0.08, 0.42, 0, -0.05, 0, '#c9954f', 0);
          for (const x of [-0.18, 0.18]) bx(bk, 0.06, 0.62, 0.05, x, 0.08, 0.2, '#6b4520', 0);
        });
        flatten(bk, true);
        basket.add(bk);
        basket.userData.slots = new THREE.Group();
        basket.add(basket.userData.slots);
        return root;
      }
      function heroPlay(name, fade = 0.2) {
        if (!HERO || HERO.cur === name) return;
        const a = HERO.act[name],
          p = HERO.act[HERO.cur];
        a.reset();
        a.setEffectiveWeight(1);
        a.play();
        if (p) a.crossFadeFrom(p, fade, true);
        HERO.cur = name;
      }
      const _bw = { v: null, q: null };
      function heroAnim(dt) {
        if (!HERO) return;
        const H = HERO,
          sp_ = Math.hypot(G.vx, G.vz);
        if (G.mode === 'caught') heroPlay('Death', 0.12);
        else if (['Wave', 'ThumbsUp', 'Yes'].includes(H.cur)) {
          const a = H.act[H.cur];
          if (sp_ > 0.8 || a.time >= a.getClip().duration - 0.3) heroPlay(sp_ > 0.6 ? 'MRun' : 'idle', 0.25);
        } else if (sp_ > 0.4 && G.tip && G.dash <= 0 && H.act.walk) {
          heroPlay('walk', 0.18); // sneaking = quiet walk
          H.act.walk.timeScale = clamp(sp_ / 1.7, 0.6, 1.7);
        } else if (sp_ > 0.6) {
          heroPlay('MRun', 0.15);
          H.act.MRun.timeScale = clamp((sp_ / 5.97) * (G.dash > 0 ? 1.25 : 1.05), 0.5, 1.8);
        } else heroPlay('idle', 0.25);
        if (state === 'title' && H.cur === 'idle') {
          H.gestT -= dt;
          if (H.gestT <= 0) {
            const o = ['Wave', 'ThumbsUp', 'Yes'].filter((x) => x !== H.lastG),
              g = o[(Math.random() * o.length) | 0];
            H.lastG = g;
            heroPlay(g, 0.3);
            H.gestT = rand(5, 8);
          }
        }
        H.mixer.update(dt);
        // basket follows the upper spine, sits on the back
        if (!_bw.v) {
          _bw.v = new THREE.Vector3();
          _bw.o = new THREE.Vector3();
        }
        player.updateMatrixWorld(true);
        spineBone.getWorldPosition(_bw.v);
        _bw.o.set(0, 0.02, -0.3).applyAxisAngle(Y_AXIS, player.rotation.y);
        basket.position.copy(_bw.v).add(_bw.o);
        basket.rotation.y = player.rotation.y;
      }
      function celebrate() {
        if (!HERO || G.mode !== 'free' || Math.hypot(G.vx, G.vz) > 0.5) return;
        const o = ['ThumbsUp', 'Yes'],
          g = o[(Math.random() * 2) | 0];
        heroPlay(g, 0.2);
      }

      // ================= guardians: rigid-skinned creatures (1 draw call each) + procedural animation =================
      // T: per-species tuning. v = chase speed, vF = forgiving speed (first chases), turn = rad/s, bR = attack trigger range,
      // tel = telegraph s, lun = lunge m, reach/cone = bite hit volume, body = collision radius, leash = give-up distance from the nest
      const GT = {
        rex: { s: 0.85, v: 7.0, vF: 6.3, turn: 4.2, bR: 4.5, tel: 0.45, lun: 2.8, reach: 5.0, cone: 0.62, body: 1.7, sBody: 2.3, leash: 99, head: 5.0, pR: 6.5, hip: 3.0, drop: 2.05, cad: 9.5, vision: 8 },
        raptor: { s: 1, v: 8.3, vF: 7.2, turn: 2.4, bR: 2.9, tel: 0.33, lun: 2.2, reach: 3.3, cone: 0.55, body: 0.75, sBody: 1.0, leash: 21, head: 3.0, pR: 5.2, hip: 1.45, drop: 0.95, cad: 14, vision: 7 },
        ankylo: { s: 1, v: 4.9, vF: 4.5, turn: 3.0, bR: 4.1, tel: 0.6, lun: 0, reach: 4.9, cone: 3.2, body: 1.7, sBody: 1.9, leash: 99, head: 3.2, pR: 6, hip: 1.35, drop: 0.7, cad: 7, vision: 7.5 },
        spino: { s: 0.8, v: 7.2, vF: 6.5, turn: 3.6, bR: 4.6, tel: 0.42, lun: 3.0, reach: 5.2, cone: 0.5, body: 1.5, sBody: 2.0, leash: 30, head: 4.4, pR: 6, hip: 2.6, drop: 1.7, cad: 10, vision: 8 },
        king: { s: 1.15, v: 6.4, vF: 6.0, turn: 3.0, bR: 5.8, tel: 0.5, lun: 3.2, reach: 6.4, cone: 0.62, body: 2.3, sBody: 3.0, leash: 36, head: 5.0, pR: 7, hip: 3.0, drop: 2.05, cad: 8.5, vision: 9 },
        trike: { s: 0.95, v: 6.0, vF: 5.6, turn: 3.0, bR: 9, tel: 0.7, lun: 0, reach: 2.4, cone: 0.4, body: 1.6, sBody: 1.8, leash: 99, head: 3.4, pR: 6.5, hip: 1.5, drop: 0.75, cad: 8, vision: 8 },
        bronto: { s: 1, v: 5.0, vF: 4.6, turn: 2.6, bR: 9.5, tel: 0.6, lun: 0, reach: 4, cone: 0.6, body: 2.0, sBody: 2.2, leash: 26, head: 7.5, pR: 6.5, hip: 3.2, drop: 1.4, cad: 5.5, vision: 8.5 },
        ptero: { s: 1, v: 7.6, vF: 7.0, turn: 3.4, bR: 7, tel: 0.85, lun: 0, reach: 1.9, cone: 0, body: 1.1, sBody: 1.5, leash: 30, head: 2.3, pR: 6.5, hip: 1.1, drop: 0.45, cad: 7, vision: 6.5, alt: 5.2 },
      };
      const GD = [];
      const Y_AXIS = { x: 0, y: 1, z: 0 };
      function rexRig(P = {}) {
        const root = new THREE.Group();
        root.name = 'root';
        const C1 = P.c1 || '#5fb84a',
          C2 = P.c2 || '#f3e0ae',
          C3 = P.c3 || '#ff9a3c',
          DK = P.dk || '#3a7a2e',
          TT = '#fffaf0';
        rounded(() => {
          const body = pivot(root, 'body', 0, 3.0, 0);
          bx(body, 2.4, 2.3, 3.4, 0, 0.5, 0.1, C1, 1);
          bx(body, 1.9, 1.9, 2.2, 0, 0.15, 1.05, C2, 1);
          bx(body, 2.1, 1.6, 1.6, 0, 1.1, 1.5, C1, 1);
          for (let j = 0; j < 5; j++) bx(body, 0.2, 0.55 - j * 0.05, 0.55, 0, 1.85 - j * 0.12, 1.3 - j * 0.7, C3, 1);
          const neck = pivot(body, 'neck', 0, 1.35, 1.9);
          bx(neck, 1.5, 1.5, 1.5, 0, 0.35, 0.35, C1, 1);
          bx(neck, 1.1, 1.0, 0.6, 0, -0.05, 0.9, C2);
          bx(neck, 0.18, 0.45, 0.5, 0, 1.15, 0.2, C3);
          const head = pivot(neck, 'head', 0, 0.95, 0.9);
          bx(head, 2.1, 1.6, 2.4, 0, 0.35, 0.9, C1, 1);
          bx(head, 1.85, 0.95, 1.3, 0, 0.05, 2.4, C1, 1);
          for (const sx of [-1, 1]) {
            bx(head, 0.56, 0.56, 0.4, sx * 0.62, 0.86, 1.95, '#ffffff');
            bx(head, 0.28, 0.32, 0.1, sx * 0.6, 0.82, 2.18, '#161616');
            bx(head, 0.1, 0.1, 0.06, sx * 0.6 + 0.07, 0.92, 2.24, '#ffffff');
            const br = bx(head, 0.66, 0.16, 0.5, sx * 0.62, 1.2, 1.95, DK);
            br.rotation.z = sx * -0.28;
            bx(head, 0.16, 0.12, 0.1, sx * 0.35, 0.36, 3.06, '#2a4a22');
            bx(head, 0.2, 0.4, 0.5, sx * 0.4, 1.18, 0.4, C3);
          }
          const lids = pivot(head, 'lids', 0, 1.16, 1.95);
          for (const sx of [-1, 1]) bx(lids, 0.62, 0.6, 0.46, sx * 0.62, -0.3, 0.03, C1);
          if (P.crown) {
            cy(head, 0.9, 0.4, 0, 1.3, 0.9, '#ffcf33', 1);
            for (let j = 0; j < 6; j++) {
              const a = (j / 6) * Math.PI * 2;
              cn(head, 0.18, 0.6, Math.sin(a) * 0.78, 1.75, 0.9 + Math.cos(a) * 0.78, '#ffcf33', 1);
              sp(head, 0.12, 0.12, 0.12, Math.sin(a) * 0.92, 1.3, 0.9 + Math.cos(a) * 0.92, j % 2 ? '#ff3b5c' : '#3fa9f5');
            }
          }
          for (let j = 0; j < 6; j++)
            for (const sx of [-1, 1]) cn(head, 0.1, 0.3, sx * 0.78, -0.55, 1.65 + j * 0.25, TT).rotation.x = Math.PI;
          for (const x of [-0.46, -0.16, 0.16, 0.46]) cn(head, 0.1, 0.3, x, -0.55, 3.0, TT).rotation.x = Math.PI;
          const jaw = pivot(head, 'jaw', 0, -0.45, 0.35);
          bx(jaw, 1.75, 0.5, 2.6, 0, -0.25, 1.35, C1, 1);
          bx(jaw, 1.2, 0.3, 2.0, 0, -0.35, 1.2, C2);
          bx(jaw, 1.5, 0.12, 2.3, 0, 0.02, 1.35, '#c2414f');
          for (let j = 0; j < 5; j++) for (const sx of [-1, 1]) cn(jaw, 0.09, 0.26, sx * 0.72, 0.15, 0.6 + j * 0.45, TT);
          for (const sx of [-1, 1]) {
            const a = pivot(body, sx < 0 ? 'armL' : 'armR', sx * 1.0, 0.35, 1.95);
            bx(a, 0.36, 0.85, 0.36, 0, -0.32, 0.15, C1, 1);
            for (const cx of [-0.08, 0.08]) cn(a, 0.05, 0.16, cx, -0.8, 0.28, TT).rotation.x = Math.PI;
          }
          for (const sx of [-1, 1]) {
            const L = pivot(body, sx < 0 ? 'legL' : 'legR', sx * 1.05, -0.1, -0.2);
            bx(L, 1.15, 1.9, 1.55, 0, -0.6, 0.05, C1, 1);
            const K = pivot(L, sx < 0 ? 'kneeL' : 'kneeR', 0, -1.45, 0.1);
            bx(K, 0.8, 1.25, 0.85, 0, -0.55, -0.15, C1, 1);
            bx(K, 1.05, 0.36, 1.55, 0, -1.3, 0.35, C1, 1);
            for (const tx of [-0.32, 0, 0.32]) cn(K, 0.11, 0.32, tx, -1.32, 1.25, TT).rotation.x = Math.PI / 2;
          }
          const t1 = pivot(body, 'tail1', 0, 0.55, -1.4);
          bx(t1, 1.8, 1.5, 2.2, 0, 0, -0.95, C1, 1);
          bx(t1, 0.18, 0.44, 0.5, 0, 0.9, -0.9, C3);
          const t2 = pivot(t1, 'tail2', 0, -0.05, -2.0);
          bx(t2, 1.2, 1.05, 2.0, 0, -0.05, -0.9, C1, 1);
          bx(t2, 0.16, 0.36, 0.44, 0, 0.6, -0.8, C3);
          const t3 = pivot(t2, 'tail3', 0, -0.05, -1.8);
          bx(t3, 0.7, 0.62, 1.8, 0, -0.08, -0.8, C1, 1);
          bx(t3, 0.12, 0.28, 0.36, 0, 0.34, -0.6, C3);
        });
        return rigidSkin(root);
      }
      // slim, fast, feathered raptor (same bone names as the rex -> shares the biped animation)
      function raptorRig(C1, C3) {
        const root = new THREE.Group();
        root.name = 'root';
        const C2 = '#f3e6c4',
          TT = '#fffaf0';
        rounded(() => {
          const body = pivot(root, 'body', 0, 1.45, 0);
          bx(body, 0.8, 0.75, 1.6, 0, 0.1, 0.1, C1, 1);
          bx(body, 0.62, 0.5, 1.1, 0, -0.14, 0.3, C2);
          for (let j = 0; j < 3; j++) bx(body, 0.82, 0.12, 0.16, 0, 0.3, -0.35 + j * 0.35, C3);
          for (let j = 0; j < 4; j++) bx(body, 0.1, 0.22, 0.26, 0, 0.55, 0.5 - j * 0.32, C3);
          const neck = pivot(body, 'neck', 0, 0.3, 0.85);
          bx(neck, 0.42, 0.9, 0.46, 0, 0.35, 0.12, C1, 1);
          bx(neck, 0.3, 0.6, 0.2, 0, 0.25, 0.32, C2);
          const head = pivot(neck, 'head', 0, 0.75, 0.2);
          bx(head, 0.56, 0.5, 0.8, 0, 0.1, 0.3, C1, 1);
          bx(head, 0.44, 0.3, 0.62, 0, 0.0, 0.85, C1, 1);
          for (const sx of [-1, 1]) {
            bx(head, 0.14, 0.18, 0.2, sx * 0.24, 0.22, 0.42, '#ffe14a');
            bx(head, 0.06, 0.14, 0.08, sx * 0.3, 0.21, 0.5, '#161616');
            const br = bx(head, 0.2, 0.06, 0.26, sx * 0.24, 0.35, 0.42, '#1f3a2e');
            br.rotation.z = sx * -0.35;
          }
          for (let j = 0; j < 3; j++) bx(head, 0.06, 0.26 - j * 0.05, 0.2, 0, 0.45, 0.1 - j * 0.18, C3); // crest feathers
          const lids = pivot(head, 'lids', 0, 0.32, 0.42);
          for (const sx of [-1, 1]) bx(lids, 0.18, 0.2, 0.24, sx * 0.24, -0.1, 0.01, C1);
          for (let j = 0; j < 4; j++) for (const sx of [-1, 1]) cn(head, 0.035, 0.12, sx * 0.19, -0.18, 0.6 + j * 0.16, TT).rotation.x = Math.PI;
          const jaw = pivot(head, 'jaw', 0, -0.12, 0.2);
          bx(jaw, 0.4, 0.14, 0.95, 0, -0.08, 0.45, C1, 1);
          bx(jaw, 0.32, 0.05, 0.85, 0, 0.0, 0.45, '#c2414f');
          for (let j = 0; j < 4; j++) for (const sx of [-1, 1]) cn(jaw, 0.03, 0.1, sx * 0.16, 0.05, 0.3 + j * 0.16, TT);
          for (const sx of [-1, 1]) {
            const a = pivot(body, sx < 0 ? 'armL' : 'armR', sx * 0.38, 0.0, 0.7);
            bx(a, 0.14, 0.5, 0.16, 0, -0.2, 0.1, C1, 1);
            bx(a, 0.04, 0.3, 0.3, sx * 0.08, -0.15, 0.0, C3); // arm feathers
            cn(a, 0.03, 0.12, 0, -0.5, 0.2, TT).rotation.x = Math.PI;
          }
          for (const sx of [-1, 1]) {
            const L = pivot(body, sx < 0 ? 'legL' : 'legR', sx * 0.32, -0.15, -0.1);
            bx(L, 0.34, 0.8, 0.52, 0, -0.3, 0.05, C1, 1);
            const K = pivot(L, sx < 0 ? 'kneeL' : 'kneeR', 0, -0.65, 0.1);
            bx(K, 0.22, 0.62, 0.26, 0, -0.28, -0.14, C1, 1);
            bx(K, 0.3, 0.14, 0.56, 0, -0.62, 0.12, C1, 1);
            cn(K, 0.05, 0.22, 0, -0.52, 0.34, TT).rotation.x = -0.6; // sickle claw
          }
          const t1 = pivot(body, 'tail1', 0, 0.15, -0.75);
          bx(t1, 0.5, 0.45, 1.1, 0, 0, -0.5, C1, 1);
          const t2 = pivot(t1, 'tail2', 0, 0, -1.0);
          bx(t2, 0.34, 0.3, 1.0, 0, 0, -0.45, C1, 1);
          bx(t2, 0.36, 0.08, 0.14, 0, 0.12, -0.4, C3);
          const t3 = pivot(t2, 'tail3', 0, 0, -0.9);
          bx(t3, 0.2, 0.18, 0.9, 0, 0, -0.4, C1, 1);
          bx(t3, 0.5, 0.06, 0.5, 0, 0.05, -0.8, C3); // feather fan
        });
        return rigidSkin(root);
      }
      // pterosaur: long beak, crest, two-segment membrane wings that fold when perched
      function pteroRig() {
        const root = new THREE.Group();
        root.name = 'root';
        const C1 = '#7fb6d8',
          C2 = '#eaf6ff',
          WM = '#a9d3ee',
          CR = '#ff8a3c',
          BK = '#ffc34a';
        rounded(() => {
          const body = pivot(root, 'body', 0, 1.1, 0);
          bx(body, 0.8, 0.7, 1.5, 0, 0, 0, C1, 1);
          bx(body, 0.6, 0.4, 1.1, 0, -0.25, 0.1, C2);
          const neck = pivot(body, 'neck', 0, 0.25, 0.7);
          bx(neck, 0.34, 0.9, 0.36, 0, 0.35, 0.1, C1, 1);
          const head = pivot(neck, 'head', 0, 0.8, 0.15);
          bx(head, 0.46, 0.44, 0.7, 0, 0.05, 0.15, C1, 1);
          bx(head, 0.2, 0.16, 1.2, 0, 0.02, 1.0, BK, 1);
          const crest = bx(head, 0.08, 0.36, 0.9, 0, 0.3, -0.45, CR, 1);
          crest.rotation.x = -0.45;
          for (const sx of [-1, 1]) {
            bx(head, 0.1, 0.14, 0.16, sx * 0.21, 0.14, 0.3, '#ffffff');
            bx(head, 0.05, 0.1, 0.08, sx * 0.25, 0.14, 0.34, '#161616');
          }
          const lids = pivot(head, 'lids', 0, 0.2, 0.3);
          for (const sx of [-1, 1]) bx(lids, 0.12, 0.16, 0.18, sx * 0.21, -0.06, 0.01, C1);
          const jaw = pivot(head, 'jaw', 0, -0.1, 0.3);
          bx(jaw, 0.16, 0.1, 1.0, 0, -0.04, 0.6, BK, 1);
          for (const sx of [-1, 1]) {
            const W = pivot(body, sx < 0 ? 'wingL' : 'wingR', sx * 0.4, 0.22, 0.25);
            bx(W, 1.7, 0.14, 0.34, sx * 0.85, 0, 0.1, C1, 1);
            bx(W, 1.7, 0.05, 1.2, sx * 0.85, -0.02, -0.45, WM, 1);
            const W2 = pivot(W, sx < 0 ? 'wing2L' : 'wing2R', sx * 1.7, 0, 0);
            bx(W2, 1.9, 0.1, 0.24, sx * 0.95, 0, 0.1, C1, 1);
            bx(W2, 1.9, 0.04, 0.9, sx * 0.95, -0.02, -0.35, WM, 1);
            cn(W2, 0.05, 0.2, sx * 0.1, 0, 0.3, '#fffaf0');
            const L = pivot(body, sx < 0 ? 'legL' : 'legR', sx * 0.25, -0.3, -0.35);
            bx(L, 0.14, 0.7, 0.14, 0, -0.35, 0, C1, 1);
            bx(L, 0.3, 0.08, 0.36, 0, -0.72, 0.1, BK);
          }
          const t1 = pivot(body, 'tail1', 0, 0.05, -0.75);
          bx(t1, 0.12, 0.12, 0.9, 0, 0, -0.45, C1, 1);
          bx(t1, 0.4, 0.05, 0.3, 0, 0, -0.9, CR);
        });
        return rigidSkin(root);
      }
      // flying pose: folded wings when perched, flapping in the air, swept back in a dive (all values eased)
      function pteroAnim(q, dt, tgt) {
        const A = q.rig.A,
          B = q.rig.B,
          T = q.T;
        A.t += dt;
        for (const k of ['fly', 'sleep', 'roar', 'open', 'dive', 'eat']) A[k] = damp(A[k] || 0, tgt[k] || 0, tgt.k || 7, dt);
        A.ph += dt * 7.5 * A.fly * (1 - A.dive);
        const f = A.fly,
          sl = A.sleep,
          t = A.t,
          fl = Math.sin(A.ph) * f * (1 - A.dive),
          br = Math.sin(t * (sl > 0.5 ? 1.4 : 2.2));
        for (const [w, w2, sx] of [['wingL', 'wing2L', -1], ['wingR', 'wing2R', 1]]) {
          B[w].rotation.z = sx * ((1 - f) * 1.2 + f * (fl * 0.75 + 0.08) + A.roar * 0.45);
          B[w].rotation.y = sx * 0.9 * A.dive;
          B[w2].rotation.z = sx * ((1 - f) * -2.5 + f * Math.sin(A.ph - 0.7) * 0.45 * (1 - A.dive));
        }
        B.body.position.y = T.hip - sl * T.drop + br * 0.02 * (1 - f);
        B.body.rotation.x = A.dive * 0.75 - f * 0.1 + sl * 0.15 - A.roar * 0.25;
        B.neck.rotation.x = f * 1.0 + sl * 1.3 - A.roar * 0.5 + A.eat * (1.1 + Math.sin(t * 7) * 0.15);
        B.head.rotation.x = -f * 0.6 + sl * 0.3 - A.roar * 0.3 + A.eat * 0.2;
        B.jaw.rotation.x = A.roar * 0.7 + A.open * 0.6 + A.eat * Math.max(0, Math.sin(t * 7)) * 0.3;
        A.blink = (A.blink || 0) - dt;
        if (A.blink < -0.12) A.blink = rand(2, 4.5);
        B.lids.scale.y = Math.max(0.02, Math.max(sl > 0.6 ? 1 : 0, A.blink < 0 ? 1 : 0));
        B.legL.rotation.x = B.legR.rotation.x = f * 1.2;
        B.tail1.rotation.x = f * 0.1;
        B.tail1.rotation.y = Math.sin(t * 2) * 0.2;
      }
      // sail-backed croc-snouted spinosaur (same bone names as the rex -> shares the biped animation)
      function spinoRig() {
        const root = new THREE.Group();
        root.name = 'root';
        const C1 = '#3f7f86',
          C2 = '#d8e8d0',
          SA = '#b06aff',
          SB = '#7a3fd8',
          TT = '#fffaf0';
        rounded(() => {
          const body = pivot(root, 'body', 0, 2.6, 0);
          bx(body, 1.7, 1.7, 3.4, 0, 0.3, 0, C1, 1);
          bx(body, 1.3, 1.1, 2.4, 0, -0.2, 0.6, C2, 1);
          for (let j = 0; j < 7; j++) {
            const h = 1.1 + Math.sin((j / 6) * Math.PI) * 1.7;
            bx(body, 0.16, h, 0.52, 0, 1.1 + h / 2, 1.4 - j * 0.46, j % 2 ? SA : SB, 1);
          }
          const neck = pivot(body, 'neck', 0, 0.9, 1.6);
          bx(neck, 1.0, 1.4, 1.0, 0, 0.5, 0.35, C1, 1);
          const head = pivot(neck, 'head', 0, 1.1, 0.6);
          bx(head, 1.1, 0.9, 1.3, 0, 0.2, 0.4, C1, 1);
          bx(head, 0.6, 0.5, 2.2, 0, 0.05, 1.9, C1, 1);
          bx(head, 0.2, 0.35, 0.5, 0, 0.62, 0.2, SA);
          for (const sx of [-1, 1]) {
            bx(head, 0.3, 0.3, 0.26, sx * 0.45, 0.5, 0.85, '#ffffff');
            bx(head, 0.14, 0.18, 0.08, sx * 0.47, 0.48, 0.98, '#161616');
            const br = bx(head, 0.36, 0.1, 0.3, sx * 0.45, 0.7, 0.85, '#2a4a50');
            br.rotation.z = sx * -0.3;
            for (let j = 0; j < 5; j++) cn(head, 0.06, 0.2, sx * 0.26, -0.24, 1.2 + j * 0.3, TT).rotation.x = Math.PI;
          }
          const lids = pivot(head, 'lids', 0, 0.62, 0.85);
          for (const sx of [-1, 1]) bx(lids, 0.32, 0.32, 0.28, sx * 0.45, -0.12, 0.02, C1);
          const jaw = pivot(head, 'jaw', 0, -0.25, 0.5);
          bx(jaw, 0.55, 0.25, 2.3, 0, -0.1, 1.2, C1, 1);
          bx(jaw, 0.45, 0.06, 2.1, 0, 0.04, 1.2, '#c2414f');
          for (let j = 0; j < 5; j++) for (const sx of [-1, 1]) cn(jaw, 0.05, 0.18, sx * 0.22, 0.1, 0.5 + j * 0.35, TT);
          for (const sx of [-1, 1]) {
            const a = pivot(body, sx < 0 ? 'armL' : 'armR', sx * 0.85, 0.1, 1.4);
            bx(a, 0.35, 1.0, 0.35, 0, -0.4, 0.15, C1, 1);
            for (const cx of [-0.1, 0.1]) cn(a, 0.07, 0.28, cx, -0.95, 0.3, TT).rotation.x = Math.PI * 0.8;
            const L = pivot(body, sx < 0 ? 'legL' : 'legR', sx * 0.8, -0.3, -0.3);
            bx(L, 0.95, 1.5, 1.2, 0, -0.45, 0.05, C1, 1);
            const K = pivot(L, sx < 0 ? 'kneeL' : 'kneeR', 0, -1.1, 0.1);
            bx(K, 0.6, 1.0, 0.7, 0, -0.4, -0.1, C1, 1);
            bx(K, 0.9, 0.3, 1.3, 0, -0.95, 0.3, C1, 1);
          }
          const t1 = pivot(body, 'tail1', 0, 0.3, -1.7);
          bx(t1, 1.2, 1.1, 2.0, 0, 0, -0.9, C1, 1);
          const t2 = pivot(t1, 'tail2', 0, 0, -1.9);
          bx(t2, 0.8, 0.7, 2.0, 0, 0, -0.9, C1, 1);
          bx(t2, 0.12, 0.7, 1.4, 0, 0.6, -0.8, SA);
          const t3 = pivot(t2, 'tail3', 0, 0, -1.8);
          bx(t3, 0.4, 1.0, 1.9, 0, 0.1, -0.8, C1, 1);
        });
        return rigidSkin(root);
      }
      // King Rex shockwaves: expanding rings on the ground; dash (i-frames) through the front = CLUTCH, else a stagger
      const WAVES = [];
      function buildWaves() {
        for (let i = 0; i < 3; i++) {
          const g = new THREE.RingGeometry(0.86, 1, 48);
          g.rotateX(-Math.PI / 2);
          const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ff8a3c', transparent: true, opacity: 0, depthWrite: false }));
          m.renderOrder = 7;
          m.visible = false;
          scene.add(m);
          WAVES.push({ m, on: false, x: 0, z: 0, r: 0, hit: false, soft: false });
        }
      }
      function spawnWave(x, z, soft) {
        const w = WAVES.find((q) => !q.on) || WAVES[0];
        Object.assign(w, { on: true, x, z, r: 0.6, hit: false, soft });
        w.m.visible = true;
      }
      function wavesUpdate(dt) {
        for (const w of WAVES) {
          if (!w.on) continue;
          w.r += dt * Math.max(12, heroSpeed() * 1.6); // always faster than you: dash through it
          w.m.position.set(w.x, 0.1, w.z);
          w.m.scale.setScalar(w.r);
          w.m.material.opacity = 0.8 * (1 - w.r / 20);
          if (!w.hit && state === 'play' && G.mode === 'free' && Math.abs(Math.hypot(G.x - w.x, G.z - w.z) - w.r) < 0.7) {
            w.hit = true;
            if (G.inv > 0) clutch();
            else {
              G.stun = w.soft ? 0.45 : 0.9;
              G.flash = 0.15;
              shake(0.3);
              SFX.snap();
              const [sx, sy] = heroScr();
              floatTxt(tr('ouch'), sx, sy - 30, '#ff7a2e', true);
            }
          }
          if (w.r > 20) {
            w.on = false;
            w.m.visible = false;
          }
        }
      }
      // King Rex picks the next move from a pattern that gets meaner the further you get from his nest
      function kingAttack(q, d, aH) {
        const Z = ZN[q.zone],
          dn = Math.hypot(q.x - Z.nest.x, q.z - Z.nest.z);
        // 3 phases along the escape: the further from his nest, the faster he chains his moves
        q.kcd = dn < 12 ? 1.2 : dn < 24 ? 0.9 : 0.6;
        q.atk = (q.atk || 0) + 1;
        let a = ['stomp', 'howl', 'stomp', 'bite'][q.atk % 4];
        if (a === 'bite' && (d > q.T.bR || Math.abs(angW(aH - q.yaw)) > 0.75)) a = 'stomp';
        if (a === 'bite') return startAttack(q);
        q.st = a;
        q.t = 0;
        q.hit = 0;
        q.forced = S.zc[q.zone] <= 2 || !mineCarried(q);
        G.dodged = false;
        if (S.coach.wave < 2) {
          S.coach.wave++;
          toast(tr('cWave'));
        }
      }
      // Crystal Cave alarm crystals: running past them rings them (+noise); tiptoe is silent
      const CRYS = [-2.8, -93.5, 2.6, -96, -3.2, -101.5, 3.4, -102.5, -1.8, -106.5, 2.2, -108.5].reduce((a, v, i, arr) => (i % 2 ? a : a.concat([{ x: v, z: arr[i + 1], cool: 0 }])), []);
      // armoured tank with a club tail (quadruped)
      // Trike Mama: horned quadruped with a big frill (same bone names as the ankylo, shares quadAnim)
      function trikeRig() {
        const root = new THREE.Group();
        root.name = 'root';
        const C1 = '#c9853f',
          C2 = '#f0d9a8',
          DK = '#a86a2e',
          FR = '#b8452e',
          HN = '#fff4dc',
          DT = '#ffd23f';
        rounded(() => {
          const body = pivot(root, 'body', 0, 1.5, 0);
          bx(body, 2.4, 1.6, 3.6, 0, 0.2, 0, C1, 1);
          bx(body, 1.9, 0.5, 3.0, 0, -0.55, 0.1, C2);
          bx(body, 2.0, 0.3, 2.8, 0, 1.0, -0.1, DK, 1);
          const head = pivot(body, 'head', 0, 0.3, 1.9);
          bx(head, 1.4, 1.1, 1.4, 0, 0.1, 0.6, C1, 1);
          bx(head, 0.9, 0.6, 0.7, 0, -0.15, 1.45, C1, 1);
          bx(head, 0.5, 0.35, 0.35, 0, -0.25, 1.85, '#5a4030');
          bx(head, 3.0, 2.2, 0.25, 0, 1.0, -0.05, FR, 1);
          bx(head, 2.6, 0.22, 0.3, 0, 2.05, -0.05, DK);
          for (let j = 0; j < 5; j++) bx(head, 0.28, 0.28, 0.06, -1.1 + j * 0.55, 1.65, 0.09, DT);
          for (const sx of [-1, 1]) {
            cn(head, 0.17, 1.4, sx * 0.42, 0.85, 1.1, HN).rotation.x = 1.15;
            bx(head, 0.26, 0.28, 0.2, sx * 0.62, 0.4, 0.95, '#ffffff');
            bx(head, 0.12, 0.16, 0.06, sx * 0.68, 0.38, 1.06, '#161616');
          }
          cn(head, 0.14, 0.6, 0, 0.3, 1.7, HN).rotation.x = 0.6;
          const lids = pivot(head, 'lids', 0, 0.53, 0.95);
          for (const sx of [-1, 1]) bx(lids, 0.3, 0.3, 0.24, sx * 0.62, -0.15, 0.01, C1);
          const jaw = pivot(head, 'jaw', 0, -0.45, 0.9);
          bx(jaw, 0.8, 0.25, 0.9, 0, -0.1, 0.4, C1, 1);
          bx(jaw, 0.6, 0.06, 0.6, 0, 0.03, 0.4, '#c2414f');
          for (const [n, x, z] of [['legFL', -1, 1], ['legFR', 1, 1], ['legBL', -1, -1], ['legBR', 1, -1]]) {
            const L = pivot(body, n, x * 1.0, -0.55, z * 1.25);
            bx(L, 0.7, 1.0, 0.75, 0, -0.35, 0, C1, 1);
            bx(L, 0.8, 0.22, 0.9, 0, -0.85, 0.08, C1, 1);
            for (const tx of [-0.24, 0, 0.24]) cn(L, 0.07, 0.16, tx, -0.9, 0.55, HN).rotation.x = Math.PI / 2;
          }
          const t1 = pivot(body, 'tail1', 0, 0.2, -1.9);
          bx(t1, 1.0, 0.8, 1.6, 0, 0, -0.7, C1, 1);
          const t2 = pivot(t1, 'tail2', 0, 0, -1.4);
          bx(t2, 0.7, 0.55, 1.5, 0, 0, -0.65, C1, 1);
          const t3 = pivot(t2, 'tail3', 0, 0, -1.3);
          bx(t3, 0.4, 0.35, 1.2, 0, 0, -0.5, DK, 1);
        });
        return rigidSkin(root);
      }
      // Bronto Mama: the giant long-neck (extra 'neck' bone; rears up and stomps out shockwaves)
      function brontoRig() {
        const root = new THREE.Group();
        root.name = 'root';
        const C1 = '#6aa7a0',
          C2 = '#d8eee0',
          SP_ = '#3f7a72';
        rounded(() => {
          const body = pivot(root, 'body', 0, 3.2, 0);
          bx(body, 3.0, 2.6, 4.6, 0, 0.2, 0, C1, 1);
          bx(body, 2.4, 0.8, 3.8, 0, -1.0, 0.1, C2);
          for (const [x, z, w] of [[-0.6, 1.2, 0.7], [0.7, 0.3, 0.6], [-0.4, -0.8, 0.8], [0.5, -1.6, 0.5], [0, 0.6, 0.4]]) bx(body, w, 0.12, w, x, 1.52, z, SP_);
          const neck = pivot(body, 'neck', 0, 0.9, 2.0);
          bx(neck, 0.95, 0.95, 4.1, 0, 1.53, 1.28, C1, 1).rotation.x = -0.88;
          bx(neck, 0.6, 0.5, 3.6, 0, 1.35, 1.5, C2).rotation.x = -0.88;
          const head = pivot(neck, 'head', 0, 3.1, 2.6);
          bx(head, 1.0, 0.85, 1.5, 0, 0.1, 0.4, C1, 1);
          bx(head, 0.8, 0.4, 0.5, 0, -0.1, 1.15, C2);
          for (const sx of [-1, 1]) {
            bx(head, 0.24, 0.26, 0.2, sx * 0.45, 0.32, 0.6, '#ffffff');
            bx(head, 0.11, 0.15, 0.06, sx * 0.5, 0.3, 0.71, '#161616');
          }
          const lids = pivot(head, 'lids', 0, 0.45, 0.6);
          for (const sx of [-1, 1]) bx(lids, 0.28, 0.28, 0.24, sx * 0.45, -0.14, 0.01, C1);
          const jaw = pivot(head, 'jaw', 0, -0.3, 0.6);
          bx(jaw, 0.7, 0.2, 0.9, 0, -0.08, 0.35, C1, 1);
          for (const [n, x, z] of [['legFL', -1, 1], ['legFR', 1, 1], ['legBL', -1, -1], ['legBR', 1, -1]]) {
            const L = pivot(body, n, x * 1.1, -1.0, z * 1.5);
            bx(L, 0.9, 2.2, 0.9, 0, -1.0, 0, C1, 1);
            bx(L, 1.0, 0.25, 1.1, 0, -2.05, 0.05, C1, 1);
            for (const tx of [-0.3, 0, 0.3]) bx(L, 0.18, 0.14, 0.12, tx, -2.05, 0.62, '#f2e6c8');
          }
          const t1 = pivot(body, 'tail1', 0, 0.3, -2.4);
          bx(t1, 1.2, 1.0, 2.2, 0, -0.1, -1.0, C1, 1);
          const t2 = pivot(t1, 'tail2', 0, -0.2, -2.0);
          bx(t2, 0.8, 0.7, 2.2, 0, -0.1, -1.0, C1, 1);
          const t3 = pivot(t2, 'tail3', 0, -0.15, -2.0);
          bx(t3, 0.45, 0.4, 2.4, 0, -0.1, -1.1, SP_, 1);
        });
        return rigidSkin(root);
      }
      function ankyloRig() {
        const root = new THREE.Group();
        root.name = 'root';
        const C1 = '#a8905a',
          C2 = '#e0cc98',
          AR = '#6b5a3a',
          BN = '#f2e6c8';
        rounded(() => {
          const body = pivot(root, 'body', 0, 1.35, 0);
          bx(body, 2.5, 1.35, 3.6, 0, 0.15, 0, C1, 1);
          bx(body, 2.0, 0.5, 3.0, 0, -0.5, 0.1, C2);
          bx(body, 2.8, 0.45, 3.8, 0, 0.92, 0, AR, 1);
          for (let j = 0; j < 4; j++)
            for (const sx of [-1, 1]) {
              const k = cn(body, 0.22, 0.6, sx * 1.45, 0.55, -1.35 + j * 0.9, BN);
              k.rotation.z = -sx * 1.25;
            }
          for (let j = 0; j < 3; j++) for (const sx of [-0.55, 0.55]) sp(body, 0.26, 0.18, 0.26, sx, 1.2, -1 + j, BN);
          const head = pivot(body, 'head', 0, 0.05, 1.85);
          bx(head, 1.3, 0.95, 1.2, 0, 0.1, 0.5, C1, 1);
          bx(head, 0.95, 0.5, 0.55, 0, -0.1, 1.15, C2, 1);
          for (const sx of [-1, 1]) {
            bx(head, 0.26, 0.28, 0.2, sx * 0.5, 0.35, 0.95, '#ffffff');
            bx(head, 0.12, 0.16, 0.06, sx * 0.54, 0.34, 1.06, '#161616');
            cn(head, 0.14, 0.45, sx * 0.62, 0.55, 0.05, BN).rotation.z = -sx * 0.9;
            const br = bx(head, 0.32, 0.08, 0.26, sx * 0.5, 0.52, 0.95, AR);
            br.rotation.z = sx * -0.3;
          }
          bx(head, 1.35, 0.25, 1.1, 0, 0.62, 0.35, AR, 1);
          const lids = pivot(head, 'lids', 0, 0.49, 0.95);
          for (const sx of [-1, 1]) bx(lids, 0.3, 0.3, 0.24, sx * 0.5, -0.15, 0.01, C1);
          const jaw = pivot(head, 'jaw', 0, -0.32, 0.6);
          bx(jaw, 0.9, 0.24, 0.8, 0, -0.1, 0.35, C1, 1);
          bx(jaw, 0.7, 0.06, 0.6, 0, 0.03, 0.35, '#c2414f');
          for (const [n, x, z] of [['legFL', -1, 1], ['legFR', 1, 1], ['legBL', -1, -1], ['legBR', 1, -1]]) {
            const L = pivot(body, n, x * 1.0, -0.45, z * 1.2);
            bx(L, 0.62, 1.0, 0.7, 0, -0.35, 0, C1, 1);
            bx(L, 0.72, 0.2, 0.82, 0, -0.85, 0.08, C1, 1);
            for (const tx of [-0.22, 0, 0.22]) cn(L, 0.07, 0.16, tx, -0.9, 0.5, BN).rotation.x = Math.PI / 2;
          }
          const t1 = pivot(body, 'tail1', 0, 0.2, -1.9);
          bx(t1, 0.9, 0.62, 1.6, 0, 0, -0.7, C1, 1);
          const t2 = pivot(t1, 'tail2', 0, 0, -1.4);
          bx(t2, 0.6, 0.45, 1.5, 0, 0, -0.65, C1, 1);
          const t3 = pivot(t2, 'tail3', 0, 0, -1.3);
          bx(t3, 1.15, 0.72, 0.95, 0, 0, -0.45, BN, 1);
          for (const sx of [-1, 1]) cn(t3, 0.16, 0.4, sx * 0.62, 0, -0.45, BN).rotation.z = -sx * Math.PI / 2;
        });
        return rigidSkin(root);
      }
      function makeGuardian(type, zone, k, alt = 0) {
        const T = GT[type];
        const rig =
          type === 'rex'
            ? rexRig()
            : type === 'king'
            ? rexRig({ c1: '#8a2a3a', c2: '#ffd9a0', c3: '#ffcf33', dk: '#5a1a24', crown: true })
            : type === 'raptor'
            ? raptorRig(k ? '#3f9a8a' : '#4aa877', k ? '#ff8a3c' : '#ffb22e')
            : type === 'ptero'
            ? pteroRig()
            : type === 'spino'
            ? spinoRig()
            : type === 'trike'
            ? trikeRig()
            : type === 'bronto'
            ? brontoRig()
            : ankyloRig();
        const g = new THREE.Group();
        g.add(rig.mesh);
        g.scale.setScalar(T.s);
        scene.add(g);
        const mkm = (geo, col, op, ro) => {
          const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }));
          m.renderOrder = ro;
          m.visible = false;
          scene.add(m);
          return m;
        };
        const sector = (r, a) => {
          const q = new THREE.CircleGeometry(r, 24, -a, 2 * a);
          q.rotateX(-Math.PI / 2);
          q.rotateY(-Math.PI / 2);
          return q;
        };
        const ringG = new THREE.RingGeometry(1.4, T.reach, 40);
        ringG.rotateX(-Math.PI / 2);
        const circ = (r) => {
          const g = new THREE.CircleGeometry(r, 32);
          g.rotateX(-Math.PI / 2);
          return g;
        };
        // Trike charge lane: a long red strip in front of her (starts at her nose)
        const lane = new THREE.PlaneGeometry(2.6, 12);
        lane.rotateX(-Math.PI / 2);
        lane.translate(0, 0, 7);
        const tele = {
          bite: mkm(type === 'trike' ? lane : type === 'ankylo' ? ringG : type === 'ptero' ? circ(1) : sector(1, T.cone - 0.06), '#ff2a2a', 0, 7),
          vision: mkm(type === 'ptero' ? circ(T.vision) : sector(T.vision, 0.5), '#ffe14a', 0.22, 6),
        };
        if (type === 'ptero') tele.shadow = mkm(circ(1), '#0a1a2a', 0.25, 5);
        if (type === 'king') tele.howl = mkm(circ(9), '#ff7a2e', 0, 6);
        const G_ = {
          type, zone, k, alt, T, tele,
          rig: { g, B: rig.B, mesh: rig.mesh, A: { ph: 0, walk: 0, sleep: 1, roar: 0, open: 0, back: 0, lunge: 0, eat: 0, look: 0, t: Math.random() * 9, run: 0, spin: 0 } },
          x: 0, y: 0, z: 0, yaw: 0, st: 'sleep', t: 0, biteCD: 0, pa: Math.PI + k * Math.PI, pend: 0, gr: 0, hit: 0, bites: 0, chT: 0, lunge: 0, forced: false, lastS: false, snoreT: rand(0, 2), crackT: 0,
        };
        GD.push(G_);
        return G_;
      }
      function buildGuardians() {
        makeGuardian('rex', 0, 0);
        makeGuardian('raptor', 1, 0);
        makeGuardian('raptor', 1, 1);
        makeGuardian('ankylo', 2, 0);
        makeGuardian('ptero', 3, 0);
        makeGuardian('spino', 4, 0);
        makeGuardian('king', 5, 0);
        // alternate mamas: some visits a different mama guards the nest (appended: GD[0..6] keep their indices)
        makeGuardian('trike', 0, 0, 1);
        makeGuardian('bronto', 1, 0, 1);
      }
      // biped pose (rex + raptors) from blend weights: every value eases toward its target (no snapping)
      function bipedAnim(q, dt, tgt) {
        const A = q.rig.A,
          B = q.rig.B,
          T = q.T;
        A.t += dt;
        for (const k of ['walk', 'sleep', 'roar', 'open', 'back', 'lunge', 'eat', 'run']) A[k] = damp(A[k], tgt[k] || 0, tgt.k || 9, dt);
        A.look = damp(A.look, tgt.look || 0, 6, dt);
        A.ph += dt * (tgt.cad || 0);
        const s = Math.sin(A.ph),
          c = Math.cos(A.ph),
          w = A.walk,
          sl = A.sleep,
          t = A.t,
          br = Math.sin(t * (sl > 0.5 ? 1.6 : 2.4)),
          hs = T.hip / 3;
        B.body.position.y = T.hip + Math.abs(s) * 0.18 * hs * w - sl * T.drop + br * 0.03 * hs;
        B.body.rotation.x = -0.12 * w - 0.08 * A.run - A.roar * 0.32 + A.lunge * 0.22 - A.back * 0.12 + sl * 0.12 + A.eat * 0.12;
        B.body.rotation.z = s * 0.06 * w;
        B.body.scale.set(1 + br * 0.015, 1 + br * 0.02 * (0.5 + sl), 1);
        B.legL.rotation.x = s * 0.62 * w - sl * 1.3;
        B.legR.rotation.x = -s * 0.62 * w - sl * 1.3;
        B.legL.rotation.z = -sl * 0.45;
        B.legR.rotation.z = sl * 0.45;
        B.kneeL.rotation.x = Math.max(0, c) * 0.7 * w + sl * 2.45;
        B.kneeR.rotation.x = Math.max(0, -c) * 0.7 * w + sl * 2.45;
        B.neck.rotation.x = 0.14 * w - A.roar * 0.55 + sl * 0.78 + A.eat * (0.7 + Math.sin(t * 7) * 0.12) - A.back * 0.3 + A.lunge * 0.4;
        B.neck.rotation.y = A.look * 0.55;
        B.head.rotation.x = -A.roar * 0.35 + sl * 0.2 + A.eat * 0.3 - A.back * 0.2;
        B.head.rotation.y = A.look * 0.25;
        A.blink = (A.blink || 0) - dt;
        if (A.blink < -0.12) A.blink = rand(2, 4.5);
        B.lids.scale.y = Math.max(0.02, Math.max(sl > 0.6 ? 1 : 0, A.blink < 0 ? 1 : 0));
        B.jaw.rotation.x = A.roar * 0.75 + A.open * 0.85 + A.eat * (0.15 + Math.max(0, Math.sin(t * 7)) * 0.3) + sl * (0.04 + br * 0.03);
        for (const [n, k] of [['armL', 1], ['armR', -1]]) {
          B[n].rotation.x = Math.sin(A.ph * 2 + k) * 0.45 * w - A.roar * 0.7 + sl * 0.6;
          B[n].rotation.z = k * 0.2 * A.roar;
        }
        const tw = 0.18 + 0.2 * w,
          cu = sl * 0.55;
        B.tail1.rotation.y = Math.sin(t * 1.6 + A.ph * 0.5) * tw * (1 - sl * 0.7) + cu;
        B.tail2.rotation.y = Math.sin(t * 1.6 + A.ph * 0.5 - 0.7) * tw * 1.3 * (1 - sl * 0.7) + cu;
        B.tail3.rotation.y = Math.sin(t * 1.6 + A.ph * 0.5 - 1.4) * tw * 1.6 * (1 - sl * 0.7) + cu;
        B.tail1.rotation.x = 0.1 + sl * 0.12 + A.roar * 0.2;
        B.tail2.rotation.x = -sl * 0.15;
        B.tail3.rotation.x = -sl * 0.1;
      }
      // quadruped pose (ankylo): diagonal gait, belly-down sleep, head-down grazing, tail-club swipe
      function ankyloAnim(q, dt, tgt) {
        const A = q.rig.A,
          B = q.rig.B,
          T = q.T;
        A.t += dt;
        for (const k of ['walk', 'sleep', 'roar', 'open', 'back', 'eat', 'run', 'spin']) A[k] = damp(A[k], tgt[k] || 0, tgt.k || 9, dt);
        A.look = damp(A.look, tgt.look || 0, 6, dt);
        A.ph += dt * (tgt.cad || 0);
        const s = Math.sin(A.ph),
          w = A.walk,
          sl = A.sleep,
          t = A.t,
          br = Math.sin(t * (sl > 0.5 ? 1.4 : 2.2));
        B.body.position.y = T.hip + Math.abs(s) * 0.07 * w - sl * T.drop + br * 0.02 - A.back * 0.25;
        B.body.rotation.z = s * 0.035 * w;
        B.body.rotation.x = -A.roar * 0.12 + A.eat * 0.08;
        B.body.scale.set(1 + br * 0.012, 1 + br * 0.018, 1);
        B.legFL.rotation.x = s * 0.5 * w;
        B.legBR.rotation.x = s * 0.5 * w;
        B.legFR.rotation.x = -s * 0.5 * w;
        B.legBL.rotation.x = -s * 0.5 * w;
        for (const [n, sx] of [['legFL', -1], ['legBL', -1], ['legFR', 1], ['legBR', 1]]) B[n].rotation.z = sx * sl * 0.7;
        B.head.rotation.x = -A.roar * 0.45 + sl * 0.3 + A.eat * (0.55 + Math.sin(t * 6) * 0.12) - A.back * 0.2;
        B.head.rotation.y = A.look * 0.4;
        A.blink = (A.blink || 0) - dt;
        if (A.blink < -0.12) A.blink = rand(2, 4.5);
        B.lids.scale.y = Math.max(0.02, Math.max(sl > 0.6 ? 1 : 0, A.blink < 0 ? 1 : 0));
        B.jaw.rotation.x = A.roar * 0.7 + A.open * 0.5 + A.eat * Math.max(0, Math.sin(t * 6)) * 0.35;
        const sw = A.spin;
        B.tail1.rotation.y = Math.sin(t * 1.3 + A.ph * 0.4) * (0.2 + 0.15 * w) * (1 - sl * 0.6) + sw * 0.9 + A.back * 0.6;
        B.tail2.rotation.y = Math.sin(t * 1.3 + A.ph * 0.4 - 0.8) * (0.25 + 0.15 * w) * (1 - sl * 0.6) + sw * 0.7 + A.back * 0.5;
        B.tail3.rotation.y = Math.sin(t * 1.3 + A.ph * 0.4 - 1.6) * 0.3 * (1 - sl * 0.6) + sw * 0.5;
        B.tail1.rotation.x = 0.05 + sl * 0.1 - A.back * 0.2;
        if (q.type === 'trike') B.head.rotation.x += A.back * 0.75; // horns down: charge!
        if (B.neck) {
          // bronto: the long neck sways, droops to the ground asleep, and she rears up on her hind legs to stomp
          B.neck.rotation.x = sl * 0.75 - A.roar * 0.25 + A.eat * 0.55 + A.back * 0.2;
          B.neck.rotation.y = A.look * 0.5 + Math.sin(t * 0.7) * 0.12 * (1 - sl);
          B.head.rotation.x = -A.roar * 0.3 + sl * 0.2 + A.eat * 0.3;
          B.body.rotation.x = -A.back * 0.42 - A.roar * 0.08 + A.eat * 0.06;
          B.body.position.y += A.back * 1.15;
          B.legFL.rotation.x += A.back * 0.75;
          B.legFR.rotation.x += A.back * 0.75;
        }
      }

      // ================= game state =================
      let state = 'load',
        panel = null,
        gameT = 0,
        tmpV,
        camPos,
        camLook,
        camPosT,
        camLookT;
      const G = { x: 0, z: 3.4, pz: 3.4, vx: 0, vz: 0, yaw: Math.PI, mode: 'free', dash: 0, dashCD: 0, dx: 0, dz: -1, inv: 0, respT: 0, carry: [], tip: false, stepT: 0, slow: 1, slowT: 0, shake: 0, fovK: 0, dodged: false, flash: 0, sl: 0, stun: 0, gateMsgT: 0 };
      const PAD = [null, null, null, null],
        BABIES = [],
        FLIGHTS = [];
      const IN = { jx: 0, jy: 0, joy: null, cam: null, cx: 0, cy: 0, ox: 0, oy: 0, keys: {}, taps: new Map() };
      const CAM = { orbit: 0.6, glide: 0, yaw: Math.PI, pitch: 0, p: 0 };
      const CHASING = new Set(['alert', 'roar', 'chase', 'bite', 'stomp', 'howl']);
      const CALM = new Set(['sleep', 'patrol', 'feed', 'return', 'home']);
      const REX = () => GD[0];
      const anyChase = () => GD.some((q) => CHASING.has(q.st));
      function slowmo(k, d) {
        G.slow = Math.min(G.slow, k);
        G.slowT = Math.max(G.slowT, d);
      }
      const shake = (a) => (G.shake = Math.min(1, G.shake + a));
      function proj(x, y, z) {
        tmpV.set(x, y, z).project(cam);
        return [((tmpV.x + 1) * SW) / 2, (1 - tmpV.y) * 360, tmpV.z < 1];
      }
      const heroScr = (h = 2.3) => proj(G.x, h, G.z);
      function pushOut(o, x, z, r) {
        const dx = o.x - x,
          dz = o.z - z,
          d = Math.hypot(dx, dz);
        if (d < r && d > 1e-4) {
          o.x = x + (dx / d) * r;
          o.z = z + (dz / d) * r;
        }
      }
      function fly(o, tgt, d, h, cb, spin, s1) {
        FLIGHTS.push({ o, ax: o.position.x, ay: o.position.y, az: o.position.z, s0: o.scale.x, s1: s1 || o.scale.x, tgt, t: 0, d, h, cb, spin: spin || 0 });
      }
      function cancelFlight(o) {
        for (let i = FLIGHTS.length - 1; i >= 0; i--) if (FLIGHTS[i].o === o) FLIGHTS.splice(i, 1);
      }
      const _ft = [0, 0, 0];
      function flightsUpdate(dt) {
        for (let i = FLIGHTS.length - 1; i >= 0; i--) {
          const f = FLIGHTS[i];
          f.t += dt;
          const k = clamp(f.t / f.d, 0, 1),
            T = typeof f.tgt === 'function' ? f.tgt(_ft) : f.tgt;
          f.o.position.set(lerp(f.ax, T[0], k), lerp(f.ay, T[1], k) + f.h * 4 * k * (1 - k), lerp(f.az, T[2], k));
          f.o.scale.setScalar(lerp(f.s0, f.s1, k));
          if (f.spin) f.o.rotation.x += dt * f.spin;
          if (k >= 1) {
            FLIGHTS.splice(i, 1);
            f.o.rotation.x = 0;
            try {
              f.cb && f.cb();
            } catch (e) {
              report('flight', e);
            }
          }
        }
      }

      // ================= nest eggs (one nest per zone) =================
      const NSLOT = [
        [-0.85, -0.25],
        [0.85, -0.3],
        [0, 0.75],
        [-0.3, -1.0],
        [0.45, 0.2],
      ];
      // guaranteed early wow: from the 2nd Plains visit on, until a Rare+ dino is owned, the nest always holds one glowing Rare egg
      // (none already on the way: in a nest, in the bag or on a pad)
      function needLucky(Z) {
        if (Z.i !== 0 || Z.vis.first || SP.some((p, i) => p[1] >= 1 && S.own[i] > 0)) return false;
        return !(Z.eggs.some((e) => e.r >= 1) || G.carry.some((e) => e.r >= 1) || S.pads.some((v) => v >= 0 && v % 10 >= 1));
      }
      function refillNest(Z) {
        Z.lucky = false;
        while (Z.eggs.length < 3) {
          const used = new Set(Z.eggs.map((e) => e.slot));
          let slot = 0;
          while (used.has(slot)) slot++;
          const gold = Z.vis.gold && !Z.eggs.some((e) => e.gold) && Z.eggs.length === 0;
          const gn = !gnLive && S.hatched >= 3 && S.gn !== dayIdx() && Z.i === gnZone() && Z.i <= S.gate;
          const lucky = !gold && !gn && needLucky(Z);
          if (lucky) Z.lucky = true;
          const r = lucky ? 1 : Z.vis.first || gold || gn ? Z.i : Math.random() < UP_R[Z.i] ? Z.i + 1 : Z.i;
          const m = makeEgg(r, gold || gn);
          if (gn) {
            m.userData.mut = true;
            gnLive = true;
          }
          addNestEgg(Z, m, slot, true);
        }
      }
      function addNestEgg(Z, m, slot, pop) {
        const [ox, oz] = NSLOT[slot % NSLOT.length];
        const e = { m, r: m.userData.r, gold: m.userData.gold, mut: !!m.userData.mut, zone: Z.i, slot, x: Z.nest.x + ox, z: Z.nest.z + oz, ph: Math.random() * 6, ringT: Math.random(), rk: 0 };
        m.material = e.mut ? mutEgg() : eggMat(e.gold ? 6 : e.r);
        m.castShadow = false; // nest eggs sit in the straw: no shadow-map draw (carried / pad eggs cast)
        m.position.set(e.x, 0.12, e.z);
        m.rotation.set(0, Math.random() * 6, 0);
        m.scale.setScalar(pop ? 0.01 : 1);
        e.pop = pop ? 0 : 1;
        if (!m.parent) scene.add(m);
        Z.eggs.push(e);
      }
      function nestUpdate(dt) {
        for (const Z of ZN)
          for (const e of Z.eggs) {
            e.ph += dt;
            if (e.pop < 1) {
              e.pop = Math.min(1, e.pop + dt * 3);
              const k = e.pop,
                s = 1 + Math.sin(k * Math.PI) * 0.35;
              e.m.scale.setScalar(k * s);
            }
            e.m.rotation.z = Math.sin(e.ph * 2.2) * 0.06;
            if ((e.r > Z.i || e.gold) && Z.i <= S.gate) {
              e.ringT -= dt;
              if (e.ringT <= 0) {
                e.ringT = e.mut ? 0.6 : 1.3;
                ring(e.x, e.z, e.mut ? RBW[e.rk++ % 5] : e.gold ? '#ffe14a' : RCOL[e.r], 0.4, e.mut ? 2 : 1.5, 0.9, 0.7);
              }
            }
          }
        if (MUTEGG) MUTEGG.emissive.setHSL((gameT * 0.35) % 1, 1, 0.55);
      }

      // ================= carrying, deposit, pads, hatching =================
      function tryGrab() {
        if (G.mode !== 'free' || G.carry.length >= bagCap()) return;
        // nest eggs sit ~0.85 m apart, so several are in reach: take the most valuable one (mutation > gold > rarity), then the nearest
        let bZ = null,
          bi = -1,
          bs = -Infinity;
        for (const Z of ZN) {
          if (Z.i > S.gate) break;
          for (let i = 0; i < Z.eggs.length; i++) {
            const e = Z.eggs[i],
              d2 = (e.x - G.x) ** 2 + (e.z - G.z) ** 2;
            if (d2 >= 1.4 * 1.4) continue;
            const sc = (e.mut ? 300 : 0) + (e.gold ? 200 : 0) + e.r * 10 - d2;
            if (sc > bs) (bs = sc), (bZ = Z), (bi = i);
          }
        }
        if (bZ) grabEgg(bZ.eggs.splice(bi, 1)[0]);
      }
      function slotPos(n, out) {
        const sl = basket.userData.slots;
        tmpV.set(0, 0.16 + n * 0.34, 0);
        sl.localToWorld(tmpV);
        out[0] = tmpV.x;
        out[1] = tmpV.y;
        out[2] = tmpV.z;
        return out;
      }
      function grabEgg(e) {
        funnel('grab');
        e.m.visible = true; // nest eggs follow their nest's distance culling until grabbed
        if (e.gold) S.coach.goldE = 99;
        if (e.mut) S.coach.mutE = 99;
        const n = G.carry.length;
        G.carry.push(e);
        S.coach.grab++;
        S.runs++;
        SFX.pop(n);
        burst(e.x, 0.8, e.z, 12, e.gold ? '#ffe14a' : EGGC[e.r], 4, 4, 0.14, 0.5);
        ring(e.x, e.z, '#fff6a0', 0.5, 2.2, 0.45);
        const [sx, sy] = proj(e.x, 1.6, e.z);
        floatTxt(e.mut ? tr('gnEgg') : e.gold ? tr('gold') : e.r ? tr('r' + e.r) + '!' : '+1 🥚', sx, sy, e.mut ? '#ff7bd5' : e.gold ? '#ffe14a' : e.r ? RCOL[e.r] : '#ffffff');
        const m = e.m;
        m.castShadow = true;
        e.fly = true;
        fly(m, (o) => slotPos(n, o), 0.28, 1.6, () => {
          e.fly = false;
          if (G.carry.indexOf(e) < 0) return;
          basket.userData.slots.add(m);
          m.renderOrder = 2;
          m.position.set(0, 0.16 + G.carry.indexOf(e) * 0.34, 0);
          m.rotation.set(0, 0, 0);
          m.scale.setScalar(0.62);
        }, 0, 0.62);
        // waking rules
        const Z = ZN[e.zone],
          mine = GD.filter((q) => q.zone === Z.i && q.st !== 'away');
        if (Z.vis.first && mine.some((q) => q.st === 'sleep')) wakeZone(Z, 'grab');
        else if (e.gold) wakeZone(Z, 'grab');
        else if (mine.some((q) => q.st === 'sleep') && Z.vis.rainT <= 0) Z.noise += G.tip ? 0.24 : 0.5;
        else mine.forEach((q) => q.st === 'feed' && (q.pend = 0.5 + q.k * 0.2));
      }
      function deposit() {
        const n = G.carry.length;
        if (!n || G.mode !== 'free') return;
        let tot = 0;
        const sneaky = !G.carry.some((e) => ZN[e.zone].vis.woke);
        S.sk = sneaky ? S.sk + 1 : 0;
        const skMul = sneaky ? 1 + 0.25 * Math.min(S.sk, 4) : 1; // sneak streak: x1.25 -> x2 for deliveries in a row nobody noticed
        G.carry.forEach((e, k) => {
          const m = e.m;
          m.getWorldPosition(tmpV);
          if (m.parent) m.parent.remove(m);
          scene.add(m);
          m.position.copy(tmpV);
          if (e.mut) {
            S.gn = dayIdx();
            gnLive = false;
          }
          let pi = PAD_ORDER.find((i) => !PAD[i]);
          if (pi === undefined) {
            const occ = PAD_ORDER.filter((i) => PAD[i] && PAD[i].m && !warming(i)).sort((a, b) => PAD[a].t0 - PAD[b].t0);
            if (occ.length) {
              hatch(occ[0], true);
              pi = occ[0];
            }
          }
          tot += RB[e.r] * DELIV * (e.gold ? 5 : 1) * coinMul() * skMul;
          if (pi === undefined) {
            // every pad is still receiving an egg: this one hatches on the spot
            scene.remove(m);
            doHatch(e.r, e.gold, G.x, G.z + 1.5, true, e.mut);
            return;
          }
          PAD[pi] = { res: true, t0: performance.now() };
          const px = PADS[pi].x,
            pz = PADS[pi].z;
          setTimeout(() => fly(m, [px, 0.46, pz], 0.45, 2.4, () => padEgg(pi, e), 7, 1), k * 110);
        });
        qAdd('q0', n);
        qAdd('q1', G.carry.filter((e) => e.zone === 1).length);
        qAdd('q2', G.carry.filter((e) => e.zone === 2).length);
        qAdd('q11', G.carry.filter((e) => e.zone === 3).length);
        qAdd('q12', G.carry.filter((e) => e.zone === 4).length);
        qAdd('q13', G.carry.filter((e) => e.zone === 5).length);
        qAdd('q10', G.carry.filter((e) => e.gold).length);
        if (sneaky) qAdd('q5');
        // every successful steal warms the incubator: -10% of the remaining time
        for (let i = 0; i < 4; i++)
          if (warming(i)) {
            S.padT[i] = now() + (S.padT[i] - now()) * 0.9;
            const [px, py] = proj(PADS[i].x, 1.9, PADS[i].z);
            floatTxt(tr('faster'), px, py, '#7ff3ff');
          }
        G.carry.length = 0;
        S.cash += tot;
        S.steals += n;
        S.fails = 0;
        funnel('deposit');
        S.coach.base++;
        const [sx, sy] = heroScr();
        floatTxt('+' + fmt(tot), sx, sy - 10, '#ffe14a', true);
        cashPop();
        SFX.deposit();
        banner(sneaky ? tr('sneaky') + ' ×' + skMul : tr('safe'), sneaky ? tr('skStreak', S.sk) : '', sneaky ? '#c8a8ff' : '#7dff6a');
        if (sneaky && S.sk > 1) SFX.chime();
        ring(G.x, G.z, '#7dff6a', 0.6, 3.2, 0.55);
        burst(G.x, 1.4, G.z, 22, '#ffe14a', 5, 5, 0.13, 0.7);
        for (const b of BABIES) b.hop = 1;
        if (BUD) BUD.hop = 1;
        GD.forEach(giveUp);
        save();
      }
      function padEgg(pi, e) {
        const src = EGG_CANVAS[e.gold ? 6 : e.r],
          c = document.createElement('canvas');
        c.width = c.height = 128;
        c.getContext('2d').drawImage(src, 0, 0);
        const tex = makeEggTex(c),
          base = e.mut ? mutEgg() : eggMat(e.gold ? 6 : e.r),
          mat = base.clone();
        mat.map = tex;
        e.m.material = mat;
        e.m.position.set(PADS[pi].x, 0.46, PADS[pi].z);
        e.m.scale.setScalar(1);
        PAD[pi] = { m: e.m, r: e.r, gold: e.gold, mut: !!e.mut, taps: 0, need: 3 + e.r, wob: 0, sq: 0, t0: performance.now(), tex, mat, seed: 1 + ((Math.random() * 1e6) | 0), stage: 0 };
        S.pads[pi] = e.r + (e.gold ? 10 : 0) + (e.mut ? 20 : 0);
        if (e.r >= 3 && e.r > S.gate && !S.padT[pi]) S.padT[pi] = now() + INC[e.r]; // only eggs rarer than your furthest zone need the incubator
        ring(PADS[pi].x, PADS[pi].z, e.gold ? '#ffe14a' : RCOL[e.r], 0.6, 2.4, 0.5);
        burst(PADS[pi].x, 0.8, PADS[pi].z, 10, '#ffe7a8', 3, 3, 0.12, 0.4);
        SFX.stomp(0.4);
        save();
      }
      function tapPad(pi) {
        const p = PAD[pi];
        if (!p || !p.m) return;
        if (warming(pi)) {
          p.wob = 0.6;
          SFX.no();
          toast(tr('warm', fmtT(S.padT[pi] - now())));
          return;
        }
        p.taps++;
        p.wob = 1;
        p.sq = 1;
        SFX.crack(p.taps);
        const x = PADS[pi].x,
          z = PADS[pi].z;
        burst(x, 1.0, z, 5, p.gold ? '#ffe14a' : EGGC[p.r], 2.5, 3, 0.1, 0.35);
        const st = Math.min(3, Math.floor((p.taps / p.need) * 3.01));
        if (st !== p.stage) {
          p.stage = st;
          p.tex.image = crackCanvas(EGG_CANVAS[p.gold ? 6 : p.r], st, p.seed);
          p.tex.needsUpdate = true;
        }
        S.coach.hatch++;
        const left = p.need - p.taps;
        const [sx, sy] = proj(x, 1.9, z);
        if (left > 0) floatTxt(String(left), sx, sy, '#ffffff');
        if (left <= 0) hatch(pi, false);
      }
      function rollMut() {
        if (S.hatched === 0) return 0;
        return pickMutation(Math.random(), CFG().luck * EVT().luck);
      }
      function hatch(pi, auto) {
        const p = PAD[pi];
        if (!p || !p.m) return;
        PAD[pi] = null;
        S.pads[pi] = -1;
        S.padT[pi] = 0;
        scene.remove(p.m);
        p.tex.dispose();
        p.mat.dispose();
        doHatch(p.r, p.gold, PADS[pi].x, PADS[pi].z, auto, p.mut);
      }
      let lastHatch = null;
      function doHatch(r, gold, x, z, auto, mut) {
        const p = { r, gold };
        const cand = [];
        SP.forEach((s, i) => s[1] === p.r && cand.push(i));
        const s = S.hatched === 0 ? 0 : cand[(Math.random() * cand.length) | 0],
          m = S.hatched > 0 ? applyPity(mut ? rollMutG() : rollMut(), S.sinceMut) : 0;
        if (S.hatched > 0) S.sinceMut = nextSinceMut(m, S.sinceMut);
        lastHatch = [s, m];
        funnel('hatch');
        S.hatched++;
        qAdd('q3');
        const m0 = S.own[s] ? bestMut(s) : -1;
        S.own[s]++;
        S.mm[s] |= 1 << m;
        const isNew = S.own[s] === 1;
        // the new hatch runs with you at once when it is the lowest (rarest) dino in the gallery; a manual pick stays otherwise
        if (S.bud >= 0 && s >= bestBud() && (s !== S.bud || bestMut(s) > m0)) setTimeout(() => setBuddy(s, true), 1600);
        if (isNew) S.newD = 1;
        
        const val = RB[p.r] * HATCHV * (p.gold ? 5 : 1) * MUT[m][1] * coinMul();
        S.cash += val;
        const col = RCOL[p.r];
        pillar.visible = true;
        pillar.position.set(x, 7, z);
        pillar.material.color.set(m ? ['', '#ffd24a', '#bff4ff', '#ff7bd5', '#8a6cff'][m] : col);
        pillar.userData.t = 1.5;
        ring(x, z, col, 0.5, 4, 0.7);
        ring(x, z, '#ffffff', 0.3, 2.6, 0.5);
        // Pooled instanced particles: shell shards and a rarity-colored sparkle beam.
        burst(x, 0.72, z, 18, p.gold ? '#fff0a0' : EGGC[p.r], 4.4, 4.8, 0.17, 0.68, 8);
        burst(x, 0.9, z, 26, p.gold ? '#ffe14a' : EGGC[p.r], 5, 6, 0.16, 0.7);
        burst(x, 1.2, z, 30, ['#ff5a8a', '#ffe14a', '#5ad8ff', '#7dff6a'][(Math.random() * 4) | 0], 6, 8, 0.12, 1.1, 10);
        burst(x, 1.2, z, 20, col, 5, 7, 0.12, 1.0, 10);
        if (m) {
          const mc = MUTPAL[m][0];
          ring(x,z,mc,0.4,5.8,0.82,0.8,0.2);
          if (m === 1) burst(x,1.3,z,24,'#ffe45e',4.5,7,.1,1.2,0);
          else if (m === 2) { burst(x,1.35,z,18,'#bff4ff',4,6,.12,1,0); burst(x,1.2,z,12,'#ffffff',3.5,5,.09,.8,0); }
          else if (m === 3) { for (const cc of ['#ff5a8a','#ffe14a','#5ad8ff']) burst(x,1.1,z,10,cc,4,5,.1,1.2,0); }
          else { burst(x,1.4,z,20,'#8a6cff',4,6,.1,1.4,0); burst(x,1.5,z,12,'#ffe45e',3,5,.07,1.1,0); }
        }
        SFX.crack(4); // a quick shell crack leads into the rarity chord and pop
        SFX.hatch(Math.min(6, p.r + (m ? 1 : 0)));
        shake(0.18 + p.r * 0.06);
        if (p.r >= 2 || m || (p.r && isNew)) slowmo(0.5, 0.45);
        const nm = (m ? tr('m' + m) + ' ' : '') + spn(s);
        banner(nm, tr('r' + p.r), m ? ['', '#ffd24a', '#bff4ff', '#ff7bd5', '#b8a4ff'][m] : col === RCOL[0] ? '#ffffff' : col);
        if (isNew) {
          banner(tr('newDino'), spn(s), '#7dff6a');
          SFX.fanfare();
        }
        const [sx, sy] = proj(x, 1.4, z);
        floatTxt('+' + fmt(val), sx, sy, '#ffe14a', true);
        cashPop();
        S.pen.push([s, m]);
        spawnBaby(s, m, x, z, true);
        queueHatchShare(s,p.r,m);
        startParade();
        penOverflow();
        if (!auto) celebrate();
        // one-time Like ask at a happy moment (3rd new dino), after the hatch banners have played
        if (isNew && !auto && !S.coach.like && S.hatched >= 3) {
          S.coach.like = 1;
          setTimeout(() => state === 'play' && toast(tr('likeAsk')), 3200);
        }
        save();
      }
      function padsUpdate(dt, t) {
        for (let i = 0; i < 4; i++) {
          const p = PAD[i],
            rg = padRings[i];
          if (p && p.m) {
            if (S.padT[i] > 0 && !p.rdy && S.padT[i] <= now() && state === 'play') {
              p.rdy = true;
              banner(tr('eggReady', tr('r' + p.r)), '', RCOL[p.r]);
              SFX.fanfare();
              ring(PADS[i].x, PADS[i].z, RCOL[p.r], 0.6, 3, 0.6);
            }
            if (p.mut) p.mat.emissive.setHSL((gameT * 0.35 + i * 0.2) % 1, 1, 0.55);
            p.wob = Math.max(0, p.wob - dt * 3.5);
            p.sq = Math.max(0, p.sq - dt * 6);
            const idle = Math.sin(gameT * 3 + i) * 0.04,
              w = Math.sin(gameT * 38) * 0.28 * p.wob;
            p.m.rotation.z = idle + w;
            p.m.rotation.x = Math.cos(gameT * 31) * 0.12 * p.wob;
            p.m.scale.set(1 + p.sq * 0.18, 1 - p.sq * 0.2, 1 + p.sq * 0.18);
            if (p.mut) rg.material.color.setHSL((gameT * 0.35) % 1, 0.9, 0.6);
            else rg.material.color.set(p.gold ? '#ffe14a' : RCOL[p.r]);
            rg.material.opacity = 0.55 + Math.sin(gameT * 4 + i) * 0.25;
          } else rg.material.opacity = Math.max(0, rg.material.opacity - dt * 2);
          rg.visible = rg.material.opacity > 0.005; // a faded-out ring is a draw call for nothing
        }
        if (pillar.visible) {
          pillar.userData.t -= dt;
          const k = clamp(pillar.userData.t / 1.5, 0, 1);
          pillar.material.opacity = 0.07 * Math.sin(k * Math.PI);
          pillar.scale.set(0.6 + (1 - k) * 0.6, 1, 0.6 + (1 - k) * 0.6);
          if (pillar.userData.t <= 0) pillar.visible = false;
        }
      }

      // ================= baby dinos in the base =================
      // one instanced blob shadow for every baby + the buddy (instead of 16 extra shadow-map draws)
      const BLOBN = 20;
      let blobMesh;
      function buildBlobs() {
        const g = new THREE.CircleGeometry(0.6, 14);
        g.rotateX(-Math.PI / 2);
        blobMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#10200c', transparent: true, opacity: 0.24, depthWrite: false }), BLOBN);
        blobMesh.frustumCulled = false;
        blobMesh.renderOrder = 4;
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        for (let i = 0; i < BLOBN; i++) blobMesh.setMatrixAt(i, dummy.matrix);
        scene.add(blobMesh);
      }
      function blobsUpdate() {
        let n = 0;
        const put = (x, z, s) => {
          if (n >= BLOBN) return;
          dummy.position.set(x, 0.06, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          blobMesh.setMatrixAt(n++, dummy.matrix);
        };
        for (const b of BABIES) put(b.x, b.z, b.sc * (1 - Math.sin(clamp(b.hop, 0, 1) * Math.PI) * 0.35));
        if (BUD) put(BUD.x, BUD.z, BUD.sc * (1 - Math.sin(clamp(BUD.hop, 0, 1) * Math.PI) * 0.35));
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        while (n < BLOBN) blobMesh.setMatrixAt(n++, dummy.matrix);
        blobMesh.instanceMatrix.needsUpdate = true;
      }
      const noCast = (g) => g.traverse((o) => (o.castShadow = false));
      function spawnBaby(s, m, x, z, fresh) {
        const g = buildBaby(s, false, m);
        noCast(g);
        if (m && g.userData.mesh) g.userData.mesh.material = mutMat(m);
        g.position.set(x, 0, z);
        scene.add(g);
        BABIES.push({ g, s, m, x, z, tx: x + rand(-2, 2), tz: rand(8, 12), t: fresh ? 1.2 : rand(0, 2), ph: Math.random() * 6, coinT: rand(2, 5), hop: fresh ? 1 : 0, yaw: Math.PI, sc: fresh ? 0.05 : 1, val: RB[SP[s][1]] * PEN * MUT[m][1] });
      }
      function penOverflow() {
        while (S.pen.length > penSlots()) {
          let mi = 0,
            mv = 1e18;
          S.pen.forEach(([s, m], i) => {
            const v = RB[SP[s][1]] * MUT[m][1];
            if (v < mv) (mv = v), (mi = i);
          });
          const [s, m] = S.pen.splice(mi, 1)[0];
          const val = RB[SP[s][1]] * PEN * MUT[m][1] * 60 * coinMul();
          S.cash += val;
          const bi = BABIES.findIndex((b) => b.s === s && b.m === m);
          if (bi >= 0) {
            const b = BABIES.splice(bi, 1)[0];
            burst(b.x, 0.6, b.z, 14, '#ffffff', 3, 3, 0.15, 0.5);
            scene.remove(b.g);
            b.g.traverse((o) => o.isMesh && o.geometry.dispose());
          }
          toast(tr('sold', fmt(val)));
        }
      }
      function babiesUpdate(dt) {
        const cm = coinMul();
        for (const b of BABIES) {
          b.t -= dt;
          if (b.t <= 0) {
            b.tx = rand(-8.4, 8.4);
            b.tz = rand(7.4, 12.2);
            b.t = rand(2.5, 5.5);
          }
          const dx = b.tx - b.x,
            dz = b.tz - b.z,
            d = Math.hypot(dx, dz);
          let v = 0,
            face = null;
          if (d > 0.3) {
            v = 1.15;
            b.x += (dx / d) * v * dt;
            b.z += (dz / d) * v * dt;
            face = Math.atan2(dx, dz);
          }
          const hd = Math.hypot(G.x - b.x, G.z - b.z);
          if (hd < 3.2 && state === 'play') face = Math.atan2(G.x - b.x, G.z - b.z);
          if (face !== null) b.yaw += angW(face - b.yaw) * (1 - Math.exp(-dt * 8));
          b.ph += dt * (v ? 10 : 3);
          b.hop = Math.max(0, b.hop - dt * 1.4);
          b.sc = damp(b.sc, 1, 7, dt);
          const hopY = Math.sin(clamp(b.hop, 0, 1) * Math.PI) * 1.1,
            y = Math.abs(Math.sin(b.ph)) * (v ? 0.14 : 0.03) + hopY,
            sq = Math.sin(b.ph * 2) * (v ? 0.05 : 0.02);
          b.g.position.set(b.x, y, b.z);
          b.g.rotation.y = b.yaw + Math.sin(b.ph) * 0.08;
          b.g.scale.set(b.sc * (1 + sq), b.sc * (1 - sq), b.sc * (1 + sq));
          if (b.g.userData.orb) b.g.userData.orb.rotation.y += dt * 2;
          b.coinT -= dt;
          if (b.coinT <= 0) {
            b.coinT = 5;
            spawnCoin(b.x, b.z, b.val * 5 * cm);
          }
        }
        if (MUTMAT[3]) MUTMAT[3].color.setHSL((gameT * 0.25) % 1, 0.75, 0.62);
      }

      // ================= daily loop: streak, quests, golden nest, incubator, vault, raids =================
      const rate = () => ips() + (RB[S.gate] * DELIV * coinMul()) / 20; // coins per second of play, scales daily rewards
      const nice = (v) => {
        v = Math.max(10, v);
        const p = Math.pow(10, Math.floor(Math.log10(v)) - 1);
        return Math.round(v / p) * p;
      };
      function fmtT(ms) {
        const s = Math.max(0, Math.ceil(ms / 1000)),
          h = Math.floor(s / 3600),
          m = Math.floor((s % 3600) / 60);
        return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m + ':' + String(s % 60).padStart(2, '0');
      }
      const nextDayMs = () => (dayIdx() + 1) * 864e5 + new Date(now()).getTimezoneOffset() * 60000 - now();
      function stkState() {
        const d = dayIdx();
        if (S.day.l === d) return { can: false, n: S.day.n };
        return { can: true, n: S.day.l === d - 1 && S.day.n < 7 ? S.day.n : 0 };
      }
      const stkCoins = (k) => nice(STK[k][1] * rate());
      function questsFor(d) {
        let a = (d * 2654435761) >>> 0;
        const rnd = () => {
          a = (a + 0x6d2b79f5) >>> 0;
          let t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        const pool = [];
        QP.forEach((q, i) => (!q[2] || q[2]()) && pool.push(i));
        const t = [];
        while (t.length < 3 && pool.length) t.push(pool.splice((rnd() * pool.length) | 0, 1)[0]);
        return { t, g: t.map((k) => QP[k][1][(rnd() * QP[k][1].length) | 0]) };
      }
      function dailyRoll() {
        const d = dayIdx();
        if (S.q.d === d) return;
        const { t, g } = questsFor(d);
        S.q = { d, t, g, p: [0, 0, 0], c: [0, 0, 0], b: 0 };
      }
      function qAdd(key, v = 1) {
        if (!v) return;
        dailyRoll();
        S.q.t.forEach((k, i) => {
          if (QP[k][0] !== key || S.q.p[i] >= S.q.g[i]) return;
          S.q.p[i] = Math.min(S.q.g[i], S.q.p[i] + v);
          if (S.q.p[i] >= S.q.g[i]) {
            toast(tr('qDone') + ' 📜');
            SFX.chime();
          }
        });
      }
      const qReward = () => nice(40 * rate());
      function dailyBadge() {
        dailyRoll();
        return stkState().can || S.q.t.some((k, i) => S.q.p[i] >= S.q.g[i] && !S.q.c[i]);
      }
      function claimDay() {
        const st = stkState();
        if (!st.can) return 0;
        const k = st.n,
          R_ = STK[k];
        S.day.l = dayIdx();
        S.day.n = k + 1;
        let v = 0;
        if (R_[0] === 'c') {
          v = stkCoins(k);
          S.cash += v;
          cashPop();
          banner(tr('dayN', k + 1), '+' + fmt(v), '#ffe14a');
        } else {
          giftEgg(R_[1]);
          banner(tr('dayN', k + 1), tr('gift', tr('r' + R_[1])), RCOL[R_[1]]);
        }
        if (k === 6) {
          S.crown = 1;
          wearCrown();
          banner(tr('crown'), tr('crownD'), '#ffd24a');
        }
        SFX.fanfare();
        save();
        return v || 1;
      }
      function claimQuest(i) {
        dailyRoll();
        if (S.q.c[i] || S.q.p[i] < S.q.g[i]) return 0;
        S.q.c[i] = 1;
        const v = qReward();
        S.cash += v;
        cashPop();
        SFX.buy();
        funnel('buy');
        if (!S.q.b && S.q.c.every(Boolean)) {
          S.q.b = 1;
          const r = Math.min(S.gate + 1, 3);
          giftEgg(r);
          banner(tr('qAll'), tr('qBonus', tr('r' + r)), RCOL[r]);
          SFX.fanfare();
        }
        save();
        return v;
      }
      // a reward egg drops from the sky onto a free pad (hatches on the spot when every pad is busy)
      function giftEgg(r, gold, mut) {
        const m = makeEgg(r, gold);
        if (mut) m.userData.mut = true;
        const e = { m, r, gold: !!gold, mut: !!mut };
        const pi = PAD_ORDER.find((i) => !PAD[i]);
        if (pi === undefined) return doHatch(r, !!gold, 0, 3.4, true, mut);
        PAD[pi] = { res: true, t0: performance.now() };
        S.pads[pi] = r + (gold ? 10 : 0) + (mut ? 20 : 0);
        m.position.set(PADS[pi].x, 10, PADS[pi].z);
        scene.add(m);
        fly(
          m,
          [PADS[pi].x, 0.46, PADS[pi].z],
          0.9,
          0.6,
          () => {
            padEgg(pi, e);
            shake(0.15);
            burst(PADS[pi].x, 0.5, PADS[pi].z, 16, RCOL[r], 4, 4, 0.14, 0.5);
          },
          6,
          1
        );
      }
      // ---- golden nest: one zone a day hides a guaranteed-mutation egg
      let gnLive = false,
        MUTEGG = null;
      const gnZone = (d = dayIdx()) => d % (S.gate + 1);
      const mutEgg = () => {
        if (!MUTEGG) {
          MUTEGG = eggMat(6).clone();
          MUTEGG.emissive.set('#ffffff');
          MUTEGG.emissiveIntensity = 0.12;
        }
        return MUTEGG;
      };
      const RBW = ['#ff5a8a', '#ffe14a', '#7dff6a', '#5ad8ff', '#b88bff'];
      function rollMutG() {
        const q = Math.random();
        return q < 0.01 ? 4 : q < 0.08 ? 3 : q < 0.3 ? 2 : 1;
      }
      // ---- incubator: Legendary+ eggs warm up (real time, also offline); every successful steal speeds them up
      const warming = (i) => !!(PAD[i] && PAD[i].m && PAD[i].r >= 3 && S.padT[i] > now());

      // ---- nest vault: offline income waits in a chest that drops in front of the base
      const VAULT = { on: false, g: null, lid: null, x: 0, z: 0.9, y: 0, vy: 0, t: 0, open: 0, st: '', sp: 0 };
      function buildVault() {
        const g = new THREE.Group();
        rounded(() => {
          bx(g, 1.3, 0.7, 0.9, 0, 0.35, 0, '#8a5a2b', 1);
          for (const x of [-0.45, 0.45]) bx(g, 0.12, 0.74, 0.94, x, 0.35, 0, '#ffcf33', 1);
          bx(g, 0.24, 0.28, 0.1, 0, 0.5, 0.47, '#ffcf33', 1);
        });
        flatten(g, true);
        const lid = new THREE.Group();
        rounded(() => {
          bx(lid, 1.34, 0.32, 0.94, 0, 0.16, 0.45, '#9c6a35', 1);
          for (const x of [-0.45, 0.45]) bx(lid, 0.12, 0.36, 0.98, x, 0.16, 0.45, '#ffcf33', 1);
        });
        for (let i = 0; i < 7; i++) sp(lid, 0.15, 0.07, 0.15, rand(-0.42, 0.42), 0.34, rand(0.15, 0.75), '#ffc21a');
        flatten(lid, true);
        lid.position.set(0, 0.7, -0.45);
        g.add(lid);
        g.visible = false;
        scene.add(g);
        VAULT.g = g;
        VAULT.lid = lid;
      }
      function vaultUpdate(dt) {
        const V = VAULT;
        if (!V.g) return;
        if (!V.on && state === 'play' && S.vault >= 1) {
          Object.assign(V, { on: true, st: 'drop', y: 9, vy: 0, open: 0, t: 0, sp: 0 });
          V.g.visible = true;
          V.g.scale.setScalar(1);
        }
        if (!V.on) return;
        V.t += dt;
        if (V.st === 'drop') {
          V.vy -= 30 * dt;
          V.y += V.vy * dt;
          if (V.y <= 0) {
            V.y = 0;
            if (V.vy < -6) {
              V.vy = -V.vy * 0.3;
              SFX.stomp(0.9);
              shake(0.2);
              burst(V.x, 0.2, V.z, 18, '#e0d2a8', 3, 2, 0.16, 0.5, 8);
              ring(V.x, V.z, '#ffe14a', 0.6, 2.6, 0.5);
            } else {
              V.vy = 0;
              V.st = 'wait';
            }
          }
        } else if (V.st === 'wait') {
          if ((V.sp -= dt) <= 0) {
            V.sp = 0.5;
            burst(V.x + rand(-0.5, 0.5), 1.1, V.z, 3, '#ffe14a', 1.5, 2.5, 0.1, 0.6, 4);
          }
          if (state === 'play' && G.mode === 'free' && Math.hypot(G.x - V.x, G.z - V.z) < 1.7) {
            V.st = 'open';
            V.t = 0;
            const tot = S.vault;
            S.vault = 0;
            S.cash += tot; // credited at once; the fountain coins are the show (the pool may be full)
            cashPop();
            const [fx, fy] = proj(V.x, 2, V.z);
            floatTxt('+' + fmt(tot), fx, fy, '#ffe14a', true);
            for (let i = 0; i < 18; i++) {
              const c = spawnCoin(V.x, V.z, 0);
              if (c) Object.assign(c, { y: 1, vy: rand(6, 10), vx: rand(-2.6, 2.6), vz: rand(-2.6, 2.6), nm: rand(0.35, 0.6) });
            }
            banner(tr('vaultT'), tr('vaultD', fmt(tot)), '#ffe14a');
            SFX.fanfare();
            shake(0.2);
            burst(V.x, 1.2, V.z, 30, '#ffe14a', 5, 8, 0.14, 0.9, 10);
            S.coach.vault++;
            save();
          }
        } else if (V.st === 'open') {
          V.open = damp(V.open, 1, 10, dt);
          const k = clamp((V.t - 1.4) / 0.4, 0, 1);
          V.g.scale.setScalar(1 - k * k);
          if (k >= 1) {
            V.on = false;
            V.g.visible = false;
          }
        }
        V.g.position.set(V.x, V.y, V.z);
        V.lid.rotation.x = V.st === 'open' ? -1.9 * V.open : V.st === 'wait' ? -Math.abs(Math.sin(V.t * 4)) * 0.16 : 0;
      }

      // ---- raids: a masked egg bandit sneaks into the base for a Common/Rare egg; tag him to get it back + coins
      const RAID = { on: false, st: '', x: 0, z: 0, y: 0, yaw: 0, t: 0, pi: -1, p: null, side: 1, T: rand(90, 150), ph: 0, rig: null };
      function buildRaider() {
        const root = new THREE.Group();
        root.name = 'root';
        const HO = '#7a3fd8',
          SK = '#f0c08a',
          MK = '#1c1c28',
          PA = '#34395a',
          SH = '#ff5a3c';
        rounded(() => {
          const body = pivot(root, 'body', 0, 0.95, 0);
          bx(body, 0.6, 0.66, 0.4, 0, 0.22, 0, HO, 1);
          bx(body, 0.64, 0.14, 0.44, 0, -0.1, 0, PA);
          const head = pivot(body, 'head', 0, 0.58, 0);
          bx(head, 0.54, 0.5, 0.5, 0, 0.2, 0.02, SK, 1);
          bx(head, 0.58, 0.14, 0.54, 0, 0.24, 0.03, MK);
          for (const sx of [-1, 1]) bx(head, 0.11, 0.08, 0.04, sx * 0.13, 0.24, 0.3, '#ffffff');
          bx(head, 0.6, 0.16, 0.56, 0, 0.48, -0.01, HO, 1);
          bx(head, 0.6, 0.42, 0.16, 0, 0.3, -0.24, HO);
          for (const sx of [-1, 1]) {
            const a = pivot(body, sx < 0 ? 'armL' : 'armR', sx * 0.38, 0.45, 0);
            bx(a, 0.17, 0.5, 0.19, 0, -0.22, 0, HO, 1);
            bx(a, 0.15, 0.14, 0.16, 0, -0.52, 0, SK);
            const L = pivot(body, sx < 0 ? 'legL' : 'legR', sx * 0.15, -0.16, 0);
            bx(L, 0.2, 0.62, 0.22, 0, -0.3, 0, PA, 1);
            bx(L, 0.22, 0.12, 0.32, 0, -0.66, 0.05, SH);
          }
          const sack = pivot(body, 'sack', 0, 0.28, -0.3);
          bx(sack, 0.12, 0.12, 0.12, 0, 0.36, -0.1, '#8a6a3a');
          sp(sack, 0.34, 0.38, 0.28, 0, 0, -0.12, '#c9a26a', 1);
        });
        const rig = rigidSkin(root);
        rig.mesh.scale.setScalar(0.85);
        rig.mesh.visible = false;
        scene.add(rig.mesh);
        RAID.rig = rig;
      }
      function raidStart() {
        let pi = -1;
        PAD.forEach((p, i) => {
          if (p && p.m && p.r <= 1 && !p.gold && !p.mut && (pi < 0 || Math.random() < 0.5)) pi = i;
        });
        if (pi < 0) return false;
        Object.assign(RAID, { on: true, st: 'in', t: 0, pi, p: null, side: G.x > 0 ? -1 : 1, z: 9.6, y: 0 });
        RAID.x = RAID.side * 10.6;
        RAID.yaw = -RAID.side * Math.PI * 0.5;
        RAID.rig.mesh.visible = true;
        SFX.alarm();
        banner(tr('raid'), tr('raidD'), '#ff5a5a');
        return true;
      }
      function raidCaught() {
        const R_ = RAID;
        R_.st = 'hit';
        R_.t = 0;
        const v = nice(30 * rate());
        S.cash += v;
        S.raids++;
        qAdd('q7');
        cashPop();
        SFX.snap();
        SFX.boing();
        shake(0.25);
        G.flash = 0.15;
        burst(R_.x, 1.4, R_.z, 24, '#ffe14a', 5, 6, 0.14, 0.6);
        ring(R_.x, R_.z, '#ffe14a', 0.5, 2.6, 0.45);
        const [sx, sy] = proj(R_.x, 2.4, R_.z);
        floatTxt(tr('raidC', fmt(v)), sx, sy - 20, '#ffe14a', true);
        if (R_.p) {
          const p = R_.p,
            pi = R_.pi;
          R_.p = null;
          fly(
            p.m,
            [PADS[pi].x, 0.46, PADS[pi].z],
            0.5,
            1.8,
            () => {
              PAD[pi] = p;
              p.m.scale.setScalar(1);
              p.m.rotation.set(0, 0, 0);
              ring(PADS[pi].x, PADS[pi].z, RCOL[p.r], 0.5, 2, 0.4);
            },
            6,
            1
          );
        }
        save();
      }
      function raidEnd(stole) {
        const R_ = RAID;
        if (stole && R_.p) {
          const p = R_.p;
          scene.remove(p.m);
          p.tex.dispose();
          p.mat.dispose();
          PAD[R_.pi] = null;
          S.pads[R_.pi] = -1;
          S.padT[R_.pi] = 0;
          toast(tr('raidL'));
          SFX.no();
        }
        burst(R_.x, 1.2, R_.z, 12, '#b88bff', 3, 4, 0.14, 0.5);
        R_.p = null;
        R_.on = false;
        R_.st = '';
        R_.rig.mesh.visible = false;
        save();
      }
      const raidLive = () => RAID.on && (RAID.st === 'in' || RAID.st === 'grab' || RAID.st === 'out');
      function raidUpdate(dt) {
        const R_ = RAID;
        if (!R_.rig) return;
        if (!R_.on) {
          if (state !== 'play' || S.hatched < 5 || G.mode !== 'free' || anyChase() || G.z < -16) return;
          R_.T -= dt;
          if (R_.T <= 0) R_.T = raidStart() ? rand(90, 150) : 12;
          return;
        }
        R_.t += dt;
        let tx = R_.x,
          tz = R_.z,
          v = 0;
        const ex = R_.side * 10.6,
          ez = 9.6;
        if (R_.st === 'in') {
          const p = PAD[R_.pi];
          if (!p || !p.m) R_.st = 'flee';
          else {
            tx = PADS[R_.pi].x + R_.side * 0.3;
            tz = PADS[R_.pi].z + 1.1;
            v = 4.4;
            if (Math.hypot(tx - R_.x, tz - R_.z) < 0.35) {
              R_.st = 'grab';
              R_.t = 0;
            }
          }
        } else if (R_.st === 'grab') {
          R_.yaw += angW(Math.atan2(PADS[R_.pi].x - R_.x, PADS[R_.pi].z - R_.z) - R_.yaw) * (1 - Math.exp(-dt * 12));
          if (R_.t > 0.35 && !R_.p) {
            const p = PAD[R_.pi];
            if (p && p.m) {
              R_.p = p;
              PAD[R_.pi] = { res: true, t0: performance.now() };
              SFX.pop(2);
              const [sx, sy] = proj(R_.x, 2.4, R_.z);
              floatTxt('!!', sx, sy, '#ff5a5a', true);
            } else R_.st = 'flee';
          }
          if (R_.t > 0.7 && R_.st === 'grab') {
            R_.st = 'out';
            R_.t = 0;
          }
        } else if (R_.st === 'out' || R_.st === 'flee') {
          tx = ex;
          tz = ez;
          v = R_.st === 'out' ? 3.9 : 5.2;
          if (Math.hypot(ex - R_.x, ez - R_.z) < 0.4) return raidEnd(R_.st === 'out');
        } else if (R_.st === 'hit' && R_.t > 0.9) {
          R_.st = 'flee';
          R_.t = 0;
        }
        if (v) {
          const dx = tx - R_.x,
            dz = tz - R_.z,
            d = Math.hypot(dx, dz);
          if (d > 0.01) {
            const k = Math.min(1, (v * dt) / d);
            R_.x += dx * k;
            R_.z += dz * k;
            R_.yaw += angW(Math.atan2(dx, dz) - R_.yaw) * (1 - Math.exp(-dt * 12));
          }
        }
        // hop over the side fence
        const ax = Math.abs(R_.x);
        R_.y = ax > 9 ? Math.max(0, 1 - ((ax - 9.8) / 0.8) ** 2) * 1.3 : 0;
        if (raidLive() && state === 'play' && G.mode === 'free' && Math.hypot(G.x - R_.x, G.z - R_.z) < 1.3) raidCaught();
        // procedural run
        const B = R_.rig.B,
          run = v > 0 ? 1 : 0.15;
        R_.ph += dt * (v ? 14 : 4);
        const s = Math.sin(R_.ph);
        B.legL.rotation.x = s * 0.9 * run;
        B.legR.rotation.x = -s * 0.9 * run;
        B.armL.rotation.x = R_.st === 'grab' ? -1.3 : -s * 0.8 * run;
        B.armR.rotation.x = R_.st === 'grab' ? -1.3 : s * 0.8 * run;
        B.body.position.y = 0.95 + Math.abs(Math.cos(R_.ph)) * 0.08 * run;
        B.body.rotation.x = v ? 0.2 : 0;
        B.head.rotation.y = R_.st === 'hit' ? 0 : Math.sin(R_.ph * 0.5) * 0.25;
        B.sack.rotation.x = Math.sin(R_.ph * 2) * 0.15;
        const m = R_.rig.mesh,
          hk = R_.st === 'hit' ? clamp(R_.t / 0.9, 0, 1) : 0;
        m.position.set(R_.x, R_.y + Math.sin(hk * Math.PI) * 0.8, R_.z);
        m.rotation.set(0, R_.yaw + hk * Math.PI * 4, Math.sin(hk * Math.PI) * 0.6);
        if (R_.p) {
          R_.p.m.position.set(R_.x - Math.sin(R_.yaw) * 0.45, R_.y + 1.55, R_.z - Math.cos(R_.yaw) * 0.45);
          R_.p.m.scale.setScalar(0.7);
        }
      }

      // ---- royal crown (7-day streak) on the hero's head bone
      const CROWN_Y = 0.36;
      function wearCrown() {
        if (!HERO || HERO.crownM || !S.crown) return;
        const c = new THREE.Group();
        cy(c, 0.19, 0.1, 0, 0, 0, '#ffcf33', 1);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          cn(c, 0.05, 0.15, Math.sin(a) * 0.16, 0.12, Math.cos(a) * 0.16, '#ffcf33');
          sp(c, 0.035, 0.035, 0.035, Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2, i % 2 ? '#ff3b5c' : '#3fa9f5');
        }
        flatten(c, false);
        const hb = HERO.head;
        hb.updateWorldMatrix(true, false);
        const ws = new THREE.Vector3();
        hb.getWorldScale(ws);
        c.scale.setScalar(1 / ws.x);
        c.position.set(0, CROWN_Y / ws.y, 0);
        hb.add(c);
        c.traverse((m) => m.isMesh && (m.renderOrder = 2));
        HERO.crownM = c;
      }

      // ================= rebirth (needs Frozen): coins x2 forever, keeps the 3 best dinos + the whole Index =================
      const rebCost = () => Math.round(1.5e6 * Math.pow(15, S.reb));
      const rebNew = () => S.reb === 0 && S.gate >= 3 && S.cash >= rebCost();
      let rebArm = 0;
      function doRebirth() {
        funnel('rebirth');
        if (S.gate < 3 || S.cash < rebCost()) return false;
        // eggs in the bag go straight back to their nests, every mama goes back to sleep
        for (const e of G.carry) {
          cancelFlight(e.m);
          if (e.m.parent) e.m.parent.remove(e.m);
          const Z = ZN[e.zone],
            used = new Set(Z.eggs.map((q) => q.slot));
          let slot = 0;
          while (used.has(slot)) slot++;
          addNestEgg(Z, e.m, slot, true);
        }
        G.carry.length = 0;
        S.reb++;
        S.cash = 0;
        S.up = [0, 0, 0, 0];
        S.gate = 0;
        for (const g of GATES) {
          g.open = g.tgt = g.v = g.hold = 0;
          g.L[0].rotation.y = g.L[1].rotation.y = 0;
        }
        physDoors();
        for (const q of GD) q.tele.bite.visible = false;
        for (const Z of ZN) startVisit(Z, Z.i ? 0 : chooseSit(Z), true);
        Object.assign(G, { x: 0, z: 3.4, pz: 3.4, vx: 0, vz: 0, yaw: Math.PI, mode: 'free', dash: 0, stun: 0, inv: 1.5 });
        // keep the 3 most valuable dinos in the pen
        const val = ([s, m]) => RB[SP[s][1]] * MUT[m][1];
        S.pen = S.pen.slice().sort((a, b) => val(b) - val(a)).slice(0, 3);
        for (const b of BABIES) {
          scene.remove(b.g);
          b.g.traverse((o) => o.isMesh && o.geometry.dispose());
        }
        BABIES.length = 0;
        S.pen.forEach(([s, m]) => spawnBaby(s, m, rand(-6, 6), rand(8, 12), true));
        const mul = Math.pow(2, S.reb);
        banner(tr('rebDone'), tr('rebKeep', fmt(mul)), '#ffd24a');
        SFX.fanfare();
        setTimeout(() => SFX.fanfare(), 350);
        G.flash = 0.6;
        G.sl = 0.8;
        shake(0.5);
        slowmo(0.5, 0.6);
        for (let i = 0; i < 4; i++) burst(G.x, 1.4, G.z, 26, ['#ffe14a', '#ff5a8a', '#5ad8ff', '#7dff6a'][i], 6, 8, 0.14, 1.1, 10);
        ring(G.x, G.z, '#ffe14a', 0.6, 6, 0.8);
        celebrate();
        save();
        return true;
      }

      // ================= buddy: one baby dino runs with you (+speed by rarity) =================
      let BUD = null;
      const budPerk = () => (S.bud >= 0 ? 4 + 4 * SP[S.bud][1] : 0);
      const bestMut = (s) => {
        const b = S.mm[s] || 0;
        for (let k = 4; k >= 1; k--) if (b & (1 << k)) return k;
        return 0;
      };
      function bestBud() {
        for (let i = SP.length - 1; i >= 0; i--) if (S.own[i]) return i; // lowest owned cell in the gallery = rarest
        return -1;
      }
      function setBuddy(s, announce) {
        if (BUD) {
          scene.remove(BUD.g);
          BUD.g.traverse((o) => o.isMesh && o.geometry.dispose());
          BUD = null;
        }
        S.bud = s >= 0 && S.own[s] ? s : -1;
        if (S.bud < 0) return;
        const m = bestMut(s),
          g = buildBaby(s, false, m);
        noCast(g);
        if (m && g.userData.mesh) g.userData.mesh.material = mutMat(m);
        scene.add(g);
        BUD = { g, s, x: G.x - 1.2, z: G.z + 1.2, yaw: G.yaw, ph: 0, hop: announce ? 1 : 0, sc: announce ? 0.05 : 0.8 };
        if (announce) {
          banner(tr('budSet', spn(s)), '+' + budPerk() + '%', RCOL[SP[s][1]]);
          SFX.fanfare();
          burst(G.x, 1, G.z, 16, RCOL[SP[s][1]], 4, 5, 0.13, 0.6);
        }
        save();
      }
      function buddyUpdate(dt) {
        if (!BUD) {
          if (S.bud < 0 && S.hatched >= 3 && state === 'play' && G.mode === 'free') {
            const best = bestBud();
            if (best >= 0) setBuddy(best, true);
          }
          return;
        }
        const B_ = BUD,
          tx = G.x - Math.sin(G.yaw) * 1.4 + Math.cos(G.yaw) * 0.7,
          tz = G.z - Math.cos(G.yaw) * 1.4 - Math.sin(G.yaw) * 0.7,
          dx = tx - B_.x,
          dz = tz - B_.z,
          d = Math.hypot(dx, dz);
        if (d > 25) {
          B_.x = tx;
          B_.z = tz;
        } else {
          const k = 1 - Math.exp(-dt * (d > 5 ? 9 : 5));
          B_.x += dx * k;
          B_.z += dz * k;
        }
        const run = d > 0.35;
        if (run) B_.yaw += angW(Math.atan2(dx, dz) - B_.yaw) * (1 - Math.exp(-dt * 10));
        B_.ph += dt * (run ? 14 : 3);
        B_.hop = Math.max(0, B_.hop - dt * 1.4);
        B_.sc = damp(B_.sc, 0.8, 7, dt);
        B_.g.position.set(B_.x, Math.abs(Math.sin(B_.ph)) * (run ? 0.22 : 0.04) + Math.sin(clamp(B_.hop, 0, 1) * Math.PI) * 1.1, B_.z);
        B_.g.rotation.y = B_.yaw + Math.sin(B_.ph) * 0.08;
        B_.g.scale.setScalar(B_.sc);
      }

      // ================= coins =================
      let coinChain = 0,
        coinChainT = 0,
        coinAcc = 0,
        coinAccT = 0,
        cashPopT = 0;
      function cashPop() {
        cashPopT = 0.18;
      }
      function coinsUpdate(dt) {
        const mag2 = 2.6 * 2.6;
        let hi = -1;
        for (let i = 0; i < COINN; i++) {
          const c = COINS[i];
          if (!c.on) continue;
          hi = i;
          if (c.st === 'g') {
            c.vy -= 16 * dt;
            c.y += c.vy * dt;
            c.x += c.vx * dt;
            c.z += c.vz * dt;
            if (c.y < 0.32) {
              c.y = 0.32;
              c.vy = Math.abs(c.vy) > 1.2 ? -c.vy * 0.4 : 0;
              c.vx *= 0.6;
              c.vz *= 0.6;
            }
            if (c.nm > 0) c.nm -= dt;
            else if (state === 'play' && G.mode === 'free' && (c.x - G.x) ** 2 + (c.z - G.z) ** 2 < mag2) {
              c.st = 'f';
              c.t = 0;
              c.fx = c.x;
              c.fy = c.y;
              c.fz = c.z;
            }
          } else {
            c.t += dt * 4.5;
            const k = Math.min(1, c.t);
            c.x = lerp(c.fx, G.x, k);
            c.z = lerp(c.fz, G.z, k);
            c.y = lerp(c.fy, 1.4, k) + Math.sin(k * Math.PI) * 0.9;
            if (k >= 1) {
              c.on = false;
              S.cash += c.v;
              coinAcc += c.v;
              coinChain++;
              coinChainT = 0.55;
              SFX.coin(coinChain);
              S.coach.coin++;
              qAdd('q6');
            }
          }
          dummy.position.set(c.x, c.y + (c.st === 'g' ? Math.sin(gameT * 3 + c.ph) * 0.08 : 0), c.z);
          dummy.rotation.set(0, gameT * 3 + c.ph, 0);
          dummy.scale.setScalar(c.on ? 1 : 0);
          dummy.updateMatrix();
          coinMesh.setMatrixAt(i, dummy.matrix);
        }
        coinMesh.instanceMatrix.needsUpdate = true;
        coinMesh.count = hi + 1;
        coinMesh.visible = hi >= 0;
        coinChainT -= dt;
        if (coinChainT <= 0) coinChain = 0;
        coinAccT -= dt;
        if (coinAcc > 0 && coinAccT <= 0) {
          const [sx, sy] = heroScr(2.6);
          floatTxt('+' + fmt(Math.max(1, Math.round(coinAcc))), sx + rand(-24, 24), sy, '#ffe14a');
          coinAcc = 0;
          coinAccT = 0.35;
          cashPop();
        }
      }

      // ================= egg rain =================
      let rainChain = 0;
      function rainUpdate(dt) {
        for (const Z of ZN) {
          const V = Z.vis;
          if (V.rainT <= 0) continue;
          V.rainT -= dt;
          V.rainSpawn -= dt;
          if (V.rainSpawn > 0) continue;
          V.rainSpawn = 0.33;
          const q = RAIN.find((r) => !r.on);
          if (!q) continue;
          let x,
            z,
            k = 0;
          do {
            const a = Math.random() * 6.283,
              rr = rand(1.5, 6.8);
            x = Z.nest.x + Math.cos(a) * rr;
            z = Z.nest.z + Math.sin(a) * rr;
          } while (++k < 8 && GD.some((g) => g.zone === Z.i && Math.hypot(x - g.x, z - g.z) < 3.2));
          Object.assign(q, { on: true, x: clamp(x, -9, 9), z, y: 11, vy: 0, life: 6.5, b: 0, v: RB[Z.i] * 1.5 });
        }
        let hi = -1;
        for (let i = 0; i < RAINN; i++) {
          const q = RAIN[i];
          if (q.on) {
            hi = i;
            q.vy -= 20 * dt;
            q.y += q.vy * dt;
            if (q.y < 0) {
              q.y = 0;
              if (q.vy < -4) {
                if (q.b++ === 0) {
                  SFX.plink();
                  ring(q.x, q.z, '#ffe14a', 0.3, 1.2, 0.35, 0.6);
                }
                q.vy = -q.vy * 0.35;
              } else q.vy = 0;
            }
            q.life -= dt;
            if (state === 'play' && G.mode === 'free' && (q.x - G.x) ** 2 + (q.z - G.z) ** 2 < 1.25 && q.y < 2) {
              q.on = false;
              const v = (q.v || RB[0] * 1.5) * coinMul();
              S.cash += v;
              coinAcc += v;
              rainChain++;
              qAdd('q8');
              SFX.coin(rainChain);
              coinChainT = 0.6;
              burst(q.x, 0.6, q.z, 10, '#ffe14a', 3.5, 4, 0.12, 0.5);
            }
            if (q.life <= 0) q.on = false;
          }
          const s = q.on ? Math.min(1, q.life / 0.4) * 0.6 : 0;
          dummy.position.set(q.x || 0, q.y || 0, q.z || 0);
          dummy.rotation.set(0, gameT * 2 + i, Math.sin(gameT * 5 + i) * 0.2);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          rainMesh.setMatrixAt(i, dummy.matrix);
        }
        rainMesh.instanceMatrix.needsUpdate = true;
        rainMesh.count = hi + 1;
        rainMesh.visible = hi >= 0;
        if (coinChainT <= 0) rainChain = 0;
      }

      // ================= situations per zone (visit deck: never the same twice in a row) =================
      // 0 sleep · 1 patrol · 2 feeding · 3 egg rain (+ golden egg modifier)
      function home(q, sit) {
        const Z = ZN[q.zone];
        if (sit === 1) {
          const a = Math.PI + q.k * Math.PI;
          return { x: Z.nest.x + Math.sin(a) * q.T.pR, z: Z.nest.z + Math.cos(a) * q.T.pR, yaw: a + Math.PI / 2 };
        }
        if (sit === 2) return { x: Z.meat.x + (q.k ? -1.8 : 1.8) + (q.type === 'rex' ? 0.6 : q.type === 'ankylo' ? 0.9 : 0), z: Z.meat.z + 0.2, yaw: q.k ? Math.PI / 2 : -Math.PI / 2 };
        return Z.sleep[q.k] || Z.sleep[0];
      }
      function chooseSit(Z) {
        const n = S.zv[Z.i] + 1;
        if (Z.i === 0 && n <= 3) return [0, 1, 3][n - 1];
        if (Z.i > 0 && n <= 1) return 0;
        const pool = [0, 0, 1, 1, 2, 2, 3].filter((s) => s !== S.zl[Z.i]);
        return pool[(Math.random() * pool.length) | 0];
      }
      const heroNear = (Z) => zoneOf(G.z) === Z.i && (Z.i > 0 || G.z < SAFE_Z);
      // which mama guards this visit: the alternate one shows up after the zone's onboarding (the first meeting is guaranteed)
      function altFor(Z) {
        if (Z.vis.forceAlt !== undefined) {
          const a = Z.vis.forceAlt;
          delete Z.vis.forceAlt;
          return a;
        }
        if (Z.i === 0) return S.zv[0] >= 6 && (!S.coach.mT || Math.random() < 0.4) ? 1 : 0;
        if (Z.i === 1) return S.zv[1] >= 3 && (!S.coach.mB || Math.random() < 0.4) ? 1 : 0;
        return 0;
      }
      function startVisit(Z, sit, initial) {
        if (!initial || Z.i <= S.gate) {
          S.visits++;
          S.zv[Z.i]++;
        }
        S.zl[Z.i] = sit;
        const V = Z.vis;
        V.sit = sit;
        V.first = S.zv[Z.i] === 1;
        V.woke = false;
        V.emptyT = 0;
        V.tipShown = false;
        V.gold = S.zv[Z.i] > (Z.i ? 1 : 3) && sit !== 3 && Math.random() < 0.12;
        Z.noise = 0;
        Z.sus = 0;
        const pa = V.alt || 0;
        V.alt = initial ? pa : altFor(Z);
        for (const q of GD) {
          if (q.zone !== Z.i) continue;
          if (!q.alt !== !V.alt) {
            // this visit the other mama guards the nest: park this one off the map, hidden
            if (q.st !== 'away' && !initial && heroNear(Z)) burst(q.x, 1, q.z, 18, '#e8d8b0', 4, 3, 0.3, 0.8);
            q.st = 'away';
            q.x = 40 + q.k * 6;
            q.z = Z.nest.z;
            q.rig.g.visible = false;
            Object.values(q.tele).forEach((m) => (m.visible = false));
            continue;
          }
          const h = home(q, sit);
          if (q.st === 'away') {
            // she arrives home (teleport while unseen; a dust puff if you are watching)
            q.x = h.x;
            q.z = h.z;
            q.yaw = h.yaw;
            q.y = 0;
            if (heroNear(Z)) burst(h.x, 1, h.z, 18, '#e8d8b0', 4, 3, 0.3, 0.8);
          }
          q.st = sit === 1 ? 'patrol' : sit === 2 ? 'feed' : 'sleep';
          q.t = 0;
          q.pend = 0;
          q.pa = Math.PI + q.k * Math.PI;
          if (initial) {
            q.x = h.x;
            q.z = h.z;
            q.y = q.type === 'ptero' && sit === 1 ? q.T.alt : 0;
            q.yaw = h.yaw;
            q.rig.A.sleep = q.st === 'sleep' ? 1 : 0;
          }
        }
        refillNest(Z);
        if (sit === 3) {
          V.rainT = 10;
          V.rainSpawn = 0.3;
        }
        if (!initial && heroNear(Z)) {
          banner(tr('s' + sit), tr('s' + sit + 'd'), sit === 3 ? '#ffe14a' : '#ffffff');
          if (V.gold) banner(tr('gold'), '', '#ffe14a');
        }
        if (Z.lucky && !initial && state === 'play') banner(tr('lucky'), tr('luckyD'), RCOL[1]);
        setTOD(Math.floor(S.visits / 5) % 3);
        save();
      }
      // how well each calm state hears running feet (sleeping = best ears, a patrol is busy looking)
      const HEAR = { sleep: 1, feed: 0.85, patrol: 0.8, home: 0.7, return: 0.7 };
      function zoneNoise(Z, dt) {
        // every calm guardian hears running feet (one shared meter per zone); sneaking (walk) is silent
        let d = 1e9,
          w = 0,
          sl = false;
        for (const q of GD)
          if (q.zone === Z.i && HEAR[q.st]) {
            const dd = Math.hypot(G.x - q.x, G.z - q.z);
            if (dd < d) (d = dd), (w = HEAR[q.st]), (sl = q.st === 'sleep');
          }
        Z.hearT = Math.max(0, (Z.hearT || 0) - dt);
        if (d > 1e8) return (Z.noise = 0);
        const hs = Math.hypot(G.vx, G.vz),
          loud = hs > heroSpeed() * 0.55; // real running pace: sneaking (48%) and letting go of the stick stay silent
        const cave = Z.i === 4,
          nr = (cave ? 11 : 7.5) * (sl ? 1 : 0.9); // the cave echoes: she hears you from further away
        if (Z.vis.rainT <= 0 && state === 'play' && G.mode === 'free' && d < nr && loud) {
          Z.noise += dt * 0.6 * w * (1.25 - d / nr) * (TODN === 2 ? 0.75 : 1);
          Z.hearT = 0.25;
          if (Z.noise > 0.22 && S.coach.snk < 2 && !Z.vis.woke) {
            S.coach.snk++;
            toast(tr('cLoud'));
            $('joy').classList.add('hint');
            setTimeout(() => $('joy').classList.remove('hint'), 3500);
          }
        }
        if (Z.noise > 0.5 && !Z.sus) {
          Z.sus = 1; // "huh?": she stirs and turns toward the noise
          if (AC) nt(sfxBus, 260, 0.35, 'triangle', 0.08, T0(), 420);
          if (S.coach.sus < 1 && state === 'play') {
            S.coach.sus++;
            toast(tr('cSus'));
          }
        } else if (Z.noise < 0.3) Z.sus = 0;
        if (cave && state === 'play' && G.mode === 'free')
          for (const c of CRYS) {
            c.cool -= dt;
            if (c.cool > 0 || !loud || Math.hypot(G.x - c.x, G.z - c.z) > 1.7) continue;
            c.cool = 1.6;
            CRYS.rung = (CRYS.rung || 0) + 1;
            Z.noise += 0.34;
            SFX.chime();
            ring(c.x, c.z, '#7ff3ff', 0.4, 2.4, 0.5);
            const [sx, sy] = proj(c.x, 2, c.z);
            floatTxt('🎵', sx, sy, '#7ff3ff', true);
          }
        Z.noise = Math.max(0, Z.noise - dt * 0.16);
        if (Z.noise >= 1) wakeZone(Z, sl ? 'noise' : 'heard');
      }
      function visitUpdate(dt) {
        for (const Z of ZN) {
          if (Z.i > S.gate) continue;
          const mine = GD.filter((q) => q.zone === Z.i && q.st !== 'away'),
            V = Z.vis;
          zoneNoise(Z, dt);
          // nest emptied while nobody noticed: once the player has left the zone, the guardians move on to a new situation
          const away = Z.i === 0 ? G.z > SAFE_Z : G.z > Z.gz;
          if (!Z.eggs.length && mine.every((q) => q.st === 'sleep' || q.st === 'patrol' || q.st === 'feed') && V.rainT <= 0 && away && !G.carry.some((e) => e.fly)) {
            V.emptyT += dt;
            if (V.emptyT > 1.2) {
              V.emptyT = 0;
              V.next = chooseSit(Z);
              mine.forEach((q) => ((q.st = 'return'), (q.t = 0)));
            }
          } else V.emptyT = 0;
          if (mine.every((q) => q.st === 'home')) startVisit(Z, V.next, false);
          if (Z.i === 0 && V.sit === 0 && mine[0].st === 'sleep' && S.zv[0] > 3 && S.coach.tip < 2 && state === 'play' && Math.hypot(G.x - Z.nest.x, G.z - Z.nest.z) < 12 && !V.tipShown) {
            V.tipShown = true;
            S.coach.tip++;
            toast(tr('cTiptoe'));
          }
        }
        // first visit of a new zone: introduce its guardian
        const zi = zoneOf(G.z);
        if (state === 'play' && zi <= 1 && ZN[zi].vis.alt && (zi > 0 ? G.z < ZN[zi].gz - 2 : G.z < SAFE_Z - 1.5) && !S.coach[zi ? 'mB' : 'mT']) {
          S.coach[zi ? 'mB' : 'mT'] = 1;
          banner(tr(zi ? 'g7' : 'g6'), tr(zi ? 'gd7' : 'gd6'), '#ff9a3c');
          save();
        }
        if (state === 'play' && zi > 0 && !(S.seen & (1 << zi)) && G.z < ZN[zi].gz - 2) {
          S.seen |= 1 << zi;
          banner(tr('g' + zi), tr('gd' + zi), zi === 1 ? '#7dff6a' : '#ff9a3c');
          save();
        }
      }

      // ================= time of day (visual variety every few visits) =================
      const TODS = [
        { top: '#3f9cff', bot: '#d4efff', hc: '#d6f0ff', hg: '#5f8a38', hi: 1.05, sc: '#fff0d2', si: 2.5, ei: 0.35 },
        { top: '#ff8f5e', bot: '#ffd9a8', hc: '#ffdcb8', hg: '#6a6a38', hi: 0.9, sc: '#ffbe7a', si: 2.1, ei: 0.32 },
        { top: '#0b1540', bot: '#2c4580', hc: '#6c82f0', hg: '#18203a', hi: 0.4, sc: '#8fa6ff', si: 0.55, ei: 0.2 },
      ];
      let TODN = 0,
        todK = 1,
        todFrom = null,
        todTo = null;
      const _tc = {};
      function setTOD(n) {
        if (n === TODN && todTo) return;
        TODN = n;
        if (!_tc.a) ['a', 'b', 'c', 'd', 'e'].forEach((k) => (_tc[k] = new THREE.Color()));
        todFrom = { top: sky.material.uniforms.top.value.clone(), bot: sky.material.uniforms.bot.value.clone(), hc: hemi.color.clone(), hg: hemi.groundColor.clone(), hi: hemi.intensity, sc: sun.color.clone(), si: sun.intensity, ei: scene.environmentIntensity };
        todTo = TODS[n];
        todK = 0;
      }
      function todUpdate(dt) {
        if (!todTo || todK >= 1) return;
        todK = Math.min(1, todK + dt / 3);
        const k = todK * todK * (3 - 2 * todK),
          F = todFrom,
          T = todTo;
        sky.material.uniforms.top.value.copy(F.top).lerp(_tc.a.set(T.top), k);
        sky.material.uniforms.bot.value.copy(F.bot).lerp(_tc.b.set(T.bot), k);
        hemi.color.copy(F.hc).lerp(_tc.c.set(T.hc), k);
        hemi.groundColor.copy(F.hg).lerp(_tc.d.set(T.hg), k);
        sun.color.copy(F.sc).lerp(_tc.e.set(T.sc), k);
        hemi.intensity = lerp(F.hi, T.hi, k);
        sun.intensity = lerp(F.si, T.si, k);
        scene.environmentIntensity = lerp(F.ei, T.ei, k);
      }

      // ================= guardian AI =================
      const gSpeed = (q) => {
        let v = (q.forcedZone ? q.T.vF : q.T.v) * CFG().rex * guardScale(S.steals, S.fails, CFG().assist);
        if (G.carry.some((e) => e.gold)) v *= 1.15;
        return v;
      };
      function wakeZone(Z, why) {
        let n = 0,
          first = null;
        for (const q of GD) {
          if (q.zone !== Z.i || !CALM.has(q.st)) continue;
          q.st = 'alert';
          q.t = -0.18 * n++;
          q.pend = 0;
          first = first || q;
        }
        if (!first) return;
        Z.vis.woke = true;
        Z.vis.rainT = 0;
        Z.vis.roared = 0;
        Z.vis.counted = 0;
        SFX.spot();
        const [sx, sy] = proj(first.x, first.T.head + 0.8, first.z);
        floatTxt(why === 'seen' ? tr('seen') : why === 'heard' ? tr('heard') : tr('wake'), sx, sy, '#ff5a5a', true);
        Z.noise = 0;
        Z.sus = 0;
      }
      function giveUp(q) {
        if (!CHASING.has(q.st)) return;
        if (q.tele.howl) q.tele.howl.visible = false;
        q.st = 'giveup';
        q.t = 0;
        q.gr = 0;
        q.tele.bite.visible = false;
      }
      const mineCarried = (q) => G.carry.some((e) => e.zone === q.zone);
      function startAttack(q) {
        q.st = 'bite';
        q.t = 0;
        q.hit = 0;
        q.bites++;
        q.forced = S.zc[q.zone] <= (q.zone ? 2 : 3) || !mineCarried(q) || (q.type === 'trike' && S.coach.fT < 2); // a mama only really bites the thief of HER eggs; others get a scare
        if (q.type === 'trike') S.coach.fT++;
        G.dodged = false;
        const b = q.tele.bite;
        b.visible = true;
        if (q.type !== 'ankylo' && q.type !== 'trike') b.scale.setScalar(q.T.reach);
        if (AC) nt(sfxBus, q.type === 'raptor' ? 520 : 220, q.T.tel, 'sawtooth', 0.06, T0(), q.type === 'raptor' ? 1100 : 520);
        if (S.coach.dash < 4 || (q.forced && mineCarried(q))) slowmo(0.55, q.T.tel + 0.05);
        S.coach.dash++;
      }
      function inReach(q) {
        const hx = G.x - q.x,
          hz = G.z - q.z,
          d = Math.hypot(hx, hz);
        if (q.type === 'ankylo') return { f: d, hit: d < q.T.reach + 0.2 };
        const s = Math.sin(q.yaw),
          c = Math.cos(q.yaw),
          f = hx * s + hz * c,
          l = hx * c - hz * s;
        return { f, hit: (f > -0.4 && f < q.T.reach && Math.abs(Math.atan2(l, Math.max(0.01, f))) < q.T.cone) || d < q.T.body + 0.3 };
      }
      function clutch() {
        SFX.clutch();
        slowmo(0.4, 0.35);
        G.flash = 0.35;
        G.sl = 0.6;
        const [sx, sy] = heroScr();
        floatTxt(tr('clutch'), sx, sy - 30, '#7ff3ff', true);
        qAdd('q4');
        const b = RB[zoneOf(G.z)] * 2 * coinMul();
        S.cash += b;
        coinAcc += b;
      }
      function caught(by) {
        G.mode = 'caught';
        S.fails++;
        funnel('caught');
        G.respT = 1.3;
        G.vx = G.vz = 0;
        G.dash = 0;
        G.stun = 0;
        SFX.caught();
        shake(0.8);
        G.flash = 0.2;
        const [sx, sy] = heroScr();
        floatTxt(tr('caught'), sx, sy - 30, '#ff5a5a', true);
        const ds = SAFE_Z - G.z;
        if (ds < 9 && G.carry.length) setTimeout(() => toast(tr('soClose', Math.max(1, Math.round(ds)))), 450);
        const used = ZN.map((Z) => new Set(Z.eggs.map((q) => q.slot)));
        G.carry.forEach((e, k) => {
          const m = e.m,
            Z = ZN[e.zone];
          cancelFlight(m);
          e.fly = false;
          m.getWorldPosition(tmpV);
          if (m.parent) m.parent.remove(m);
          scene.add(m);
          m.position.copy(tmpV);
          let slot = 0;
          while (used[Z.i].has(slot)) slot++;
          used[Z.i].add(slot);
          const [ox, oz] = NSLOT[slot % NSLOT.length];
          fly(m, [Z.nest.x + ox, 0.12, Z.nest.z + oz], 0.7 + k * 0.1, 4, () => addNestEgg(Z, m, slot, false), 9, 1);
        });
        G.carry.length = 0;
        for (const q of GD) {
          if (q === by) {
            q.st = 'win';
            q.t = 0;
            q.gr = 0;
            q.tele.bite.visible = false;
          } else giveUp(q);
        }
      }
      function respawn() {
        G.mode = 'free';
        G.x = 0;
        G.z = G.pz = 3.4;
        G.vx = G.vz = 0;
        G.yaw = Math.PI;
        CAM.yaw = Math.PI;
        G.inv = 1.2;
        SFX.respawn();
        ring(G.x, G.z, '#ffffff', 0.4, 2.6, 0.5);
        burst(G.x, 1.2, G.z, 20, '#fff6b0', 4, 5, 0.12, 0.6);
      }
      // lava cracks: the volcano floor erupts ahead of a fleeing thief (telegraphed), a hit makes you stumble
      function spawnCrack(x, z) {
        const c = CRACKS.find((q) => q.st === 'off');
        if (!c) return;
        c.st = 'warn';
        c.t = 0;
        c.x = clamp(x, -9, 9);
        c.z = clamp(z, ZN[2].top + 1, ZN[2].gz - 0.5);
        c.m.position.set(c.x, 0.08, c.z);
        c.m.visible = true;
        if (AC) nt(sfxBus, 90, 0.5, 'sawtooth', 0.05, T0(), 160);
      }
      function cracksUpdate(dt) {
        for (const c of CRACKS) {
          if (c.st !== 'warn') continue;
          c.t += dt;
          c.m.material.opacity = 0.25 + Math.abs(Math.sin(c.t * 18)) * 0.35 * Math.min(1, c.t * 2);
          c.m.scale.setScalar(0.7 + Math.min(1, c.t / 0.85) * 0.3);
          if (c.t >= 0.85) {
            c.st = 'off';
            c.m.visible = false;
            burst(c.x, 0.3, c.z, 22, '#ff5a1a', 4, 9, 0.18, 0.8, 14);
            burst(c.x, 0.3, c.z, 12, '#ffd23f', 3, 7, 0.12, 0.6, 14);
            ring(c.x, c.z, '#ff7a2e', 0.5, 2.4, 0.4);
            const d = Math.hypot(G.x - c.x, G.z - c.z);
            SFX.stomp(clamp(1 - d / 18, 0.2, 1));
            if (d < 9) shake(0.12);
            if (d < 1.4 && G.inv <= 0 && G.mode === 'free' && state === 'play') {
              G.stun = 0.7;
              G.flash = 0.15;
              shake(0.3);
              SFX.snap();
              const [sx, sy] = heroScr();
              floatTxt(tr('ouch'), sx, sy - 30, '#ff7a2e', true);
            }
          }
        }
      }
      // heading toward (tx,tz), routed through the doorway when a gate line lies in between
      function via(q, tx, tz) {
        let gz = null;
        for (let i = 1; i < ZN.length; i++) {
          const z = ZN[i].gz;
          if (q.z < z !== tz < z && (gz === null || Math.abs(q.z - z) < Math.abs(q.z - gz))) gz = z;
        }
        if (gz === null) return Math.atan2(tx - q.x, tz - q.z);
        const side = q.z < gz ? -1 : 1;
        return Math.abs(q.x) > 0.5 && (q.z - gz) * side > 0.8 ? Math.atan2(-q.x, gz + side - q.z) : Math.atan2(-q.x * 0.5, gz - side * 1.5 - q.z);
      }
      // ---- Ptero Mama: she flies and attacks by diving at where the thief WILL be (the red shadow on the ground is the telegraph)
      function pteroUpdate(q, dt) {
        const Z = ZN[q.zone],
          T = q.T,
          V = Z.vis;
        q.t += dt;
        q.biteCD -= dt;
        const dx = G.x - q.x,
          dz = G.z - q.z,
          d = Math.hypot(dx, dz),
          aH = Math.atan2(dx, dz),
          free = G.mode === 'free' && state === 'play' && q.zone <= S.gate,
          hs = Math.hypot(G.vx, G.vz),
          b = q.tele.bite;
        const tg = _gt;
        for (const k in tg) delete tg[k];
        let tx = q.x,
          tz = q.z,
          v = 0,
          alt = 0,
          face = null;
        switch (q.st) {
          case 'sleep':
            tg.sleep = 1;
            tg.k = 3;
            break;
          case 'feed':
            tg.eat = 1;
            if (free && d < 3.8 && hs > 0.5 && !G.tip) wakeZone(Z, 'seen');
            if (q.pend > 0 && (q.pend -= dt) <= 0) wakeZone(Z, 'grab');
            break;
          case 'patrol':
            q.pa += (dt * 3.2) / T.pR;
            tx = Z.nest.x + Math.sin(q.pa) * T.pR;
            tz = Z.nest.z + Math.cos(q.pa) * T.pR;
            v = 5;
            alt = T.alt;
            tg.fly = 1;
            if (free && d < T.vision) wakeZone(Z, 'seen');
            break;
          case 'alert':
            tg.fly = q.y > 1 ? 1 : 0;
            alt = q.y > 1 ? T.alt : 0;
            face = aH;
            if (q.t > 0.35) beginRoar(q);
            break;
          case 'roar':
            tg.roar = 1;
            tg.fly = 1;
            tg.k = 10;
            alt = 3.5;
            face = aH;
            if (q.t > 0.8) {
              q.st = 'chase';
              q.t = 0;
              q.biteCD = 1.0;
              q.bites = 0;
              q.chT = 0;
            }
            break;
          case 'chase':
            tg.fly = 1;
            alt = T.alt;
            q.chT += dt;
            tx = G.x - G.vx * 0.25;
            tz = G.z - G.vz * 0.25 + 1.5; // hover just behind the thief
            v = Math.max(gSpeed(q), hs * 1.1);
            face = aH;
            if (G.mode !== 'free') break;
            if (G.z > SAFE_Z - 0.2 || zoneOf(G.z) > q.zone) giveUp(q);
            else if (!mineCarried(q) && (d > 14 || q.chT > 3)) giveUp(q);
            else if (Math.hypot(q.x - Z.nest.x, q.z - Z.nest.z) > T.leash) giveUp(q);
            else if (q.biteCD <= 0 && d < T.bR) {
              startAttack(q);
              q.tx = clamp(G.x + G.vx * (T.tel + 0.3), -9.2, 9.2);
              q.tz = Math.min(G.z + G.vz * (T.tel + 0.3), SAFE_Z - 0.8);
              // hang right above the thief (between him and the landing spot) so she is on screen before the dive
              q.hx = G.x + (q.tx - G.x) * 0.35;
              q.hz = G.z + (q.tz - G.z) * 0.35;
            }
            break;
          case 'bite': {
            const TEL = T.tel,
              STR = 0.3,
              REC = 0.6;
            b.position.set(q.tx, 0.09, q.tz);
            if (q.t < TEL) {
              // rush overhead and hang there while the shadow grows
              tx = q.hx;
              tz = q.hz;
              v = 11;
              alt = 5.8;
              tg.fly = 1;
              tg.open = q.t / TEL;
              face = Math.atan2(q.tx - q.x, q.tz - q.z);
              b.scale.setScalar(T.reach * (0.45 + (0.55 * q.t) / TEL));
              b.material.opacity = 0.3 + Math.sin(q.t * 30) * 0.12;
            } else if (q.t < TEL + STR) {
              if (q.hit === 0) {
                q.hit = 1;
                q.dx0 = q.x;
                q.dz0 = q.z;
                q.dy0 = q.y;
                SFX.whoosh();
                SFX.screech();
              }
              const k = (q.t - TEL) / STR,
                e = k * k;
              q.x = lerp(q.dx0, q.tx, e);
              q.z = lerp(q.dz0, q.tz, e);
              q.y = lerp(q.dy0, 0.7, e);
              alt = null;
              tg.dive = 1;
              tg.fly = 1;
              tg.k = 20;
              face = Math.atan2(q.tx - q.dx0, q.tz - q.dz0);
              b.scale.setScalar(T.reach);
              b.material.opacity = 0.6;
            } else {
              if (q.hit === 1) {
                q.hit = 2;
                const gd = Math.hypot(G.x - q.tx, G.z - q.tz);
                SFX.snap();
                shake(0.3);
                ring(q.tx, q.tz, '#ffffff', 0.6, T.reach + 1, 0.4);
                burst(q.tx, 0.4, q.tz, 18, '#ffffff', 5, 4, 0.14, 0.6);
                if (G.mode === 'free') {
                  if (gd < T.reach && G.inv <= 0 && !q.forced) caught(q);
                  else if (G.dodged) clutch();
                  else if (gd < T.reach + 1.8) {
                    SFX.whoosh();
                    const [sx, sy] = heroScr();
                    floatTxt(tr('close'), sx, sy - 30, '#ffe14a', true);
                  }
                }
              }
              tg.fly = 1;
              alt = T.alt;
              v = 5;
              tx = q.tx + Math.sin(q.yaw) * 4;
              tz = q.tz + Math.cos(q.yaw) * 4;
              b.material.opacity = Math.max(0, b.material.opacity - dt * 3);
              if (q.t > TEL + STR + REC) {
                b.visible = false;
                if (q.st === 'bite') {
                  q.st = 'chase';
                  q.t = 0;
                  q.biteCD = 1.5;
                }
              }
            }
            break;
          }
          case 'giveup':
            tg.fly = 1;
            alt = T.alt + 1;
            tg.roar = q.t > 0.3 && q.t < 1.2 ? 1 : 0;
            if (q.t > 0.28 && !q.gr) {
              q.gr = 1;
              SFX.screech();
            }
            if (q.t > 1.4) {
              q.st = 'return';
              q.t = 0;
              V.next = chooseSit(Z);
            }
            break;
          case 'win':
            tg.fly = 1;
            alt = 3;
            tg.roar = q.t < 1.1 ? 1 : 0;
            face = aH;
            if (q.t > 0.15 && !q.gr) {
              q.gr = 1;
              SFX.screech();
            }
            if (q.t > 1.6) {
              q.st = 'return';
              q.t = 0;
              V.next = chooseSit(Z);
            }
            break;
          case 'return':
          case 'home': {
            const h = home(q, V.next),
              hd = Math.hypot(h.x - q.x, h.z - q.z),
              air = V.next === 1;
            if (hd > 0.4) {
              tx = h.x;
              tz = h.z;
              v = Math.min(6, hd * 2 + 1);
              tg.fly = 1;
              alt = air ? T.alt : Math.min(T.alt, hd * 0.8);
              q.st = 'return';
            } else {
              alt = air ? T.alt : 0;
              tg.fly = air || q.y > 0.3 ? 1 : 0;
              face = h.yaw;
              if (Math.abs(q.y - alt) < 0.2 && Math.abs(angW(h.yaw - q.yaw)) < 0.25) q.st = 'home';
            }
            if (free && d < (G.tip ? 3 : 5.5) && G.z < Z.gz - 1) wakeZone(Z, 'seen');
            break;
          }
        }
        if (v > 0) {
          const ddx = tx - q.x,
            ddz = tz - q.z,
            dd = Math.hypot(ddx, ddz);
          if (dd > 0.01) {
            const st = Math.min(dd, v * dt);
            q.x += (ddx / dd) * st;
            q.z += (ddz / dd) * st;
            if (face === null && dd > 0.3) face = Math.atan2(ddx, ddz);
          }
        }
        if (face !== null) q.yaw += clamp(angW(face - q.yaw), -T.turn * dt, T.turn * dt);
        if (alt !== null) q.y = damp(q.y, alt, 3, dt);
        q.x = clamp(q.x, -11, 11);
        q.z = clamp(q.z, Z.top + 1.4, SAFE_Z - 1.8);
        const A = q.rig.A,
          sgn = Math.sin(A.ph) >= 0;
        if (A.fly > 0.5 && sgn && !q.lastS && d < 16) SFX.flap(clamp(1 - d / 16, 0.15, 1));
        q.lastS = sgn;
        q.rig.g.position.set(q.x, q.y, q.z);
        q.rig.g.rotation.y = q.yaw;
        pteroAnim(q, dt, tg);
        // ground shadow: where she is and how high (readability)
        const sh = q.tele.shadow;
        sh.visible = q.y > 0.4 && q.zone <= S.gate;
        if (sh.visible) {
          sh.position.set(q.x, 0.07, q.z);
          sh.scale.setScalar(1.3 + q.y * 0.12);
          sh.material.opacity = clamp(0.34 - q.y * 0.03, 0.12, 0.3);
        }
        const vi = q.tele.vision;
        vi.visible = q.st === 'patrol' && q.zone <= S.gate;
        if (vi.visible) {
          vi.position.set(q.x, 0.08, q.z);
          vi.material.opacity = 0.14 + Math.sin(gameT * 4) * 0.04;
        }
      }
      function beginRoar(q) {
        const V = ZN[q.zone].vis;
        q.st = 'roar';
        q.t = 0;
        if (!V.counted) {
          V.counted = 1;
          S.zc[q.zone]++;
          S.chases++;
        }
        q.forcedZone = S.zc[q.zone] <= (q.zone ? 2 : 3);
        if (V.roared) return;
        V.roared = 1;
        if (q.type === 'ptero') SFX.screech();
        else SFX.roar(q.type !== 'raptor',clamp(1.2-Math.hypot(q.x-G.x,q.z-G.z)/34,.42,1.2));
        ring(q.x,q.z,q.type==='ptero'?'#b8eaff':'#d7c38e',.45,6.8,.78,.48,.12);
        burst(q.x,.18,q.z,LOWFX?3:7,q.zone===2?'#887164':'#a3b873',2.4,1.2,.14,.65,5);
        if(Math.hypot(q.x-G.x,q.z-G.z)<10){burst(q.x+rand(-.7,.7),.32,q.z+rand(-.7,.7),LOWFX?2:5,'#8a5a2b',3,2.2,.12,.65,8);burst(q.x,.35,q.z,LOWFX?1:3,'#72a84a',2,2,.09,.5,6);}
        if (q.type === 'raptor' && AC) [0, 0.12].forEach((o) => nt(sfxBus, 900 * pv(0.1), 0.35, 'sawtooth', 0.07, T0() + o, 1500));
        shake(q.type === 'raptor' ? 0.3 : q.type === 'king' ? 0.8 : 0.55);
        q.type === 'king' ? slowmo(0.4, 0.9) : slowmo(0.55, 0.45);
        G.fovK = 1;
        if (q.type === 'king' && S.zc[5] <= 3) banner(tr('g5'), '', '#ff7a2e'); // boss nameplate on his first roars
        const tip = q.zone === 2 ? 'lava' : q.type === 'ptero' ? 'shadow' : '';
        if (tip && S.coach[tip] < 2) {
          S.coach[tip]++;
          setTimeout(() => toast(tr(tip === 'lava' ? 'cLava' : 'cShadow')), 900);
        }
      }
      const _gt = {};
      function guardUpdate(q, dt) {
        if (q.st === 'away') return; // the other mama of this zone guards the nest this visit
        if (q.type === 'ptero') return pteroUpdate(q, dt);
        const Z = ZN[q.zone],
          T = q.T,
          V = Z.vis;
        q.t += dt;
        q.biteCD -= dt;
        const dx = G.x - q.x,
          dz = G.z - q.z,
          d = Math.hypot(dx, dz),
          aH = Math.atan2(dx, dz),
          free = G.mode === 'free' && state === 'play' && q.zone <= S.gate,
          hs = Math.hypot(G.vx, G.vz);
        const tg = _gt;
        for (const k in tg) delete tg[k];
        let mv = 0,
          turnTo = null,
          turnK = 3;
        switch (q.st) {
          case 'sleep':
            tg.sleep = Z.sus ? 0.62 : 1; // stirring: she half-wakes and peeks
            tg.look = Z.sus ? clamp(angW(aH - q.yaw), -0.6, 0.6) : 0;
            tg.k = 3;
            q.snoreT -= dt;
            if (q.snoreT <= 0) {
              q.snoreT = 2.6 + q.k * 0.7;
              if (d < 16 && q.type !== 'raptor') SFX.snore();
            }
            break;
          case 'feed':
            tg.eat = Z.sus ? 0.15 : 1;
            if (Z.sus) tg.look = clamp(angW(aH - q.yaw), -1, 1);
            if (free && d < 2.8 && hs > 0.5 && !G.tip) wakeZone(Z, 'seen');
            if (q.pend > 0 && (q.pend -= dt) <= 0) wakeZone(Z, 'grab');
            break;
          case 'patrol': {
            if (Z.sus && free) {
              // heard something: she stops and slowly turns toward the noise (her vision cone sweeps onto you)
              turnTo = aH;
              turnK = 1.6;
              tg.look = clamp(angW(aH - q.yaw), -1, 1);
              if (d < T.vision && Math.abs(angW(aH - q.yaw)) < 0.5) wakeZone(Z, 'seen');
              break;
            }
            q.pa += (dt * 1.8) / T.pR;
            const px = Z.nest.x + Math.sin(q.pa) * T.pR,
              pz = Z.nest.z + Math.cos(q.pa) * T.pR;
            turnTo = Math.atan2(px - q.x, pz - q.z);
            turnK = 4;
            mv = Math.min(2.2, Math.hypot(px - q.x, pz - q.z) * 3);
            tg.walk = 0.6;
            tg.cad = T.cad * 0.45;
            if (free && d < T.vision && Math.abs(angW(aH - q.yaw)) < 0.5) wakeZone(Z, 'seen');
            break;
          }
          case 'alert':
            tg.look = clamp(angW(aH - q.yaw), -1, 1);
            turnTo = aH;
            turnK = 6;
            if (q.t > 0.35) beginRoar(q);
            break;
          case 'roar':
            tg.roar = 1;
            tg.k = 12;
            turnTo = aH;
            turnK = 5;
            if (q.t > 0.8) {
              q.st = 'chase';
              q.t = 0;
              q.biteCD = 0.4;
              q.atk = -1;
              q.bites = 0;
              q.chT = 0;
              q.crackT = 0.2; // first lava crack right away, ahead of the fleeing thief (at 0.6 s he was often already out of the Volcano)
            }
            break;
          case 'chase': {
            tg.walk = 1;
            tg.run = 1;
            tg.cad = T.cad;
            tg.look = clamp(angW(aH - q.yaw), -0.8, 0.8);
            q.chT += dt;
            const px = G.x + G.vx * 0.3,
              pz = G.z + G.vz * 0.3;
            turnTo = via(q, px, pz);
            turnK = T.turn;
            const charge = q.chT < 1.6 || (q.type === 'ankylo' && q.chT % 3.2 < 1) ? 1.4 : 1,
              // first chases: always close in on the thief so the (forced-miss) bite/swipe hero moment happens, even with speed upgrades
              ftue = ((q.zone === 0 && S.zc[0] <= 3) || (q.type === 'ankylo' && S.zc[2] <= 2)) && mineCarried(q) && !q.bites && d > (q.type === 'ankylo' ? 3.4 : 5);
            // the boss keeps pace with any upgraded thief (95 %): his shockwaves and howl are the threat, not raw speed
            const pace = q.type === 'king' ? heroSpeed() * (d > 8 ? 1.25 : 0.9) : 0; // closes to attack range, then keeps it
            mv = Math.max(gSpeed(q) * (ftue ? Math.max(charge, 1.7) : charge), ftue ? hs * 1.3 : 0, pace) * clamp(1 - Math.abs(angW(turnTo - q.yaw)) / 2.5, 0.35, 1);
            if (G.mode !== 'free') break;
            if (q.type === 'ankylo' && (q.crackT -= dt) <= 0 && zoneOf(G.z) === 2) {
              q.crackT = 1.25;
              spawnCrack(G.x + G.vx * 0.9, G.z + G.vz * 0.9);
            }
            if (G.z > SAFE_Z - 0.2 || zoneOf(G.z) > q.zone) giveUp(q);
            else if (!mineCarried(q) && (d > 14 || q.chT > 3)) giveUp(q);
            else if (Math.hypot(q.x - Z.nest.x, q.z - Z.nest.z) > T.leash) giveUp(q);
            else if (q.type === 'king') q.biteCD <= 0 && d < 10.5 && kingAttack(q, d, aH);
            else if (q.type === 'bronto') {
              if (q.biteCD <= 0 && d < T.bR) {
                // rears up and stomps: a shockwave runs out (dash through it)
                q.st = 'stomp';
                q.t = 0;
                q.hit = 0;
                q.kcd = 1.7;
                q.forced = S.coach.fB < 2 || !mineCarried(q);
                S.coach.fB++;
                G.dodged = false;
              }
            }
            else if (q.biteCD <= 0 && d < T.bR && (q.type === 'ankylo' || Math.abs(angW(aH - q.yaw)) < 0.75)) startAttack(q);
            break;
          }
          case 'bite': {
            if (q.type === 'trike') {
              // charge: scrape + aim (red lane) -> straight rush -> skid, dizzy. Step out of the lane or DASH through her
              const TEL = T.tel,
                STR = 0.62,
                b = q.tele.bite;
              if (q.t < TEL) {
                tg.back = 1;
                tg.open = 0.3;
                tg.k = 12;
                // aims during the first half of the scrape, then the red lane LOCKS: the second half is the fair dodge window
                if (q.t < TEL * 0.5) {
                  turnTo = aH;
                  turnK = 2.6;
                  q.cy = q.yaw;
                } else {
                  q.yaw = q.cy;
                  b.material.opacity = 0.5 + Math.sin(q.t * 50) * 0.15; // locked lane flashes harder
                }
                if (q.t < TEL * 0.5) b.material.opacity = 0.34 + Math.sin(q.t * 40) * 0.12;
                if (Math.random() < dt * 14) burst(q.x - Math.sin(q.yaw) * 1.5 * T.s, 0.2, q.z - Math.cos(q.yaw) * 1.5 * T.s, 2, '#c9b48a', 1.5, 1.2, 0.2, 0.4, 5);
              } else if (q.t < TEL + STR) {
                tg.walk = 1;
                tg.run = 1;
                tg.cad = T.cad * 2.2;
                tg.back = 0.6;
                tg.k = 20;
                q.yaw = q.cy;
                mv = 21;
                b.material.opacity = 0.5;
                if (!q.hit) {
                  q.hit = 1;
                  SFX.roar(true);
                  shake(0.25);
                }
                const fx = q.x + Math.sin(q.yaw) * 1.7 * T.s,
                  fz = q.z + Math.cos(q.yaw) * 1.7 * T.s;
                if (q.hit === 1 && G.mode === 'free' && state === 'play' && Math.hypot(G.x - fx, G.z - fz) < 1.9) {
                  q.hit = 2;
                  SFX.snap();
                  if (G.inv > 0 || G.dodged) clutch();
                  else if (!q.forced) caught(q);
                  else {
                    SFX.whoosh();
                    const [sx, sy] = heroScr();
                    floatTxt(tr('close'), sx, sy - 30, '#ffe14a', true);
                  }
                  if (G.mode !== 'free') q.cy = q.yaw;
                }
                if (q.hit === 2 && q.forced) mv = 0; // FTUE charge: she pulls up right in front of you
              } else {
                if (q.hit === 1) {
                  q.hit = 2;
                  if (G.mode === 'free' && d < 6) {
                    SFX.whoosh();
                    const [sx, sy] = heroScr();
                    floatTxt(G.dodged ? tr('clutch') : tr('close'), sx, sy - 30, '#ffe14a', true);
                  }
                }
                tg.k = 6;
                tg.roar = q.t < TEL + STR + 0.35 ? 0.4 : 0;
                mv = Math.max(0, 9 - (q.t - TEL - STR) * 22);
                b.material.opacity = Math.max(0, b.material.opacity - dt * 3);
                if (q.t > TEL + STR + 0.9) {
                  b.visible = false;
                  q.st = 'chase';
                  q.t = 0;
                  q.biteCD = 1.5;
                }
              }
              break;
            }
            const TEL = T.tel,
              STR = q.type === 'ankylo' ? 0.35 : 0.16,
              b = q.tele.bite;
            if (q.t < TEL) {
              tg.back = 1;
              tg.open = q.t / TEL;
              tg.k = 14;
              turnTo = aH;
              turnK = q.type === 'ankylo' ? 0 : 1.4;
              mv = q.type === 'ankylo' ? 0 : 1.4;
              b.material.opacity = 0.28 + Math.sin(q.t * 40) * 0.12;
            } else if (q.t < TEL + STR) {
              tg.lunge = 1;
              tg.open = 1;
              tg.k = 30;
              if (!q.hit) {
                q.hit = 1;
                const r = inReach(q);
                q.lunge = q.forced && r.hit && q.type !== 'ankylo' ? clamp(r.f - 1.6, 0, T.lun) : T.lun;
              }
              if (q.type === 'ankylo') {
                tg.spin = 1;
                q.yaw += (dt / STR) * Math.PI * 2;
              } else mv = q.lunge / STR;
              b.material.opacity = 0.55;
            } else {
              if (q.hit === 1) {
                q.hit = 2;
                const r = inReach(q);
                SFX.snap();
                shake(q.type === 'raptor' ? 0.18 : 0.3);
                if (q.type === 'ankylo') ring(q.x, q.z, '#ff7a2e', 1, T.reach + 0.3, 0.35);
                if (G.mode === 'free') {
                  if (r.hit && G.inv <= 0 && !q.forced) caught(q);
                  else if (G.dodged) clutch();
                  else if (d < T.reach + 1.8) {
                    SFX.whoosh();
                    const [sx, sy] = heroScr();
                    floatTxt(tr('close'), sx, sy - 30, '#ffe14a', true);
                  }
                }
              }
              tg.k = 6;
              mv = q.type === 'ankylo' ? 0 : 1.5;
              b.material.opacity = Math.max(0, b.material.opacity - dt * 3);
              if (q.t > TEL + STR + 0.5) {
                b.visible = false;
                if (q.st === 'bite') {
                  q.st = 'chase';
                  q.t = 0;
                  q.biteCD = q.type === 'raptor' ? 0.9 : 1.1;
                }
              }
            }
            break;
          }
          case 'stomp':
            // King Rex rears up and slams: a shockwave ring runs out from his feet
            tg.back = q.t < 0.6 ? 1 : 0;
            tg.roar = q.t < 0.6 ? 0.5 : 0;
            tg.k = 10;
            turnTo = aH;
            turnK = 2;
            if (q.t >= 0.62 && !q.hit) {
              q.hit = 1;
              const fo = q.type === 'bronto' ? 3.6 : 2.4,
                fx = q.x + Math.sin(q.yaw) * fo,
                fz = q.z + Math.cos(q.yaw) * fo;
              spawnWave(fx, fz, q.forced);
              SFX.stomp(1);
              SFX.snap();
              shake(0.5);
              burst(fx, 0.3, fz, 26, '#e8d8b0', 6, 3, 0.2, 0.7);
              ring(fx, fz, '#ffe14a', 0.8, 3.5, 0.35);
            }
            if (q.t > 1.05) {
              q.st = 'chase';
              q.t = 0;
              q.biteCD = q.kcd || 1;
            }
            break;
          case 'howl': {
            // King Rex howl: everyone inside the orange circle is stunned unless dashing
            tg.roar = 1;
            tg.k = 8;
            turnTo = aH;
            turnK = 3;
            const hw = q.tele.howl;
            hw.visible = true;
            hw.position.set(q.x, 0.08, q.z);
            hw.scale.setScalar(q.t < 0.8 ? 0.6 + (0.4 * q.t) / 0.8 : 1);
            hw.material.opacity = q.t < 0.8 ? 0.12 + (q.t / 0.8) * 0.2 + Math.sin(q.t * 30) * 0.05 : Math.max(0, 0.32 - (q.t - 0.8) * 1.2);
            if (q.t >= 0.8 && !q.hit) {
              q.hit = 1;
              SFX.roar(true);
              shake(0.6);
              G.fovK = 1;
              if (G.mode === 'free' && state === 'play' && d < 9) {
                if (G.inv > 0) clutch();
                else {
                  G.stun = q.forced ? 0.5 : 1.1;
                  G.flash = 0.2;
                  const [sx, sy] = heroScr();
                  floatTxt(tr('stun'), sx, sy - 30, '#ff7a2e', true);
                }
              }
            }
            if (q.t > 1.3) {
              hw.visible = false;
              q.st = 'chase';
              q.t = 0;
              q.biteCD = q.kcd || 0.8;
            }
            break;
          }
          case 'giveup':
            tg.roar = q.t > 0.3 && q.t < 1.2 ? 1 : 0;
            if (q.t > 0.28 && !q.gr) {
              q.gr = 1;
              if (q.k === 0) {
                SFX.roar(false);
                SFX.stomp(0.8);
                shake(0.2);
              }
            }
            if (q.t > 1.4) {
              q.st = 'return';
              q.t = 0;
              V.next = chooseSit(Z);
            }
            break;
          case 'win':
            tg.roar = q.t < 1.1 ? 1 : 0;
            turnTo = aH;
            if (q.t > 0.15 && !q.gr) {
              q.gr = 1;
              SFX.roar(q.type !== 'raptor');
            }
            if (q.t > 1.6) {
              q.st = 'return';
              q.t = 0;
              V.next = chooseSit(Z);
            }
            break;
          case 'return':
          case 'home': {
            const h = home(q, V.next),
              hd = Math.hypot(h.x - q.x, h.z - q.z);
            tg.walk = q.st === 'home' ? 0 : 0.7;
            tg.cad = T.cad * 0.55;
            if (hd > 0.5) {
              turnTo = via(q, h.x, h.z);
              turnK = 3.5;
              mv = Math.min(3.4, hd * 2);
              q.st = 'return';
            } else {
              turnTo = h.yaw;
              if (Math.abs(angW(h.yaw - q.yaw)) < 0.2) q.st = 'home';
            }
            if (free && d < (G.tip ? 3 : 5.5) && G.z < Z.gz - 1) wakeZone(Z, 'seen');
            break;
          }
        }
        if (turnTo !== null) q.yaw += clamp(angW(turnTo - q.yaw), -turnK * dt, turnK * dt);
        const pz0 = q.z;
        if (mv) {
          q.x += Math.sin(q.yaw) * mv * dt;
          q.z += Math.cos(q.yaw) * mv * dt;
          // she stops at the thief's side instead of shoving him (a shove into a wall + rock corner was a soft-lock)
          if (G.mode === 'free') {
            const fs = 0.5 * T.s;
            pushOut(q, G.x - Math.sin(q.yaw) * fs, G.z - Math.cos(q.yaw) * fs, T.body * T.s + 0.47);
          }
        }
        // guardians may chase the thief down through open doorways, never past their own zone's far edge, never into the base
        q.x = clamp(q.x, -9.6, 9.6);
        q.z = clamp(q.z, Z.top + 1.4, SAFE_Z - 1.8);
        for (let i = 1; i < ZN.length; i++) {
          const gz = ZN[i].gz,
            rr = T.body * 0.7;
          if (Math.abs(q.z - gz) < rr && Math.abs(q.x) > 2.2 - rr) q.z = pz0 <= gz ? Math.min(q.z, gz - rr) : Math.max(q.z, gz + rr);
        }
        for (const s of SOLID) pushOut(q, s.x, s.z, s.r + T.body * 0.8);
        for (const o of GD) if (o !== q && !(o.y > 1)) pushOut(q, o.x, o.z, T.body + o.T.body);
        // footfalls: stomp + dust + a little rumble when close
        const A = q.rig.A,
          sgn = Math.sin(A.ph) >= 0;
        if (A.walk > 0.3 && sgn !== q.lastS) {
          const heavy = q.type === 'raptor' ? 0.35 : 1,
            v = clamp(1 - d / 22, 0, 1) * (0.4 + A.run * 0.6) * heavy;
          SFX.stomp(v);
          burst(q.x + Math.cos(q.yaw) * (sgn ? 0.9 : -0.9) * T.s, 0.2, q.z - Math.sin(q.yaw) * (sgn ? 0.9 : -0.9) * T.s, heavy < 1 ? 2 : 4, q.zone === 2 ? '#6a5a50' : '#c9b48a', 1.6, 1.4, 0.2, 0.5, 5);
          if (A.run > 0.5 && d < 11 && heavy === 1) shake(0.05);
        }
        q.lastS = sgn;
        q.rig.g.position.set(q.x, 0, q.z);
        q.rig.g.rotation.y = q.yaw;
        q.type === 'ankylo' || q.type === 'trike' || q.type === 'bronto' ? ankyloAnim(q, dt, tg) : bipedAnim(q, dt, tg);
        const b = q.tele.bite;
        if (b.visible) {
          if (q.type === 'ankylo') b.position.set(q.x, 0.09, q.z);
          else {
            b.position.set(q.x + Math.sin(q.yaw) * 0.6 * T.s, 0.09, q.z + Math.cos(q.yaw) * 0.6 * T.s);
            b.rotation.y = q.yaw;
          }
        }
        const vi = q.tele.vision;
        vi.visible = q.st === 'patrol' && q.zone <= S.gate;
        if (vi.visible) {
          vi.position.set(q.x, 0.08, q.z);
          vi.rotation.y = q.yaw;
          vi.material.opacity = 0.18 + Math.sin(gameT * 4 + q.k) * 0.05;
        }
      }

      // ================= zone gates =================
      // unlocked gates swing open for whoever walks through; the unlock itself holds them open for the celebration
      function openGate(i, instant) {
        if (!instant) funnel('gate');
        const g = GATES[i - 1];
        if (!instant) g.hold = 2.6;
      }
      function tryUnlock(i) {
        if (G.gateMsgT > 0) return;
        G.gateMsgT = 1.6;
        if (i >= ZN.length) return toast(tr('end'));
        const pr = ZN[i].price;
        if (S.cash < pr) {
          SFX.no();
          return toast(tr('need', fmt(pr - S.cash)));
        }
        S.cash -= pr;
        S.gate = i;
        openGate(i);
        physDoors();
        cashPop();
        SFX.fanfare();
        SFX.stomp(1);
        shake(0.35);
        burst(0, 2, ZN[i].gz, 18, '#c9a06a', 6, 6, 0.2, 0.9);
        later(1, () => (burst(0, 3, ZN[i].gz, 14, '#ffe14a', 6, 8, 0.12, 1.1, 10), ring(0, ZN[i].gz, '#ffe14a', 1, 5, 0.6)));
        later(2, () => banner(tr('unlocked', tr('z' + i)), tr('g' + i), '#7dff6a'));
        startVisit(ZN[i], chooseSit(ZN[i]), false); // gameplay state never waits on a frame count (fps-dependent)
        save();
      }
      // doors of unlocked gates open when the hero, a (walking) guardian or the buddy comes close, and swing shut behind them:
      // an underdamped spring (overshoot when opening, a bounce + thud when the leaves slam on the stop)
      function gatesUpdate(dt) {
        GATES.forEach((g, gi) => {
          let near = false;
          if (gi + 1 <= S.gate && state !== 'load') {
            near = Math.abs(G.z - g.z) < 7.5 && Math.abs(G.x) < 6.5;
            for (const q of GD) if (!near && !(q.y > 1.5) && (CHASING.has(q.st) || q.st === 'giveup' || q.st === 'return') && Math.abs(q.z - g.z) < 8.5 && Math.abs(q.x) < 7.5) near = true;
            if (!near && BUD && Math.abs(BUD.z - g.z) < 5 && Math.abs(BUD.x) < 5) near = true;
          }
          if (g.hold > 0) (g.hold -= dt), (near = true);
          const tgt = near ? 1 : 0;
          if (tgt !== g.tgt) {
            g.tgt = tgt;
            const v = clamp(1 - Math.abs(G.z - g.z) / 26, 0, 1);
            if (tgt && dt > 0) SFX.creak(v, g.st);
          }
          if (!dt || (g.open === g.tgt && Math.abs(g.v) < 1e-3)) return;
          const k = tgt ? 75 : 48,
            c = tgt ? 9.5 : 8;
          g.v += (k * (tgt - g.open) - c * g.v) * dt;
          g.open += g.v * dt;
          if (g.open <= 0) {
            if (g.v < -0.8) {
              const v = clamp(1 - Math.abs(G.z - g.z) / 22, 0, 1);
              SFX.thud(v * Math.min(1, -g.v / 3));
              if (v > 0.2) {
                burst(0, 0.4, g.z, 10, g.st === 0 ? '#c9a06a' : g.st === 1 ? '#8a7a70' : '#e8f4ff', 3, 2, 0.14, 0.5);
                shake(0.06 * v);
              }
            }
            g.open = 0;
            g.v = Math.abs(g.v) > 0.8 ? -g.v * 0.28 : 0;
          }
          if (Math.abs(tgt - g.open) < 1e-3 && Math.abs(g.v) < 0.01) (g.open = tgt), (g.v = 0);
          const a = g.open * 1.85;
          g.L[0].rotation.y = -a;
          g.L[1].rotation.y = a;
        });
      }

      // ================= physics (Rapier): the hero is a kinematic capsule and can never enter anything solid =================
      const PH = { R: null, W: null, cc: null, hb: null, hc: null, gd: [], doors: [], ready: false, v: { x: 0, y: 0, z: 0 }, t: { x: 0, y: 0, z: 0 } };
      let physP = null;
      // started as soon as the addons arrive: the wasm (gzip+base64) inflates and compiles while the rest of the loader runs
      function physicsLoad() {
        physP = (async () => {
          const RP = ADD && ADD.RAPIER;
          if (!RP) return;
          globalThis.__RAPIER_WASM = new Uint8Array(await gunzipB64((await window.__physTxt)));
          
          await RP.init();
          
          delete globalThis.__RAPIER_WASM;
          PH.R = RP;
        })().catch((e) => report('physics', e));
      }
      function physicsBuild() {
        const RP = PH.R;
        if (!RP || PH.W) return;
        const W = new RP.World({ x: 0, y: 0, z: 0 }),
          fixed = W.createRigidBody(RP.RigidBodyDesc.fixed()),
          cyl = (x, z, r) => W.createCollider(RP.ColliderDesc.cylinder(2, r).setTranslation(x, 2, z), fixed),
          box = (x, z, hx, hz) => W.createCollider(RP.ColliderDesc.cuboid(hx, 2, hz).setTranslation(x, 2, z), fixed);
        for (const o of SOLID) cyl(o.x, o.z, o.r);
        for (const o of SOLIDH) cyl(o.x, o.z, o.r);
        for (const o of SOLIDB) box(o.x, o.z, o.hx, o.hz);
        // zone walls: fence either side of every doorway, the doorway itself shut until its gate is bought
        GATES.forEach((g, gi) => {
          box(-8.2, g.z, 6, 0.45);
          box(8.2, g.z, 6, 0.45);
          PH.doors[gi] = box(0, g.z, 2.3, 0.45);
        });
        // world edges: side walls along the whole run + the base's back fence
        box(BOUND.x0 - 0.94, -66, 0.5, 84);
        box(BOUND.x1 + 0.94, -66, 0.5, 84);
        box(0, BOUND.z1 + 0.94, 12, 0.5);
        // guardians: kinematic cylinders riding on their bodies (the hero bumps into dinos, never through them)
        for (const q of GD) {
          const r = q.T.body * q.T.s,
            b = W.createRigidBody(RP.RigidBodyDesc.kinematicPositionBased().setTranslation(q.x, 1.5, q.z));
          PH.gd.push({ q, b, c: W.createCollider(RP.ColliderDesc.cylinder(1.5, r), b), r });
        }
        PH.hb = W.createRigidBody(RP.RigidBodyDesc.kinematicPositionBased().setTranslation(G.x, 0.92, G.z));
        PH.hc = W.createCollider(RP.ColliderDesc.capsule(0.5, 0.42), PH.hb);
        PH.cc = W.createCharacterController(0.02);
        PH.cc.setSlideEnabled(true);
        PH.W = W;
        PH.ready = true;
        physDoors();
        // warm-up during loading: the first step builds the broad-phase tree and the first query JITs the wasm (~100 ms)
        const x0 = G.x,
          z0 = G.z;
        W.step(); // one full World.step: maps every body/collider created above (later steps call the pipeline alone)
        for (let i = 0; i < 3; i++) physMove(0.01, -0.01, 1 / 60);
        G.x = x0;
        G.z = z0;
      }
      const physDoors = () => PH.ready && (PH.doors.forEach((c, gi) => c.setEnabled(gi + 1 > S.gate)), (PH.dirty = true));
      // moves the hero by (dx,dz) and slides along whatever is solid; false = physics unavailable (simple fallback runs)
      function physMove(dx, dz, dt) {
        if (!PH.ready) return false;
        // only mamas near the hero take part (14 m in, 18 m out): a step of the whole world every frame (~1.2 ms on a mid
        // phone, mostly rapier's per-step bookkeeping) is skipped while none is near; the hero's collider then just follows
        let need = PH.dirty;
        PH.dirty = false;
        for (const o of PH.gd) {
          const q = o.q,
            d2 = (q.x - G.x) ** 2 + (q.z - G.z) ** 2;
          o.near = o.near ? d2 < 324 : d2 < 196;
          const en = o.near && !(q.y > 1.5) && q.st !== 'away';
          if (en !== o.en) o.c.setEnabled((o.en = en)), (need = true);
          if (!en) continue;
          const r = (q.st === 'sleep' ? q.T.sBody : q.T.body) * q.T.s;
          if (Math.abs(r - o.r) > 0.01) o.c.setRadius((o.r = r));
          PH.t.x = q.x + Math.sin(q.yaw) * 0.5 * q.T.s;
          PH.t.y = 1.5;
          PH.t.z = q.z + Math.cos(q.yaw) * 0.5 * q.T.s;
          o.b.setNextKinematicTranslation(PH.t);
          need = true;
        }
        PH.t.x = G.x;
        PH.t.y = 0.92;
        PH.t.z = G.z;
        if (need) {
          PH.hb.setNextKinematicTranslation(PH.t);
          const W = PH.W;
          W.timestep = Math.max(dt, 1 / 240);
          // the pipeline step alone: World.step() also re-maps new/removed bodies + colliders (a JS walk over every collider
          // handle, ~25% of a step). Nothing is created or removed after physicsBuild, whose warm-up steps did that mapping
          if (W.physicsPipeline && W.softBodies) W.physicsPipeline.step(W.gravity, W.integrationParameters, W.islands, W.broadPhase, W.narrowPhase, W.bodies, W.colliders, W.softBodies, W.impulseJoints, W.multibodyJoints, W.ccdSolver);
          else W.step();
        } else {
          PH.hb.setTranslation(PH.t, false);
          PH.W.propagateModifiedBodyPositionsToColliders();
        }
        PH.v.x = dx;
        PH.v.y = 0;
        PH.v.z = dz;
        PH.cc.computeColliderMovement(PH.hc, PH.v);
        const m = PH.cc.computedMovement();
        G.x += m.x;
        G.z += m.z;
        return true;
      }

      // ================= hero movement =================
      // Recycled, instanced footprints: one draw call, 40 marks with a short soft fade.
      let footMesh=null, footI=0;
      const FOOTN=40, FOOT=[];
      function buildFootprints(){
        const g=new THREE.CircleGeometry(1,10);g.rotateX(-Math.PI/2);g.scale(.72,1.08,1);
        const m=new THREE.MeshBasicMaterial({color:'#806749',transparent:true,opacity:.28,depthWrite:false});
        footMesh=new THREE.InstancedMesh(g,m,FOOTN);footMesh.frustumCulled=false;footMesh.renderOrder=1;
        for(let i=0;i<FOOTN;i++){FOOT.push({life:0,x:0,z:0,yaw:0});dummy.position.set(0,-20,0);dummy.scale.setScalar(0);dummy.updateMatrix();footMesh.setMatrixAt(i,dummy.matrix);}
        footMesh.instanceMatrix.needsUpdate=true;scene.add(footMesh);
      }
      function addFootprint(x,z,yaw){
        if(!footMesh)return;
        const side=G.stepSide=(G.stepSide||0)+1,lateral=side%2?-.18:.18,fx=x+Math.cos(yaw)*lateral,fz=z-Math.sin(yaw)*lateral,i=footI++%FOOTN,d=FOOT[i];
        d.x=fx;d.z=fz;d.yaw=yaw;d.life=7.5;
        dummy.position.set(fx,.035,fz);dummy.rotation.set(0,yaw,0);dummy.scale.set(.43,.43,1);dummy.updateMatrix();footMesh.setMatrixAt(i,dummy.matrix);
        const zone=zoneOf(z),tone=zone===2?'#75635a':zone===3?'#a9c6d8':zone===4?'#706d9b':'#806749';footMesh.setColorAt(i,new THREE.Color(tone));footMesh.instanceMatrix.needsUpdate=true;if(footMesh.instanceColor)footMesh.instanceColor.needsUpdate=true;
      }
      function footprintsUpdate(dt){
        if(!footMesh)return;let changed=false;
        for(let i=0;i<FOOTN;i++){const d=FOOT[i];if(d.life<=0)continue;d.life=Math.max(0,d.life-dt);const k=d.life/7.5;dummy.position.set(d.x,.035,d.z);dummy.rotation.set(0,d.yaw,0);dummy.scale.set(.43*k,.43*k,1);dummy.updateMatrix();footMesh.setMatrixAt(i,dummy.matrix);changed=true;}
        if(changed)footMesh.instanceMatrix.needsUpdate=true;
      }
      function heroUpdate(dt) {
        if (joyRestT && performance.now() > joyRestT) {
          joyRestT = 0;
          if (IN.joy === null) $('joy').classList.remove('on', 'rest');
        }
        if (G.mode === 'caught') {
          G.respT -= dt;
          if (G.respT <= 0) /*AC*/respawn();/*END AC*/
        } else {
          let ix = IN.jx,
            iz = IN.jy;
          const K = IN.keys;
          const kx = (K.ArrowRight || K.d ? 1 : 0) - (K.ArrowLeft || K.a ? 1 : 0),
            kz = (K.ArrowDown || K.s ? 1 : 0) - (K.ArrowUp || K.w ? 1 : 0);
          if (kx || kz) {
            const l = Math.hypot(kx, kz) * (K.Shift ? 1 / 0.35 : 1);
            ix = kx / l;
            iz = kz / l;
          }
          if (state === 'play' && (ix || iz)) {
            // stick up = where the camera looks (every view; the free camera can face anywhere)
            const fx = Math.sin(CAM.yaw),
              fz = Math.cos(CAM.yaw),
              wx = -fz * ix - fx * iz,
              wz = fx * ix - fz * iz;
            ix = wx;
            iz = wz;
          }
          const m = Math.min(1, Math.hypot(ix, iz));
          G.tip = m > 0.08 && m < (G.tip ? 0.56 : 0.46); // inner half of the stick = sneak (walk, silent); hysteresis: no walk<->run flicker at half deflection
          G.stun = Math.max(0, G.stun - dt);
          const carryK = 1 - 0.06 * Math.max(0, G.carry.length - 1),
            vmax = heroSpeed() * carryK * (G.tip ? 0.48 : 1) * (G.stun > 0 ? 0.35 : 1);
          let tvx = 0,
            tvz = 0;
          if (m > 0.08) {
            G.dx = ix / Math.hypot(ix, iz);
            G.dz = iz / Math.hypot(ix, iz);
            tvx = G.dx * vmax;
            tvz = G.dz * vmax;
          }
          const k = 1 - Math.exp(-dt * (zoneOf(G.z) === 3 ? 3.4 : 20)); // Frozen floor: icy, momentum carries you
          G.vx += (tvx - G.vx) * k;
          G.vz += (tvz - G.vz) * k;
          let vx = G.vx,
            vz = G.vz;
          if (G.dash > 0) {
            G.dash -= dt;
            const db = 10 * (1 + 0.08 * S.up[3]);
            vx += G.dx * db;
            vz += G.dz * db;
            burst(G.x, 0.5, G.z, 1, '#ffffff', 0.6, 0.6, 0.18, 0.3, 2);
          }
          G.pz = G.z;
          const px_ = G.x,
            want = Math.hypot(vx, vz) * dt;
          const lockZ = S.gate < ZN.length - 1 ? ZN[S.gate + 1].gz : LOCK_Z;
          if (!physMove(vx * dt, vz * dt, dt)) {
            // fallback when physics could not load: bounds, walls, doorways and solid circles by hand
            G.x = clamp(G.x + vx * dt, BOUND.x0, BOUND.x1);
            G.z = Math.min(G.z + vz * dt, BOUND.z1);
            if (G.z < lockZ + 0.9) G.z = lockZ + 0.9;
            for (let i = 1; i <= S.gate; i++) {
              const gz = ZN[i].gz;
              if (Math.sign(G.pz - gz) !== Math.sign(G.z - gz) && Math.abs(G.x) > 2.2) G.z = G.pz;
              if (Math.abs(G.z - gz) < 0.6 && Math.abs(G.x) > 2.2) G.z = G.pz > gz ? gz + 0.6 : gz - 0.6;
            }
            for (const s of SOLID) pushOut(G, s.x, s.z, s.r + 0.4);
            for (const q of GD) {
              if (q.y > 1) continue;
              const rr = (q.st === 'sleep' ? q.T.sBody : q.T.body) * q.T.s;
              pushOut(G, q.x + Math.sin(q.yaw) * 0.5 * q.T.s, q.z + Math.cos(q.yaw) * 0.5 * q.T.s, rr + 0.4);
            }
          }
          // pushing against the next locked gate = try to buy it
          if (state === 'play' && G.z < lockZ + 1.05 && tvz < -0.5 && Math.abs(G.x) < 3) tryUnlock(S.gate + 1);
          // blocked by something solid: lose momentum instead of grinding into it
          if (want > 1e-4 && Math.hypot(G.x - px_, G.z - G.pz) < want * 0.6) {
            G.vx *= 0.5;
            G.vz *= 0.5;
          }
          const sp_ = Math.hypot(vx, vz);
          if (sp_ > 0.4) G.yaw += angW(Math.atan2(vx, vz) - G.yaw) * (1 - Math.exp(-dt * 16));
          if (sp_ > 0.6) {
            G.stepT -= dt * sp_;
            if (G.stepT <= 0) {
              G.stepT = 1.3;
              SFX.step(G.tip ? 0.3 : 1);
              const hz = ZN[zoneOf(G.z)];
              if (hz.hearT > 0) ring(G.x, G.z, hz.noise > 0.5 ? '#ff5a3c' : '#ffe14a', 0.3, 2.4, 0.4, 0.7); // your steps are heard: sound waves
              if (!G.tip) burst(G.x, 0.1, G.z, 2, zoneOf(G.z) === 2 ? '#7a6a60' : '#e0d2a8', 0.8, 0.9, 0.12, 0.35, 4);
              else burst(G.x,0.12,G.z,LOWFX?1:3,'#fff4b8',.45,.24,.055,.48,0); // tiptoe glints stay quiet and subtle
              addFootprint(G.x,G.z,G.yaw);
            }
          }
          G.inv -= dt;
          if (state === 'play') {
            tryGrab();
            if (G.carry.length && G.z > SAFE_Z + 0.2 && !G.carry.some((e) => e.fly)) deposit();
          }
        }
        G.dashCD -= dt;
        G.gateMsgT -= dt;
        // egg pads are low platforms: the hero steps up onto them instead of sinking in
        let onPad = 0;
        for (const p of PADS) if ((G.x - p.x) ** 2 + (G.z - p.z) ** 2 < 1.1) onPad = 0.37;
        G.hy = damp(G.hy || 0, onPad, 16, dt);
        player.position.set(G.x, BELLY + G.hy, G.z);
        player.rotation.y = G.yaw;
      }
      const dashCool = () => 1.3 - 0.12 * S.up[3];
      function doDash() {
        if (state !== 'play' || panel || G.mode !== 'free' || G.dashCD > 0) return;
        if (Math.hypot(IN.jx, IN.jy) < 0.08 && !Object.values(IN.keys).some(Boolean)) {
          G.dx = Math.sin(G.yaw);
          G.dz = Math.cos(G.yaw);
        }
        G.dash = 0.22;
        G.inv = 0.32;
        G.dashCD = dashCool();
        G.sl = 0.5;
        G.fovK = -0.7;
        G.stun = 0;
        SFX.dash();
        qAdd('q9');
        ring(G.x, G.z, '#ffffff', 0.4, 1.8, 0.3, 0.7);
        burst(G.x, 0.4, G.z, 10, '#ffffff', 3, 1.5, 0.14, 0.35, 6);
        if (GD.some((q) => q.st === 'bite' && q.t < q.T.tel + 0.2)) G.dodged = true;
        $('bDash').classList.remove('hot');
      }

      // ================= camera =================
      function nearestChaser() {
        let best = null,
          bd = 1e9;
        for (const q of GD)
          if (CHASING.has(q.st) || q.st === 'win' || q.st === 'giveup') {
            const d = Math.hypot(q.x - G.x, q.z - G.z);
            if (d < bd) (bd = d), (best = q);
          }
        return best;
      }
      // the hero is always on screen and never under the HUD: his projection must stay inside this NDC box
      // (right side keeps clear of the side buttons + Dash, top of the coin/goal bar, bottom of the thumb zone)
      const HBOX = { x0: -0.66, x1: 0.5, y0: -0.5, y1: 0.62 };
      let _camT = null,
        _hv = null;
      // a = shift along the screen's right, c = toward the camera (both on the ground, for any camera yaw)
      function heroNdc(pos, look, a, c) {
        const fx = Math.sin(CAM.yaw),
          fz = Math.cos(CAM.yaw),
          dx = -fz * a - fx * c,
          dz = fx * a - fz * c;
        _camT.position.set(pos.x + dx, pos.y, pos.z + dz);
        _camT.lookAt(look.x + dx, look.y, look.z + dz);
        _camT.updateMatrixWorld();
        return _hv.set(G.x, 1, G.z).project(_camT);
      }
      function keepHeroInBox(pos, look, hard) {
        if (!_camT) (_camT = cam.clone()), (_hv = new THREE.Vector3());
        _camT.fov = cam.fov;
        _camT.updateProjectionMatrix();
        let moved = false;
        const p = heroNdc(pos, look, 0, 0),
          nx = p.x,
          ny = p.y;
        // hero far off screen or behind the lens (a teleport: rebirth, caught, respawn): the linear step would fling the rig away
        if (p.z > 1 || p.z < -1 || Math.abs(nx) > 1.6 || Math.abs(ny) > 1.6) return 'far';
        const sx = heroNdc(pos, look, 1, 0).x - nx,
          sy = heroNdc(pos, look, 0, 1).y - ny,
          cx = clamp(nx, HBOX.x0, HBOX.x1),
          cy = clamp(ny, HBOX.y0, HBOX.y1);
        const fx = Math.sin(CAM.yaw),
          fz = Math.cos(CAM.yaw);
        if (cx !== nx && Math.abs(sx) > 1e-4) {
          const d = (cx - nx) / sx;
          pos.x -= fz * d;
          pos.z += fx * d;
          look.x -= fz * d;
          look.z += fx * d;
          moved = true;
        }
        if (cy !== ny && Math.abs(sy) > 1e-4) {
          const d = (cy - ny) / sy;
          pos.x -= fx * d;
          pos.z -= fz * d;
          look.x -= fx * d;
          look.z -= fz * d;
          moved = true;
        }
        return moved && hard;
      }
      function camUpdate(dt, rdt) {
        let k;
        if (state === 'title' || state === 'load') {
          CAM.orbit += rdt * 0.13;
          const a = Math.sin(CAM.orbit) * 0.55;
          camPosT.set(2.4 + Math.sin(a) * 12.5, 9.2 + Math.cos(CAM.orbit * 0.7) * 0.6, -17.5 + Math.cos(a) * 12.5);
          camLookT.set(2.4, 3.6, -17.8);
          k = 2.5;
        } else if (S.cam && state === 'play') {
          // third person: behind the hero's shoulder; the player turns it with a free drag (right side / anywhere outside the stick zone)
          const fx = Math.sin(CAM.yaw),
            fz = Math.cos(CAM.yaw);
          // a dino close behind: rise up so you see her coming; x-ray where her body hides you
          let up = 0,
            xr = 0;
          for (const q of GD) {
            if (q.st === 'away') continue;
            const ddx = q.x - G.x,
              ddz = q.z - G.z,
              d = Math.hypot(ddx, ddz);
            if (d > 14) continue;
            const behind = ddx * fx + ddz * fz < 1;
            if (behind && d < q.T.body * q.T.s + 7 && !(q.y > 2)) xr = 1;
            if (behind && (CHASING.has(q.st) || q.st === 'win')) up = Math.max(up, clamp((14 - d) / 8, 0, 1));
          }
          let under = 0;
          for (let i = 1; i <= S.gate; i++) if (Math.abs(G.z - ZN[i].gz) < 7) under = 1;
          if (LINT) LINT.material.opacity = damp(LINT.material.opacity, under ? 0.22 : 1, 8, rdt);
          CAM.bh = damp(CAM.bh || 0, up, 3, rdt);
          CAM.xr = damp(CAM.xr || 0, xr, 6, rdt);
          // the RUN! Pet Thief 3D view (user 2026-10-04): raised chase camera ~38 deg, 8.2 m back / 6.4 m up, vertical drag
          // tilts it (pitch); chased: it climbs further so the mama behind is seen whole, never filling the screen
          CAM.p = damp(CAM.p, CAM.pitch, 12, rdt);
          const d0 = 8.2 - 0.8 * CAM.bh,
            h0 = 6.4 + 3.6 * CAM.bh,
            cR = Math.hypot(d0, h0),
            cE = clamp(Math.atan2(h0, d0) + CAM.p, 0.22, 1.25),
            D = cR * Math.cos(cE),
            // the raised camera looks over the fences: a loose world clamp (a tight one slid the hero across the screen)
            cx = clamp(G.x - fx * D, -16, 16),
            cz = Math.min(G.z - fz * D, BOUND.z1 + 9);
          let H = cR * Math.sin(cE);
          // never inside a dino: above the head of any body the camera would sit in
          for (const q of GD)
            if (q.st !== 'away' && !(q.y > 2) && Math.hypot(cx - q.x, cz - q.z) < q.T.body * q.T.s + 2.2) H = Math.max(H, q.T.head * q.T.s + 1.6);
          CAM.h = damp(CAM.h || H, H, 6, rdt);
          camPosT.set(cx, CAM.h, cz);
          // look 3.2 m ahead of the hero (Pet Thief framing): he runs in the lower middle with the way ahead in view
          camLookT.set(G.x + fx * (3.2 - 1.2 * CAM.bh), 1.1, G.z + fz * (3.2 - 1.2 * CAM.bh));
          CAM.glide = Math.max(0, CAM.glide - rdt);
          k = CAM.glide > 0 ? 3.4 : 9;
          CAM.lock = CAM.glide <= 0; // rigidly locked to the hero (no lag = no smear, he never drifts off centre)
        } else {
          const fx = Math.sin(CAM.yaw),
            fz = Math.cos(CAM.yaw),
            lead = G.carry.length ? -3.0 : 2.4; // look ahead of the hero (toward the base when carrying)
          let tx = G.x + G.vx * 0.22 + fx * lead,
            tz = G.z + G.vz * 0.22 + fz * lead,
            zoom = 1,
            bh = 0,
            xr = 0;
          // a dino on the camera side hides the hero behind its body: tilt toward top-down + show the x-ray silhouette
          for (const q of GD) {
            const ddz = -((q.x - G.x) * fx + (q.z - G.z) * fz), // toward the camera side
              d = Math.hypot(q.x - G.x, q.z - G.z);
            if (d > 16) continue;
            if (ddz > -1 && d < q.T.body + 6 && !(q.y > 2)) xr = 1;
            if (CHASING.has(q.st) || q.st === 'win' || q.st === 'giveup') bh = Math.max(bh, clamp(ddz / 5, 0, 1) * clamp((16 - d) / 4, 0, 1));
          }
          let under = 0;
          for (let i = 1; i <= S.gate; i++) if (G.z < ZN[i].gz + 1.5 && G.z > ZN[i].gz - 7) under = 1;
          if (LINT) LINT.material.opacity = damp(LINT.material.opacity, under ? 0.22 : 1, 8, rdt);
          CAM.xr = damp(CAM.xr || 0, xr, 6, rdt);
          const ch = nearestChaser();
          if (ch) {
            const ddx = ch.x - G.x,
              ddz = ch.z - G.z,
              d = Math.hypot(ddx, ddz);
            if (d < 16) {
              const w = (0.12 + 0.28 * (1 - d / 16)) * (1 - 0.7 * bh);
              tx += ddx * w;
              tz += ddz * w;
              zoom = 1.08 + 0.1 * (1 - d / 16) * (ch.type === 'raptor' ? 0.5 : 1);
            }
          }
          CAM.bh = damp(CAM.bh || 0, bh, 3, rdt);
          tx = clamp(tx, -6.2, 6.2);
          camLookT.set(tx, 0.8, tz);
          const back = (11 - 6.5 * CAM.bh) * zoom;
          camPosT.set(tx - fx * back, (14 + 5 * CAM.bh) * zoom, tz - fz * back);
          keepHeroInBox(camPosT, camLookT);
          CAM.glide = Math.max(0, CAM.glide - rdt);
          k = CAM.glide > 0 ? 3.4 : 6.5;
        }
        if (HERO) {
          const o = state === 'play' ? 0.55 * (CAM.xr || 0) : 0;
          HERO.xr.visible = o > 0.01;
          HERO.xr.material.opacity = o;
        }
        
        const a = 1 - Math.exp(-k * rdt);
        if (CAM.lock && S.cam && state === 'play') {
          camPos.copy(camPosT);
          camLook.copy(camLookT);
        } else {
          camPos.lerp(camPosT, a);
          camLook.lerp(camLookT, a);
        }
        CAM.lock = false;
        // the damped rig may lag a dash: pull it back at once if the hero would leave the safe box
        if (state === 'play' && S.cam && camPos.distanceTo(camPosT) > 18) {
          camPos.copy(camPosT); // teleport (respawn, rebirth): cut
          camLook.copy(camLookT);
        } else if (state === 'play' && !S.cam && !CAM.glide && keepHeroInBox(camPos, camLook, true) === 'far') {
          camPos.copy(camPosT); // cut straight to the hero instead of gliding across the map
          camLook.copy(camLookT);
        }
        cam.position.copy(camPos);
        G.shake = Math.max(0, G.shake - rdt * 2.4);
        const tr_ = G.shake * G.shake;
        if (tr_ > 0.001) {
          cam.position.x += rand(-1, 1) * tr_ * 0.7;
          cam.position.y += rand(-1, 1) * tr_ * 0.5;
        }
        cam.lookAt(camLook);
        G.fovK = damp(G.fovK, 0, 5, rdt);
        const fovT = (S.cam && state === 'play' ? 62 : 50) + G.fovK * 5;
        if (Math.abs(cam.fov - fovT) > 0.02) {
          cam.fov = fovT;
          cam.updateProjectionMatrix();
        }
        const ts = 34 / sun.shadow.mapSize.x;
        SUNX = Math.round(camLook.x / ts) * ts; // texel-snapped; applied in loop() only on frames that redraw the shadow map
        SUNZ = Math.round(camLook.z / ts) * ts;
        sky.position.copy(cam.position);
      }

      // ================= ambient world animation =================
      const VENTS = [
        [62, 49, -150], // the big volcano's crater (smoke must rise from it, not float in the sky)
        [-7.8, 1.3, -50],
        [8.2, 1.3, -58],
      ];
      let fireflyT=2.5,mistT=2,pollenT=3;
      let fernParent=null,fernTmp=null,fernMat=null;
      function parentFern(f){fernParent.position.set(f.x,0,f.z);fernParent.scale.setScalar(f.s);return fernParent;}
      function worldUpdate(dt) {
        for(const f of FERN_DATA){if(!f.mesh||!f.mesh.parent.visible)continue;const p=parentFern(f);p.updateMatrix();for(let j=0;j<5;j++){fernTmp.position.set(Math.sin(j/5*6.283)*.5,.35,Math.cos(j/5*6.283)*.5);fernTmp.rotation.set(-.6+Math.sin(gameT*1.1+f.phase+j)*.05,j/5*6.283+f.phase,Math.sin(gameT*.9+f.phase)*.07);fernTmp.scale.set(.35,.08,1.4);fernTmp.updateMatrix();fernMat.multiplyMatrices(p.matrix,fernTmp.matrix);f.mesh.setMatrixAt(f.start+j,fernMat);}f.mesh.instanceMatrix.needsUpdate=true;}
        fireflyT-=dt;
        if(state==='play'&&fireflyT<=0){fireflyT=2.4+Math.random()*2.4;const Z=ZN.reduce((a,b)=>Math.hypot(b.nest.x-G.x,b.nest.z-G.z)<Math.hypot(a.nest.x-G.x,a.nest.z-G.z)?b:a,ZN[0]);if(Math.hypot(Z.nest.x-G.x,Z.nest.z-G.z)<15)burst(Z.nest.x+rand(-1.5,1.5),1.4,Z.nest.z+rand(-1,1),LOWFX?1:2,'#d9ff9a',.35,.12,.06,1.8,0);}
        if(WATERFALL){WATERFALL.material.opacity=.29+Math.sin(gameT*3.1)*.045;mistT-=dt;if(state==='play'&&zoneOf(G.z)===1&&mistT<=0&&Math.hypot(G.x+8.75,G.z+34)<18){mistT=1.2;burst(-8.75+rand(-.8,.8),.28,-34+rand(-.5,.5),LOWFX?1:3,'#c8f7f4',.3,.12,.08,1.5,0);}}
        pollenT-=dt;if(state==='play'&&pollenT<=0){pollenT=2.7+Math.random()*2;const Z=ZN.reduce((a,b)=>Math.hypot(b.nest.x-G.x,b.nest.z-G.z)<Math.hypot(a.nest.x-G.x,a.nest.z-G.z)?b:a,ZN[0]);if(Z.i<=1&&Math.hypot(Z.nest.x-G.x,Z.nest.z-G.z)<14)burst(Z.nest.x+rand(-2,2),1+rand(0,1.2),Z.nest.z+rand(-2,2),LOWFX?1:2,'#fff0a4',.18,.08,.04,2.2,0);}
        const sp_ = smoke.userData.p;
        for (let i = 0; i < sp_.length; i++) {
          const p = sp_[i],
            v = VENTS[i < 7 ? 0 : i < 9 ? 1 : 2],
            big = i < 7;
          p.t = (p.t + dt * (big ? 0.06 : 0.25)) % 1;
          dummy.position.set(v[0] + (big ? Math.sin(i * 2.1) * 3 + p.t * 10 : Math.sin(i + p.t * 4) * 0.4), v[1] + p.t * (big ? 30 : 5), v[2] + (big ? Math.cos(i) * 2 : 0));
          dummy.rotation.set(i, i * 0.7, 0);
          // vent puffs only near their vents (from afar they read as a grey ball floating in the sky)
          dummy.scale.setScalar(big ? 4 + p.t * 9 : Math.abs(camLook.z - v[2]) < 30 ? 0.4 + p.t * 1.4 : 0);
          dummy.updateMatrix();
          smoke.setMatrixAt(i, dummy.matrix);
        }
        smoke.instanceMatrix.needsUpdate = true;
        lavaGlow.material.color.setScalar(0.8 + Math.sin(gameT * 2.2) * 0.2);
        // glowing chevrons: toward the base while carrying, toward the first nest for new players
        const guide = state === 'play' && G.mode === 'free' && (G.carry.length > 0 || S.coach.grab < 3);
        const op = damp(pathArrows.material.opacity, guide ? 0.85 : 0, 6, dt);
        pathArrows.material.opacity = op;
        pathArrows.visible = op > 0.02;
        if (pathArrows.visible) {
          const home_ = G.carry.length > 0,
            ex = home_ ? clamp(G.x, -6, 6) * 0.5 : NEST.x,
            zk = zoneOf(G.z),
            ez = home_ ? (zk > 0 ? ZN[zk].gz + 1 : SAFE_Z + 1) : NEST.z + 2.6,
            ex2 = home_ && zk > 0 ? 0 : ex,
            dx = ex2 - G.x,
            dz = ez - G.z,
            d = Math.max(0.01, Math.hypot(dx, dz)),
            yaw = Math.atan2(dx, dz),
            n = pathArrows.count;
          for (let i = 0; i < n; i++) {
            const k = ((i + ((gameT * 1.6) % 1)) / n) * Math.min(1, d / 12),
              dd = 1.3 + k * (d - 1.3);
            dummy.position.set(G.x + (dx / d) * dd, 0.07, G.z + (dz / d) * dd);
            dummy.rotation.set(0, yaw, 0);
            const s = dd < d - 0.5 ? 1 : 0;
            dummy.scale.set(s, s, s);
            dummy.updateMatrix();
            pathArrows.setMatrixAt(i, dummy.matrix);
          }
          pathArrows.instanceMatrix.needsUpdate = true;
        }
        safeLine.material.opacity = 0.6 + Math.sin(gameT * 4) * 0.25;
        // camera-occlusion fade: the arch beam turns see-through while the hero (or mama rex) is right behind it
        const rx = REX();
        const behind = state === 'play' && ((G.z < SAFE_Z + 0.5 && G.z > SAFE_Z - 5.5 && Math.abs(G.x) < 5) || (CHASING.has(rx.st) && rx.z > SAFE_Z - 7));
        archMesh.material.opacity = damp(archMesh.material.opacity, behind ? 0.25 : 1, 8, dt);
        archMesh.material.depthWrite = archMesh.material.opacity > 0.95;
        // volcano embers while the hero is there
        const zh = zoneOf(G.z);
        if (zh === 2 && Math.random() < dt * 6) burst(G.x + rand(-8, 8), 0.2, G.z + rand(-10, 4), 1, '#ff8a2e', 0.6, 2.5, 0.08, 1.4, -0.5);
        if (zh === 4 && state === 'play' && S.coach.crystal < 1) {
          S.coach.crystal++;
          toast(tr('cCrystal'));
        }
        if (zh === 3 && state === 'play' && S.coach.ice < 1) {
          S.coach.ice++;
          toast(tr('cIce'));
        }
        if (zh === 3 && state === 'play' && Math.random() < dt * 14) burst(G.x + rand(-9, 9), 7, G.z + rand(-12, 5), 1, '#ffffff', 0.4, 0, 0.1, 2.6, 2.2);
      }

      // ================= panels =================
      const canUpgrade = () => UPG.some((u, i) => S.up[i] < u.max && S.cash >= upCost(i, S.up[i]));
      function openPanel(id) {
        
        if (panel) $(panel).classList.remove('on');
        panel = id;
        if (id === 'pShop') {
          S.coach.shop++;
          if (rebNew()) S.coach.reb++;
          buildShop();
        }
        if (id === 'pDino') {
          if (S.newD) S.coach.idx++;
          buildDino();
        }
        if (id === 'pDay') {
          S.coach.daily++;
          buildDay();
        }
        $(id).classList.add('on');
        IN.joy = null;
        IN.cam = null;
        IN.jx = IN.jy = 0;
        $('joy').classList.remove('on');
        if (AC && bgmF) bgmF.frequency.setTargetAtTime(900, AC.currentTime, 0.1);
      }
      function closePanel() {
        if (!panel) return;
        
        $(panel).classList.remove('on');
        panel = null;
        if (AC && bgmF) bgmF.frequency.setTargetAtTime(5200, AC.currentTime, 0.1);
      }
      function buildShop() {
        const L = $('shopL');
        L.innerHTML = '';
        UPG.forEach((u, i) => {
          const l = S.up[i],
            mx = l >= u.max,
            c = upCost(i, l);
          const row = document.createElement('div');
          row.className = 'row';
          row.innerHTML = `<div class="ri">${u.ic}</div><div class="rt"><div class="rn"></div><div class="rd"></div></div>`;
          row.querySelector('.rn').innerHTML = `${tr(u.k)} <span class="num">${tr('lv')} ${l}</span>`;
          row.querySelector('.rd').textContent =
            i === 0 ? tr('u0d', '0.34') : i === 1 ? tr('u1d', mx ? bagCap() : bagCap() + 1) : i === 2 ? tr('u2d', mx ? penSlots() : penSlots() + 1) : tr('u3d', (1.3 - 0.12 * (mx ? l : l + 1)).toFixed(2));
          const b = document.createElement('button');
          b.className = 'bt' + (mx || S.cash < c ? ' off' : '');
          b.innerHTML = mx ? tr('max') : `<i class="coin"></i><span class="num">${fmt(c)}</span>`;
          tap(b, () => {
            if (mx || S.cash < c) {
              SFX.no();
              if (!mx) toast(tr('need', fmt(c - S.cash)));
              return;
            }
            S.cash -= c;
            S.up[i]++;
            S.coach.buy++;
            SFX.buy();
        funnel('buy');
            cashPop();
            burst(G.x, 1.2, G.z, 18, i ? '#c98d4e' : '#7ff3ff', 4, 4, 0.12, 0.5);
            ring(G.x, G.z, '#ffe14a', 0.5, 2.4, 0.4);
            save();
            buildShop();
          });
          row.appendChild(b);
          L.appendChild(row);
        });
        
        // rebirth row (needs Frozen): two taps to confirm
        const can = S.gate >= 3,
          rc = rebCost(),
          mul = Math.pow(2, S.reb + 1),
          rr = document.createElement('div');
        rr.className = 'row rb';
        rr.innerHTML = '<div class="ri">🔄</div><div class="rt"><div class="rn"></div><div class="rd"></div></div>';
        rr.querySelector('.rn').textContent = tr('reb') + ' ×' + fmt(mul);
        rr.querySelector('.rd').textContent = tr('rebD', fmt(mul));
        const rb = document.createElement('button'),
          armed = rebArm > performance.now();
        rb.className = 'bt' + (!can || S.cash < rc ? ' off' : '');
        if (!can) rb.textContent = '🔒 ' + tr('z3');
        else if (armed) rb.textContent = tr('rebSure');
        else rb.innerHTML = `<i class="coin"></i><span class="num">${fmt(rc)}</span>`;
        tap(rb, () => {
          if (!can) {
            SFX.no();
            return toast(tr('rebLock', tr('z3')));
          }
          if (S.cash < rc) {
            SFX.no();
            return toast(tr('need', fmt(rc - S.cash)));
          }
          if (rebArm < performance.now()) {
            rebArm = performance.now() + 3000;
            SFX.click();
            return buildShop();
          }
          rebArm = 0;
          closePanel();
          doRebirth();
        });
        rr.appendChild(rb);
        L.appendChild(rr);
      }
      function buildDino() {
        S.newD = 0;
        const L = $('dinoL');
        L.innerHTML = '';
        let f = 0;
        SP.forEach((s, i) => {
          const n = S.own[i];
          if (n) f++;
          if (i % 5 === 0) {
            // biome header: its mamas + how many of its 5 dinos you own
            const z = i / 5,
              h = document.createElement('div'),
              got = S.own.slice(i, i + 5).filter(Boolean).length;
            h.className = 'bh' + (z > S.gate ? ' lk' : '');
            h.style.borderColor = RCOL[z];
            h.innerHTML = '<b></b><i class="num"></i>';
            h.querySelector('b').textContent = (z > S.gate ? '🔒 ' : BIC[z] + ' ') + tr('z' + z) + ' · ' + MAMAS[z].map((g) => tr(g)).join(' & ');
            h.querySelector('i').textContent = got + '/5';
            L.appendChild(h);
          }
          const c = document.createElement('div');
          c.className = 'cell' + (n ? '' : ' lk');
          c.style.borderColor = RCOL[s[1]];
          c.innerHTML = `<img src="${THUMB[i] || ''}" alt=""><div class="cn"></div>${n ? `<div class="cc num sx">x${fmt(n)}</div>` : ''}${S.bud === i ? '<div class="bd">🐾</div>' : ''}`;
          if (n)
            tap(c, () => {
              if (S.bud === i) return;
              setBuddy(i, true);
              SFX.buy();
        funnel('buy');
              buildDino();
            });
          c.querySelector('.cn').textContent = n ? spn(i) + (S.mm[i] > 1 ? ' ✨' : '') : tr('r' + s[1]);
          L.appendChild(c);
        });
        $('dinoSub').textContent = tr('found', f) + ' · ' + (S.bud >= 0 ? tr('budPerk', spn(S.bud), budPerk()) : tr('budPick'));
      }
      let dayTab = 'd',
        rankReq = 0;
      function flyUp(el, txt) {
        const r = el.getBoundingClientRect(),
          st = stage.getBoundingClientRect();
        floatTxt(txt, (r.left + r.width / 2 - st.left) / SCALE, (r.top - st.top) / SCALE, '#ffe14a', true);
      }
      function buildDay() {
        dailyRoll();
        $('tbD').classList.toggle('on', dayTab === 'd');
        $('tbR').classList.toggle('on', dayTab === 'r');
        $('vD').style.display = dayTab === 'd' ? '' : 'none';
        $('vR').style.display = dayTab === 'r' ? '' : 'none';
        if (dayTab === 'r') return buildRanks();
        const st = stkState(),
          K = $('stk');
        K.innerHTML = '';
        for (let k = 0; k < 7; k++) {
          const R_ = STK[k],
            t = document.createElement('div');
          t.className = 'dt' + (k < st.n ? ' done' : '') + (st.can && k === st.n ? ' now' : '');
          t.innerHTML = '<b></b>' + (R_[0] === 'c' ? '<i>🪙</i><s class="num"></s>' : `<i class="eg" style="background:${EGGC[R_[1]]};border-color:${RCOL[R_[1]]}"></i>` + (k === 6 ? '<s>👑</s>' : ''));
          t.querySelector('b').textContent = tr('dayN', k + 1);
          if (R_[0] === 'c') t.querySelector('s').textContent = fmt(stkCoins(k));
          K.appendChild(t);
        }
        $('bClaim').className = 'bt bc' + (st.can ? '' : ' wait');
        setTxt('bClaim', st.can ? tr('claim') : '⏱ ' + tr('nextIn', fmtT(nextDayMs())));
        const L = $('qL');
        L.innerHTML = '';
        S.q.t.forEach((k, i) => {
          const row = document.createElement('div'),
            pr = Math.min(S.q.p[i], S.q.g[i]),
            done = pr >= S.q.g[i];
          row.className = 'row';
          row.innerHTML = `<div class="ri">${QIC[k]}</div><div class="rt"><div class="rn"></div><div class="qb"><i></i><span class="num"></span></div></div>`;
          row.querySelector('.rn').textContent = tr(QP[k][0], S.q.g[i]);
          row.querySelector('.qb i').style.transform = 'scaleX(' + (pr / S.q.g[i]).toFixed(3) + ')';
          row.querySelector('.qb span').textContent = pr + '/' + S.q.g[i];
          const bt = document.createElement('button');
          bt.className = 'bt' + (S.q.c[i] || !done ? ' off' : '');
          bt.innerHTML = S.q.c[i] ? '✓' : `<i class="coin"></i><span class="num">${fmt(qReward())}</span>`;
          tap(bt, () => {
            const v = claimQuest(i);
            if (!v) return SFX.no();
            flyUp(bt, '+' + fmt(v));
            buildDay();
          });
          row.appendChild(bt);
          L.appendChild(row);
        });
        const z0 = gnZone(),
          z1 = gnZone(dayIdx() + 1);
        $('gnL').textContent = (S.gn === dayIdx() ? '✓ ' : '') + tr('gnToday', tr('z' + z0)) + (z1 !== z0 ? ' · ' + tr('gnTom', tr('z' + z1)) : '');
      }
      async function buildRanks(refresh) {
        const V = $('vR'),
          id = ++rankReq;
        if (!refresh) V.innerHTML = '<div class="sub">…</div>'; // live refresh keeps the old list until the new one lands
        let d = null;
        try {
          const l = window.lib;
          await withTO(lbSubmit(), 1500);
          const r = l && l.getTopNEntriesFromLeaderboard ? await withTO(l.getTopNEntriesFromLeaderboard(10), 3000) : null;
          d = r && r.data ? r.data : r;
        } catch (_) {}
        if (id !== rankReq || panel !== 'pDay' || dayTab !== 'r') return;
        if (refresh && !d) return;
        V.innerHTML = '';
        const add = (cls, txt) => {
          const e = document.createElement('div');
          e.className = cls;
          e.textContent = txt;
          V.appendChild(e);
          return e;
        };
        add('sub rh', '🌍 ' + tr('rankG'));
        add('sub rh', tr('power') + ': ' + fmt(S.earn));
        const E = d && Array.isArray(d.entries) ? d.entries.slice(0, 10) : [],
          me = d && d.userUsername,
          ur = d && Number(d.userRank) > 0 ? Number(d.userRank) : 0;
        const row = (rk, nm, sc, mine, pic) => {
          const r = document.createElement('div');
          r.className = 'rr' + (mine ? ' me' : '');
          r.innerHTML = '<b class="num"></b><span class="rnm"></span><span class="num rsc"></span>';
          r.children[0].textContent = rk;
          r.insertBefore(avatarEl(pic, nm), r.children[1]);
          r.children[2].textContent = lbName(nm);
          r.children[3].textContent = fmt(sc);
          V.appendChild(r);
        };
        // the player always sees their own row: highlighted in the top 10, else pinned below it
        let shown = false;
        E.forEach((e, i) => {
          const nm = (e && (e.username || e.userUsername || e.name)) || '???',
            mine = me ? nm === me : ur === i + 1;
          shown = shown || mine;
          row('#' + (i + 1), nm, Number(e && e.score) || 0, mine, e && e.profilePicture);
        });
        if (!shown) row(ur ? '#' + ur : '—', me || tr('me'), S.earn, true);
        if (MODE === 'edit') add('sub', tr('rankLive'));
        else if (!E.length) add('sub', tr('rankE'));
      }
      tap($('bDay'), () => {
        SFX.click();
        dayTab = 'd';
        openPanel('pDay');
      });
      tap($('tbD'), () => {
        SFX.click();
        dayTab = 'd';
        buildDay();
      });
      tap($('tbR'), () => {
        SFX.click();
        dayTab = 'r';
        S.coach.rank++;
        buildDay();
      });
      // the global board stays live while it is on screen
      setInterval(() => panel === 'pDay' && dayTab === 'r' && !document.hidden && buildRanks(true), 10e3);
      tap($('bClaim'), () => {
        const v = claimDay();
        if (!v) return SFX.no();
        const st = STK[S.day.n - 1];
        flyUp($('bClaim'), st[0] === 'c' ? '+' + fmt(v) : '🥚!');
        buildDay();
        // let the reward land in the world (egg drop / banner) unless a quest is still waiting
        if (!S.q.t.some((k, i) => S.q.p[i] >= S.q.g[i] && !S.q.c[i])) setTimeout(() => panel === 'pDay' && closePanel(), 700);
      });
      document.querySelectorAll('.panel').forEach((p) => {
        tap(p.querySelector('.x'), () => {
          SFX.click();
          closePanel();
        });
        let down = false;
        p.addEventListener('pointerdown', (e) => {
          down = e.target === p;
        });
        p.addEventListener('pointerup', (e) => {
          if (down && e.target === p) {
            SFX.click();
            closePanel();
          }
          down = false;
        });
      });
      tap($('bShop'), () => {
        SFX.click();
        openPanel('pShop');
      });
      // tapping the letterbox (outside the stage) also closes an open panel
      document.addEventListener('pointerup', (e) => {
        if (panel && !stage.contains(e.target)) {
          SFX.click();
          closePanel();
        }
      });
      tap($('goal'), () => {
        SFX.click();
        openPanel('pShop');
      });
      tap($('bDino'), () => {
        SFX.click();
        openPanel('pDino');
      });
      tap($('bSet'), () => {
        SFX.click();
        openPanel('pSet');
      });
      tap($('tgSnd'), () => setSnd(!S.snd));
      tap($('tgCam'), () => setCam(!S.cam));
      tap($('tgFps'), () => setFps(!S.fps));
      tap($('tgVib'), () => setVib(!S.vib));
      tap($('bPlay'), () => startPlay());
      tap($('hatchShareBtn'), () => shareHatch());
      tap($('paradeChip'), () => claimParade());
      $('bDash').addEventListener('pointerdown', () => {
        audioInit();
        CO.idleT = 0;
        doDash();
      });

      // ================= coach: always points at the next useful action =================
      const CO = { key: '', x: -1, y: -1, a: 999, idleT: 0, rk: '', rt: 0, r: null };
      const AKEY = { raptor: 'aR', ankylo: 'aA', spino: 'aS', trike: 'aT', bronto: 'aB' };
      function coachShow(key, text, x, y, mode, ang) {
        const c = $('coach');
        if (CO.key !== key) {
          CO.key = key;
          $('cTip').textContent = text;
          c.classList.toggle('world', mode === 'world');
          const H = $('cHand').style,
            T = $('cTip').style;
          $('cHand').textContent = mode === 'above' ? '👇' : mode === 'left' ? '👉' : '👆';
          H.left = mode === 'left' ? '-44px' : '-18px';
          H.top = mode === 'above' ? '-40px' : mode === 'left' ? '-18px' : mode === 'on' ? '-6px' : '2px';
          T.display = mode === 'on' || !text ? 'none' : '';
          T.left = mode === 'left' ? '-48px' : '0px';
          T.top = mode === 'above' ? '-70px' : mode === 'left' ? '-12px' : mode === 'world' ? '-64px' : '40px';
          T.transform = mode === 'left' ? 'translateX(-100%)' : 'translateX(-50%)';
        }
        c.classList.add('on');
        const X = Math.round(mode === 'left' || mode === 'on' ? x : clamp(x, 70, 335)),
          Y = Math.round(y);
        if (X !== CO.x || Y !== CO.y) {
          CO.x = X;
          CO.y = Y;
          c.style.transform = 'translate(' + X + 'px,' + Y + 'px)';
        }
        const A = Math.round(ang === undefined ? 0 : ang);
        if (A !== CO.a) {
          CO.a = A;
          $('cArrow').style.transform = 'rotate(' + A + 'deg)';
        }
      }
      function coachHide() {
        if (!CO.key) return;
        CO.key = '';
        CO.rk = '';
        $('coach').classList.remove('on');
      }
      function coachEl(key, el, text, mode) {
        if (!el) return coachHide();
        const now = performance.now();
        if (CO.rk !== key || now - CO.rt > 400) {
          const r = el.getBoundingClientRect(),
            st = stage.getBoundingClientRect();
          CO.r = { x: (r.left + r.width / 2 - st.left) / SCALE, l: (r.left - st.left) / SCALE, rr: (r.right - st.left) / SCALE, t: (r.top - st.top) / SCALE, b: (r.bottom - st.top) / SCALE };
          CO.rk = key;
          CO.rt = now;
        }
        const R_ = CO.r,
          m = mode || (R_.x > SW - 105 ? 'left' : R_.b > 600 ? 'above' : 'below');
        if (m === 'left') coachShow(key, text, R_.l - 2, (R_.t + R_.b) / 2, m);
        else if (m === 'on') coachShow(key, text, R_.rr - 4, R_.b - 10, m); // hand at the bottom-right corner, label text stays readable
        else coachShow(key, text, R_.x, m === 'above' ? R_.t + 4 : R_.b - 6, m);
      }
      // world pointer: arrow above the target; clamped to the screen edge (and rotated) when off-screen
      function coachWorld(key, x, y, z, text) {
        tmpV.set(x, y, z).project(cam);
        let sx = ((tmpV.x + 1) * SW) / 2,
          sy = (1 - tmpV.y) * 360;
        if (tmpV.z > 1) {
          sx = SW - sx;
          sy = 720 + 200;
        }
        const x0 = 46,
          x1 = SW - 46,
          y0 = 150,
          y1 = 560;
        if (sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1) return coachShow(key, text, sx, sy - 6, 'world', 0);
        const cx = clamp(sx, x0, x1),
          cyy = clamp(sy, y0, y1),
          a = (Math.atan2(sy - cyy, sx - cx) * 180) / Math.PI - 90;
        coachShow(key, text, cx, cyy + (sy > y1 ? -10 : 34), 'world', a);
      }
      function coachUpdate(rdt) {
        if (!loaded || state === 'load') return;
        CO.idleT += rdt;
        const idle = CO.idleT > 5;
        const biter = GD.find((q) => (q.st === 'bite' && q.t < q.T.tel + 0.05) || (q.st === 'stomp' && q.t < 0.6) || (q.st === 'howl' && q.t < 0.8)),
          hot = !!biter;
        $('bDash').classList.toggle('hot', hot && G.dashCD <= 0);
        if (panel === 'pShop') {
          if (rebNew() && S.coach.reb <= 2) return coachEl('rebB', $('shopL').querySelector('.rb .bt'), '', 'on');
          const b = $('shopL').querySelector('.bt:not(.off):not(#cgRwB)') /* the coach never points at an ad */;
          if (b && S.coach.buy < 6) return coachEl('buy', b, tr('cBuy'), 'on');
          return coachHide();
        }
        if (panel === 'pDay') {
          if (S.coach.daily < 5 && dayTab === 'd') {
            if (stkState().can) return coachEl('claim', $('bClaim'), '', 'on');
            const qb = $('qL').querySelector('.bt:not(.off)');
            if (qb) return coachEl('qclaim', qb, '', 'on');
          }
          if (dayTab === 'd' && S.coach.rank < 1 && !stkState().can && !$('qL').querySelector('.bt:not(.off)')) return coachEl('rank', $('tbR'), '', 'on');
          return coachHide();
        }
        if (panel) return coachHide();
        if (state === 'title') return coachHide();
        if (G.mode !== 'free') return coachHide();
        const ak = !biter ? '' : biter.type === 'bronto' ? (biter.st === 'stomp' ? 'aB' : '') : biter.type === 'king' ? (biter.st === 'stomp' ? 'aK' : biter.st === 'howl' ? 'aH' : '') : AKEY[biter.type] || '';
        if (ak && !S.coach[ak]) {
          S.coach[ak] = 1;
          biter.gT = performance.now();
          slowmo(0.45, 0.8);
          save();
        }
        const fresh = hot && performance.now() - (biter.gT || -1e9) < 1600; // this attack only, real time (slow-mo stretches game time)
        if (fresh) return coachEl('dash' + ak, $('bDash'), tr(ak === 'aK' || ak === 'aB' ? 'cStomp' : ak === 'aH' ? 'cHowl' : ak === 'aT' ? 'cCharge' : 'cDodge'), 'left');
        if (hot && (S.coach.dash <= 4 || biter.forced)) return coachEl('dash', $('bDash'), tr('cTap'), 'left');
        if (banBusy) return coachHide(); // one message at a time: banners win over the pointer
        if (raidLive()) return coachWorld('raid', RAID.x, 2.6, RAID.z, tr('cRaid'));
        if (G.carry.length && (S.coach.base < 4 || idle)) return coachWorld('base', clamp(G.x, -5, 5) * 0.5, 1.2, SAFE_Z + 1.2, tr('cBase'));
        if (VAULT.on && VAULT.st === 'wait') return coachWorld('vault', VAULT.x, 1.9, VAULT.z, tr('collect'));
        const inBase = G.z > SAFE_Z - 3;
        const pe = PAD.findIndex((p, i) => p && p.m && !warming(i));
        if (pe >= 0 && inBase && (S.coach.hatch < 12 || idle)) {
          const [sx, sy] = proj(PADS[pe].x, 0.5, PADS[pe].z);
          return coachShow('hatch' + pe, tr('cHatch'), sx, sy + 4, 'below');
        }
        const wi = PAD.findIndex((p, i) => p && p.m && warming(i));
        if (wi >= 0 && inBase && S.coach.inc < 5) {
          S.coach.inc += rdt;
          const [sx, sy] = proj(PADS[wi].x, 0.5, PADS[wi].z);
          return coachShow('inc', tr('cWarm'), sx, sy + 4, 'below');
        }
        if (S.newD && S.coach.idx < 2 && inBase) return coachEl('idx', $('bDino'), tr('newDino'));
        if (inBase && rebNew() && S.coach.reb < 2) return coachEl('reb', $('bShop'), tr('cReb'));
        if (inBase && canUpgrade() && (S.coach.buy < 3 || idle)) return coachEl('shop', $('bShop'), tr('cUp'));
        if (inBase && S.hatched >= 2 && dailyBadge() && (S.coach.daily < 3 || idle)) return coachEl('daily', $('bDay'), tr('cDaily'));
        if (inBase && S.coach.coin < 4) {
          let best = null,
            bd = 1e9;
          for (const c of COINS)
            if (c.on && c.st === 'g') {
              const d = (c.x - G.x) ** 2 + (c.z - G.z) ** 2;
              if (d < bd) (bd = d), (best = c);
            }
          if (best) return coachWorld('coin', best.x, 1.1, best.z, tr('cCoins'));
        }
        // a gate the player can afford right now
        if (S.gate < ZN.length - 1 && S.cash >= ZN[S.gate + 1].price && !G.carry.length && (S.coach.gate < 3 || idle)) return coachWorld('gate', 0, 2.5, ZN[S.gate + 1].gz + 1.2, tr('cGate', tr('z' + (S.gate + 1))));
        const eggs = [];
        for (const Z of ZN) if (Z.i <= S.gate) eggs.push(...Z.eggs);
        if (!G.carry.length && !anyChase())
          for (const e of eggs) {
            const k = e.mut ? 'mutE' : e.gold ? 'goldE' : '';
            if (!k || S.coach[k] >= 12 || Math.hypot(e.x - G.x, e.z - G.z) > 40) continue;
            S.coach[k] += rdt;
            return coachWorld(k, e.x, 1.6, e.z, tr(e.mut ? 'gnEgg' : 'gold'));
          }
        if (!G.carry.length && eggs.length && !anyChase() && (S.coach.grab < 4 || idle)) {
          let best = eggs[0],
            bd = 1e9;
          for (const e of eggs) {
            const d = (e.x - G.x) ** 2 + (e.z - G.z) ** 2;
            if (d < bd) (bd = d), (best = e);
          }
          return coachWorld('grab', best.x, 1.6, best.z, tr('cGrab'));
        }
        coachHide();
      }

      // ================= HUD (DOM writes only when values change, every 3rd frame) =================
      const STY = {},
        TXT = {};
      function setSty(id, k, v) {
        const key = id + k;
        if (STY[key] === v) return;
        STY[key] = v;
        $(id).style[k] = v;
      }
      function setTxt(id, v) {
        if (TXT[id] === v) return false;
        TXT[id] = v;
        $(id).textContent = v;
        return true;
      }
      // long text (other languages, big numbers) shrinks its font to the room it has instead of spilling into its neighbours
      const _rg = document.createRange(),
        FITC = new Map();
      function fitTxt(el, max) {
        if (!el) return;
        const key = (el.id || el.className) + '|' + max + '|' + el.textContent;
        if (FITC.has(key)) return void (el.style.fontSize = FITC.get(key));
        el.style.fontSize = '';
        const ow = el.offsetWidth;
        if (!ow) return;
        // width of the glyphs themselves (not of a stretched box), in layout px (undo stage/animation scale)
        _rg.selectNodeContents(el);
        const w = _rg.getBoundingClientRect().width / (el.getBoundingClientRect().width / ow);
        if (w > max) el.style.fontSize = ((parseFloat(getComputedStyle(el).fontSize) * max) / w).toFixed(1) + 'px';
        if (FITC.size < 400) FITC.set(key, el.style.fontSize);
      }
      // top bar: the goal card stays centred while it can, and slides/shrinks away from a growing coin pill
      const HW = {};
      function topLayout() {
        const ipsEl = $('ips');
        ipsEl.style.display = '';
        let pw = $('cashP').offsetWidth;
        const R = SW - 10 - 36 - 8;
        if (10 + pw + 8 + 124 > R) {
          ipsEl.style.display = 'none';
          pw = $('cashP').offsetWidth;
        }
        let x = (SW - 150) / 2,
          w = 150;
        if (x < 10 + pw + 8) x = 10 + pw + 8;
        if (x + w > R) w = Math.max(124, R - x);
        setSty('goal', 'left', x + 'px');
        setSty('goal', 'width', w + 'px');
        fitTxt($('goalT'), w - 50);
      }
      const setOp = (id, v) => setSty(id, 'opacity', String(Math.round(v * 50) / 50));
      const ips = () => {
        let s = 0;
        for (const [sp_, m] of S.pen) s += RB[SP[sp_][1]] * PEN * MUT[m][1];
        return s * coinMul();
      };
      let cashShown = 0,
        lastCash = 0;
      function hud(dt) {
        paradeHud();
        const shareSafe=state==='play'&&!anyChase()&&!G.carry.length&&performance.now()<hatchShareUntil;
        if(hatchShareData)$('hatchShare').classList.toggle('on',shareSafe);
        cashShown += (S.cash - cashShown) * 0.4;
        if (Math.abs(S.cash - cashShown) < 1) cashShown = S.cash;
        setTxt('cash', fmt(cashShown));
        const iv = ips();
        setTxt('ips', iv > 0 ? '+' + (iv < 10 ? (Math.round(iv * 10) / 10).toString() : fmt(iv)) + '/s' : '');
        cashPopT -= dt;
        $('cashP').classList.toggle('pop', cashPopT > 0);
        // one core progress card: the cheapest upgrade still available
        let gi = 0,
          cost = Infinity;
        for (let i = 0; i < UPG.length; i++) {
          const c = upCost(i, S.up[i]);
          if (c < cost) (cost = c), (gi = i);
        }
        let gIcon = UPG[gi].ic,
          gLv = tr('lv') + ' ' + (S.up[gi] + 1);
        if (S.gate < ZN.length - 1 && ZN[S.gate + 1].price <= cost * 1.6) {
          cost = ZN[S.gate + 1].price;
          gIcon = '🔒';
          gLv = tr('z' + (S.gate + 1));
        }
        const kk = cost === Infinity ? 1 : clamp(S.cash / cost, 0, 1);
        setTxt('goalI', gIcon);
        setSty('goalF', 'transform', 'scaleX(' + kk.toFixed(3) + ')');
        setTxt('goalT', kk >= 1 ? gLv + ' ✓' : fmt(S.cash) + '/' + fmt(cost));
        const lk = TXT.cash.length + ':' + TXT.ips.length + ':' + TXT.goalT.length + ':' + lang;
        if (lk !== HW.lk) (HW.lk = lk), topLayout();
        $('goal').classList.toggle('ready', kk >= 1 && state === 'play');
        $('dShop').classList.toggle('on', canUpgrade());
        $('dDay').classList.toggle('on', dailyBadge());
        if (S.cash > lastCash) S.earn += S.cash - lastCash;
        lastCash = S.cash;
        if (panel === 'pDay' && dayTab === 'd' && !stkState().can) setTxt('bClaim', '⏱ ' + tr('nextIn', fmtT(nextDayMs())));
        // incubator timers over Legendary+ pads
        for (let i = 0; i < 4; i++) {
          const p = PAD[i],
            id = 'pl' + i,
            show = state === 'play' && !panel && p && p.m && S.padT[i] > 0;
          $(id).classList.toggle('on', !!show);
          if (!show) continue;
          const [x, y] = proj(PADS[i].x, 1.75, PADS[i].z),
            w = S.padT[i] - now();
          setSty(id, 'transform', 'translate(' + Math.round(clamp(x, 52, 353)) + 'px,' + Math.round(y) + 'px)');
          $(id).classList.toggle('rdy', w <= 0);
          setTxt(id + 't', w > 0 ? '⏱ ' + fmtT(w) : '✨ ' + tr('cTap'));
        }
        $('dDino').classList.toggle('on', !!S.newD);
        // dash cooldown ring
        const cd = clamp(G.dashCD / dashCool(), 0, 1);
        setSty('dashRing', 'strokeDashoffset', (314.16 * cd).toFixed(1));
        $('bDash').classList.toggle('cd', cd > 0);
        // danger vignette + speed lines + flash
        let vg = 0;
        const ch = nearestChaser();
        if (ch && CHASING.has(ch.st) && state === 'play') vg = clamp(1 - Math.hypot(ch.x - G.x, ch.z - G.z) / 10, 0, 0.85);
        setOp('vig', vg);
        setOp('sneakGlow', state === 'play' && G.tip && !anyChase() ? 0.42 : 0);
        // heartbeat: a soft double thump through the phone while a mama closes in, faster the closer she gets
        if (vg > 0.25) {
          hbT -= dt;
          if (hbT <= 0) {
            hbT = lerp(0.95, 0.42, (vg - 0.25) / 0.6);
            HAP([{ intensity: 0.35 + vg * 0.5, sharpness: 0.15, duration: 0 }, { delay: 110, intensity: 0.25 + vg * 0.4, sharpness: 0.15, duration: 0 }], true);
          }
        } else hbT = 0;
        G.sl = Math.max(0, G.sl - dt * 1.6);
        setOp('spdlines', G.sl);
        G.flash = Math.max(0, G.flash - dt * 2);
        setOp('flash', G.flash);
        // mama's mood above her head (zzz + noise bar / !)
        let mq = GD[0],
          md = 1e9;
        if (state === 'play')
          for (const q of GD) {
            if (q.zone > S.gate) continue;
            const dd = Math.hypot(q.x - G.x, q.z - G.z);
            if (dd < md) (md = dd), (mq = q);
          }
        const REXq = mq;
        const near = state === 'title' ? !panel : state === 'play' && md < 13;
        let icon = '';
        const zq = ZN[REXq.zone];
        if (CALM.has(REXq.st) && zq.sus) icon = '❓';
        else if (REXq.st === 'sleep') icon = '💤';
        else if (REXq.st === 'feed') icon = mq.type === 'ankylo' || mq.type === 'trike' || mq.type === 'bronto' ? '🌿' : '🍖';
        else if (REXq.st === 'patrol') icon = '👀';
        else if (REXq.st === 'alert') icon = '❗';
        const show = near && icon;
        $('noise').classList.toggle('on', !!show);
        if (show) {
          const [sx, sy] = proj(REXq.x, (REXq.y || 0) + REXq.T.head * REXq.T.s + (REXq.st === 'sleep' ? -1.2 * REXq.T.s : 0.9), REXq.z);
          setSty('noise', 'transform', 'translate(' + Math.round(clamp(sx, 50, 355)) + 'px,' + Math.round(clamp(sy, 110, 640)) + 'px)');
          setTxt('nzT', icon);
          setSty('nzB', 'display', HEAR[REXq.st] && state === 'play' && (REXq.st === 'sleep' || zq.noise > 0.02) ? 'block' : 'none');
          setSty('nzF', 'transform', 'scaleX(' + clamp(ZN[REXq.zone].noise, 0, 1).toFixed(2) + ')');
        }
        // price sign over the next locked gate
        const ng = S.gate + 1,
          gzz = ng < ZN.length ? ZN[ng].gz : LOCK_Z,
          [gx, gy, gv] = proj(0, 5.6, gzz),
          gshow = state === 'play' && ng < ZN.length && gv && gy > 90 && gy < 640 && Math.abs(G.z - gzz) < 26;
        $('gsign').classList.toggle('on', gshow);
        if (gshow) {
          const can = ng < ZN.length && S.cash >= ZN[ng].price;
          if (setTxt('gsT', ng < ZN.length ? '🔒 ' + tr('z' + ng) + ' · ' + fmt(ZN[ng].price) : '🔒 ' + tr('soon'))) HW.gs = Math.min(190, $('gsT').offsetWidth / 2 + 4);
          const hw = HW.gs || 90;
          setSty('gsign', 'transform', 'translate(' + Math.round(clamp(gx, 10 + hw, 395 - hw)) + 'px,' + Math.round(gy) + 'px)');
          $('gsign').classList.toggle('can', can);
        }
      }

      // ================= input =================
      let stRect = null;
      const srect = () => (stRect = stage.getBoundingClientRect());
      addEventListener('resize', () => (stRect = null));
      function toStage(e) {
        const r = stRect || srect();
        return [(e.clientX - r.left) / SCALE, (e.clientY - r.top) / SCALE];
      }
      function padAt(sx, sy) {
        let best = -1,
          bd = 50 * 50;
        PAD.forEach((p, i) => {
          if (!p || !p.m) return;
          const [x, y] = proj(PADS[i].x, 0.9, PADS[i].z),
            d = (x - sx) ** 2 + (y - sy) ** 2;
          if (d < bd) (bd = d), (best = i);
        });
        return best;
      }
      // the stick lives in the bottom-left zone only (left half x bottom third); everywhere else a drag turns the camera 360
      const inJoyZone = (sx, sy) => sx <= SW / 2 && sy >= 480; // CrazyGames: a mouse drag only turns the camera (WASD moves)
      let joyRestT = 0;
      function joyRest(sec) {
        // faint resting stick at the start of play, so the player sees where to put the thumb
        joyRestT = performance.now() + sec * 1000; // real time (slow devices stretch game time)
        joyAt(100, 616);
        $('joy').classList.add('rest');
      }
      function joyAt(sx, sy) {
        const j = $('joy');
        j.classList.remove('rest');
        joyRestT = 0;
        j.classList.add('on');
        j.style.transform = 'translate(' + sx + 'px,' + sy + 'px)';
        $('joyK').style.transform = 'translate(0px,0px)';
      }
      function startPlay() {
        if (state !== 'title') return;
        state = 'play';
        CAM.glide = 1.0;
        CAM.yaw = Math.PI;
        joyRest(4);
        CO.idleT = 0;
        setMode('play');
        // coin trail on the way to the first nest: the first reward lands within seconds of pressing play
        for (let i = 0; i < 6; i++) spawnCoin(0, 1 - i * 1.8, Math.max(1, Math.round(coinMul())));
        SFX.click();
        if (S.hatched >= 2 && stkState().can && !S.vault) setTimeout(() => toast(tr('dReady') + ' 📜'), 1200);
        funnel('play');
        startParade();
        // today's event (weekend coins x2 / Wednesday lucky hatches): announced once per session
        const ev = EVT();
        if (ev.id && !evShown && S.steals > 0) {
          evShown = true;
          setTimeout(() => state === 'play' && banner(tr(ev.id), tr(ev.id + 'D'), ev.id === 'evCoin' ? '#ffe14a' : '#b8a4ff'), 900);
        }
        save();
      }
      let evShown = false;
      // funnel milestone, logged once per player (lib.log) so the drop-off points of new players are visible
      function funnel(name) {
        if (MODE === 'edit') return;
        const r = markFunnel(S.fun, name);
        if (!r.fresh) return;
        S.fun = r.mask;
        try {
          if (window.lib && window.lib.log) window.lib.log('funnel:' + name + ' t=' + Math.round(performance.now() / 1000) + 's');
        } catch (_) {}
      }
      function setMode(s) {
        $('title').classList.toggle('on', s === 'title');
        $('hud').classList.toggle('on', s === 'play');
        $('goal').classList.toggle('on', s === 'play');
        if (s === 'title') $('logo').classList.add('in');
        if (s === 'play') setTimeout(rkPoll, 2500);
        rkDraw(true);
      }
      // ---- global rank chip: the rival right above you stays visible while playing (Players' Choice pattern, §0m) ----
      const RK = { E: null, ur: 0, me: '', busy: false, txt: '', above: null };
      const rkMine = (e) => !!(e && (e.mine || (RK.me && e.n === RK.me)));
      async function rkPoll() {
        const l = window.lib;
        if (RK.busy || MODE !== 'play' || state !== 'play' || document.hidden || !l || !l.getTopNEntriesFromLeaderboard) return;
        RK.busy = true;
        try {
          await withTO(lbSubmit(), 1500);
          const r = await withTO(l.getTopNEntriesFromLeaderboard(10), 3000),
            d = r && r.data ? r.data : r;
          if (d && Array.isArray(d.entries)) {
            RK.me = (d.userUsername && String(d.userUsername)) || '';
            RK.ur = Number(d.userRank) > 0 ? Number(d.userRank) : 0;
            RK.E = d.entries.slice(0, 10).map((e) => ({ n: lbName(e && (e.username || e.userUsername || e.name)), p: e && e.profilePicture, s: Number(e && e.score) || 0, mine: !!(e && e.isCurrentPlayer) }));
            RK.above = null;
            setRivals();
          }
        } catch (_) {
        } finally {
          RK.busy = false;
        }
        rkDraw(true);
      }
      // rival ghosts (user 2026-10-17): real players from the global board, moved by a local walk (no network, no shared state).
      // Names and pictures come only from lib entries; the board's first players fill the ghosts, neutral "Crew n" pads when it is short.
      const GHOSTS = [];
      let gSeed = 7;
      const gRand = () => (gSeed = (gSeed * 16807) % 2147483647) / 2147483647; // seeded: a visual walk, never gameplay random
      function buildGhosts() {
        for (let i = 0; i < 3; i++) {
          const model = ADD.cloneSkinned(HERO.model),
            dead = [],
            mats = [];
          model.traverse((o) => {
            if (o.isMesh && o.material && o.material.depthFunc === THREE.GreaterDepth) dead.push(o);
            else if (o.isMesh) {
              o.material = o.material.clone();
              o.material.transparent = true;
              o.material.opacity = 0.7;
              o.castShadow = false;
              o.frustumCulled = false;
              mats.push(o.material);
            }
          });
          dead.forEach((o) => o.parent.remove(o));
          const g = new THREE.Group();
          g.add(model);
          g.visible = false;
          scene.add(g);
          const mixer = new THREE.AnimationMixer(model),
            act = {};
          for (const k of ['idle', 'walk']) if (HERO.act[k]) (act[k] = mixer.clipAction(HERO.act[k].getClip())).play();
          const tag = document.createElement('div');
          tag.className = 'gtag';
          $('ghL').appendChild(tag);
          GHOSTS.push({ g, mixer, act, tag, mats, rv: null, x: 0, z: 0, yaw: 0, wx: 0, wz: 0, wT: 0, placed: false });
        }
        setRivals();
      }
      function setRivals() {
        const others = (RK.E || []).filter((e) => !e.mine);
        GHOSTS.forEach((gh, i) => {
          const e = others[i];
          gh.rv = e ? { n: e.n, p: e.p } : { n: 'Crew ' + (i + 2), p: '' };
          gh.tag.replaceChildren(avatarEl(gh.rv.p, gh.rv.n));
          const b = document.createElement('b');
          b.textContent = gh.rv.n;
          gh.tag.appendChild(b);
        });
      }
      function ghostsUpdate(dt) {
        const show = state === 'play' && MODE === 'play' && !panel && !!HERO;
        for (const gh of GHOSTS) {
          const near = show && Math.hypot(gh.x - G.x, gh.z - G.z) < 26;
          if (!near && !gh.placed) continue;
          if (!gh.placed) {
            gh.placed = true;
            gh.x = G.x + (gRand() - 0.5) * 16;
            gh.z = G.z + (gRand() - 0.5) * 16;
          }
          if (!show) {
            gh.g.visible = false;
            gh.tag.classList.remove('on');
            continue;
          }
          if ((gh.wT -= dt) <= 0 || Math.hypot(gh.wx - gh.x, gh.wz - gh.z) < 0.5) {
            const a = gRand() * Math.PI * 2,
              r = 5 + gRand() * 9;
            gh.wx = G.x + Math.cos(a) * r;
            gh.wz = G.z + Math.sin(a) * r;
            gh.wT = 3 + gRand() * 3;
          }
          const dx = gh.wx - gh.x,
            dz = gh.wz - gh.z,
            d = Math.hypot(dx, dz),
            step = Math.min(d, 2.4 * dt),
            moving = step > 1e-3;
          if (moving) {
            gh.x += (dx / d) * step;
            gh.z += (dz / d) * step;
            gh.yaw = Math.atan2(dx, dz);
          }
          gh.g.visible = true;
          gh.g.position.set(gh.x, BELLY, gh.z);
          gh.g.rotation.y = gh.yaw;
          const want = moving && gh.act.walk ? 'walk' : 'idle';
          for (const k in gh.act) gh.act[k].setEffectiveWeight(damp(gh.act[k].getEffectiveWeight(), k === want ? 1 : 0, 10, dt));
          gh.mixer.update(dt);
          const [sx, sy, on] = proj(gh.x, 2.6, gh.z);
          gh.tag.classList.toggle('on', on && sx > -40 && sx < 445 && sy > 60 && sy < 700);
          gh.tag.style.transform = 'translate(' + Math.round(sx) + 'px,' + Math.round(sy) + 'px)';
        }
      }
      // rank identity (quality-mandate 0ag): account name clipped to 14 chars, picture only from an https url, initials when none or broken
      const lbName = (v) => String(v || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14) || '???';
      function avatarEl(pic, nm) {
        const av = document.createElement('span');
        av.className = 'av';
        const ini = document.createElement('i');
        ini.textContent = Array.from(lbName(nm))[0].toUpperCase();
        av.appendChild(ini);
        if (typeof pic === 'string' && /^https:\/\//.test(pic)) {
          const img = document.createElement('img');
          img.loading = 'lazy';
          img.referrerPolicy = 'no-referrer';
          img.alt = '';
          img.onerror = () => img.remove();
          img.src = pic;
          av.appendChild(img);
        }
        return av;
      }
      function rkDraw(force) {
        const c = $('rkC');
        const on = !!(c && state === 'play' && MODE === 'play' && RK.E && (RK.ur > 0 || RK.E.some(rkMine)));
        if (c) c.classList.toggle('on', on);
        if (!on) return;
        const me = Math.floor(S.earn),
          others = RK.E.filter((e) => !rkMine(e)),
          last = RK.E[RK.E.length - 1];
        // live rank: inside the top 10 (or past its last score) it is counted from the list, else the board's own rank
        const inList = RK.E.length < 10 || RK.E.some(rkMine) || (last && me >= last.s);
        const rank = inList ? others.filter((e) => e.s > me).length + 1 : RK.ur || others.length + 1;
        let ab = null;
        for (let i = others.length - 1; i >= 0; i--)
          if (others[i].s > me) {
            ab = others[i];
            break;
          }
        // passing a rival = a micro-reward ("so close" became "done")
        if (RK.above && (!ab || ab.n !== RK.above.n) && me >= RK.above.s) {
          toast(tr('rkPassed', RK.above.n));
          SFX.chime();
          c.classList.add('pop');
          setTimeout(() => c.classList.remove('pop'), 220);
        }
        RK.above = ab;
        const t = ab ? '#' + rank + ' · ' + tr('rkPass', ab.n, fmt(ab.s - me + 1)) : tr('rkTop1');
        if (!force && t === RK.txt) return;
        RK.txt = t;
        $('rkI').replaceChildren(ab ? avatarEl(ab.p, ab.n) : document.createTextNode('👑'));
        $('rkT').textContent = t;
      }
      setInterval(rkPoll, 30e3);
      setInterval(() => rkDraw(false), 1000);
      tap($('rkC'), () => {
        SFX.click();
        dayTab = 'r';
        S.coach.rank++;
        openPanel('pDay');
      });
      stage.addEventListener('pointerdown', (e) => {
        audioInit();
        CO.idleT = 0;
        if (panel || state === 'load' || e.target.closest('button, .pe, .panel')) return;
        srect();
        const [sx, sy] = toStage(e);
        if (state === 'title') startPlay();
        if (state !== 'play') return;
        const pi = padAt(sx, sy);
        if (pi >= 0) {
          tapPad(pi);
          IN.taps.set(e.pointerId, { sx, sy });
          return;
        }
        // a new finger on the stick or camera takes over: a lift the host never delivered must not lock it
        if (inJoyZone(sx, sy)) {
          IN.joy = e.pointerId;
          IN.ox = sx;
          IN.oy = sy;
          IN.jx = IN.jy = 0;
          joyAt(sx, sy);
          try {
            stage.setPointerCapture(e.pointerId);
          } catch (_) {}
        } else if (e.pointerId !== IN.joy) {
          IN.cam = e.pointerId;
          IN.cx = sx;
          IN.cy = sy;
          try {
            stage.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
      });
      stage.addEventListener('pointermove', (e) => {
        if (e.pointerId === IN.joy) {
          const [sx, sy] = toStage(e);
          let dx = sx - IN.ox,
            dy = sy - IN.oy;
          const L = Math.hypot(dx, dy),
            R0 = 48;
          if (L > R0) {
            // follow-origin: the base trails the finger so reversing is instant
            IN.ox += dx * (1 - R0 / L);
            IN.oy += dy * (1 - R0 / L);
            dx = sx - IN.ox;
            dy = sy - IN.oy;
            $('joy').style.transform = 'translate(' + IN.ox + 'px,' + IN.oy + 'px)';
          }
          IN.jx = dx / R0;
          IN.jy = dy / R0;
          const jm = L / R0;
          $('joy').classList.toggle('sn', jm > 0.08 && jm < 0.5);
          $('joyK').style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
          CO.idleT = 0;
        } else if (e.pointerId === IN.cam) {
          // free camera: drag right = look right (a full screen width ~ 250 degrees); drag down = camera climbs (third person)
          const [sx, sy] = toStage(e);
          CAM.yaw = angW(CAM.yaw - (sx - IN.cx) * 0.0108);
          CAM.pitch = clamp(CAM.pitch + (sy - IN.cy) * 0.0055, -0.42, 0.5);
          IN.cx = sx;
          IN.cy = sy;
          CO.idleT = 0;
        } else if (IN.taps.has(e.pointerId)) {
          const t = IN.taps.get(e.pointerId),
            [sx, sy] = toStage(e);
          if (Math.hypot(sx - t.sx, sy - t.sy) > 14) {
            IN.taps.delete(e.pointerId);
            if (IN.joy === null && inJoyZone(t.sx, t.sy)) {
              IN.joy = e.pointerId;
              IN.ox = t.sx;
              IN.oy = t.sy;
              joyAt(t.sx, t.sy);
            } else if (IN.cam === null) (IN.cam = e.pointerId), (IN.cx = sx), (IN.cy = sy);
          }
        }
      });
      const up = (e) => {
        if (e.pointerId === IN.joy) {
          IN.joy = null;
          IN.jx = IN.jy = 0;
          $('joy').classList.remove('on');
        }
        if (e.pointerId === IN.cam) IN.cam = null;
        IN.taps.delete(e.pointerId);
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('lostpointercapture', up);
      // movement keys by position (KeyW...), so AZERTY / QWERTZ players move with the same physical keys
      const keyOf = (e) => (/^Key[WASD]$/.test(e.code || '') ? e.code.slice(3).toLowerCase() : e.key.length === 1 ? e.key.toLowerCase() : e.key);
      addEventListener('keydown', (e) => {
        
        audioInit();
        CO.idleT = 0;
        const k = keyOf(e);
        IN.keys[k] = true;
        if (state === 'title' && !panel && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', ' ', 'Enter'].includes(k)) startPlay();
        if (k === ' ') doDash();
        /*AC*/if (k === 'Escape' && panel) closePanel();/*END AC*/ // CrazyGames: Escape leaves fullscreen, the game never uses it
      });
      addEventListener('keyup', (e) => {
        IN.keys[keyOf(e)] = false;
      });
      function releaseAll() {
        IN.joy = null;
        IN.cam = null;
        IN.jx = IN.jy = 0;
        IN.keys = {};
        IN.taps.clear();
        $('joy').classList.remove('on');
      }
      document.addEventListener('visibilitychange', () => {
        releaseAll();
        if (document.hidden) {
          saveNow();
          if (AC) AC.suspend && AC.suspend().catch(() => {});
        } else if (AC) AC.resume && AC.resume().catch(() => {});
      });
      addEventListener('blur', releaseAll);
      addEventListener('pagehide', saveNow);

      // ================= loop =================
      let last = 0,
        frame = 0,
        perfAvg = 0,
        perfPeak = 0,
        ftE = 0,
        HZ = 60, // detected display refresh rate
        PACE = 1, // draw every PACE-th vsync
        panelF = 0,
        paceN = 0,
        SUNX = 0,
        SUNZ = 0,
        HZB = [],
        slowT = 0,
        goodT = 0,
        lastPace = 1,
        fpsN = 0,
        fpsT0 = 0,
        tier = 0;
      // the quality this device settled on, kept in session memory only (the sandbox has no browser storage); the watchdog re-settles it within seconds of each boot
      let PERF = { t: 0, p: 1 };
      
      
      function perfSave(t, p) {
        PERF = { t, p };
      }
      function musicPick() {
        if (state !== 'play') return 'title';
        if (anyChase() || raidLive()) return 'chase';
        const Z = ZN[zoneOf(G.z)];
        if (Z.vis.rainT > 0) return 'rain';
        if (G.z < SAFE_Z - 3 && (Math.hypot(G.x - Z.nest.x, G.z - Z.nest.z) < 11 || GD.some((q) => q.zone === Z.i && Math.hypot(G.x - q.x, G.z - q.z) < 10))) return 'sneak';
        return 'calm';
      }
      // one deferred job per frame at most: big events (a gate unlock) spread their cosmetic work (particles, banner) instead of spiking one frame
      const LATER = [];
      const later = (frames, fn) => LATER.push([frames, fn]);
      function laterUpdate() {
        let ran = false;
        for (let i = 0; i < LATER.length; i++) {
          const j = LATER[i];
          if (--j[0] > 0 || ran) continue;
          ran = true;
          LATER.splice(i--, 1);
          try {
            j[1]();
          } catch (e) {
            report('later', e);
          }
        }
      }
      
      let birdT=4;
      function ambientBirds(dt){
        if(state!=='play'||!S.snd||!AC||AC.state!=='running')return;
        birdT-=dt;if(birdT>0)return;birdT=7+Math.random()*8;
        if(zoneOf(G.z)>3||Math.random()>.82)return;
        const t=T0()+.02,f=1320+Math.random()*600;
        nt(sfxBus,f,.11,'sine',.016,t,f*1.13);nt(sfxBus,f*1.28,.16,'sine',.012,t+.12,f*1.46);
      }
      function update(dt, rdt) {
        gameT += dt;
        ambientBirds(dt);
        
        laterUpdate();
        
        if (state === 'play') heroUpdate(dt);
        else {
          player.position.set(G.x, BELLY, G.z);
          player.rotation.y = G.yaw;
        }
        
        // calm mamas far away and off screen think 4x less often (same total time, ~60% less AI work per frame)
        for (let i = 0; i < GD.length; i++) {
          const q = GD[i];
          if (q.st === 'away') continue;
          q.acc = (q.acc || 0) + dt;
          if (!q.rig.g.visible && CALM.has(q.st) && Math.abs(q.z - G.z) > 40 && (frame + i) % 4 !== 0) continue;
          guardUpdate(q, Math.min(q.acc, 0.2));
          q.acc = 0;
        }
        
        cracksUpdate(dt);
        
        wavesUpdate(dt);
        
        gatesUpdate(dt);
        
        ghostsUpdate(dt);
        todUpdate(dt);
        
        musZone = state === 'play' ? zoneOf(G.z) : 0;
        nestUpdate(dt);
        
        padsUpdate(dt);
        
        babiesUpdate(dt);
        paradeUpdate(dt);
        footprintsUpdate(dt);
        
        raidUpdate(dt);
        
        vaultUpdate(dt);
        
        buddyUpdate(dt);
        
        blobsUpdate();
        
        coinsUpdate(dt);
        
        rainUpdate(dt);
        
        flightsUpdate(dt);
        
        visitUpdate(dt);
        
        heroAnim(dt);
        
        worldUpdate(dt);
        
        camUpdate(dt, rdt);
        
        fxUpdate(dt);
        
        setMusic(musicPick());
        
      }
      // skinned dinos skip three's culling (bones move) → one sphere test each, so far zones cost no main or shadow pass
      let _fr, _pm, _sph;
      const ZBAND = [[], [], [], [], [], []]; // decor bands per zone (near + far), for distance rendering
      const DZ = []; // single far-visible pieces outside the merged bands (nests, gate leaves, zone floors): {o, a south z, b north z, zi}
      const FARB = []; // decor of the last zones: the title orbit looks down the whole world, they are specks from the base (draw calls ≤80)
      let LINT = null; // merged gate lintels (fade while the hero is under/just past a gate)
      function cullGuards() {
        // distance rendering: zones outside [look-60, look+35] m are not drawn at all (nor shadow-cast); the title orbit never shows zones 4-5
        const lz = camLook.z,
          tp = S.cam && state === 'play',
          RA = tp ? Math.min(RDA, 32) : RDA, // third person sees to the horizon: shorter render distance ahead keeps draw calls in budget
          RB = tp ? Math.min(RDB, 26) : RDB;
        for (let i = 0; i < ZBAND.length; i++) {
          const near = i ? ZN[i].gz : 16,
            farZ = i < ZN.length - 1 ? ZN[i].top : -180,
            on = state === 'title' ? i < 4 && farZ < lz + 45 && near > lz - 75 : farZ < lz + RB && near > lz - RA;
          // hysteresis (+6 m to switch off) so a band at the edge never blinks on/off while the camera bobs
          const keep = state !== 'title' && ZBAND[i].length && ZBAND[i][0].visible && farZ < lz + RB + 6 && near > lz - RA - 6;
          for (const b of ZBAND[i]) b.visible = on || keep;
        }
        // same rule for the single pieces (nests, their eggs, gate leaves, zone floors): from the base the camera looks up
        // the whole world, and ~40 of its ~75 draw calls were these specks 40-170 m away while their zones' decor was hidden
        for (let i = 0; i < DZ.length; i++) {
          const d = DZ[i],
            on = state === 'title' ? d.zi < 4 && d.b < lz + 45 && d.a > lz - 75 : d.b < lz + RB && d.a > lz - RA,
            keep = state !== 'title' && d.o.visible && d.b < lz + RB + 6 && d.a > lz - RA - 6;
          d.o.visible = on || keep;
        }
        for (let i = 0; i < ZN.length; i++) {
          const Z = ZN[i],
            v = Z.nestD.o.visible;
          for (let k = 0; k < Z.eggs.length; k++) Z.eggs[k].m.visible = v;
        }
        if (!_fr) (_fr = new THREE.Frustum()), (_pm = new THREE.Matrix4()), (_sph = new THREE.Sphere());
        cam.updateMatrixWorld();
        _fr.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        let nShadow = 0;
        for (let i = 0; i < GD.length; i++) {
          const q = GD[i];
          _sph.center.set(q.x, q.y + q.T.head * 0.5, q.z);
          _sph.radius = q.T.head * 1.5 + 4;
          q.rig.g.visible = q.st !== 'away' && q.z > lz - RA - 8 && q.z < lz + RB + 8 && _fr.intersectsSphere(_sph); // render distance + frustum
          // every gate open + every mama chasing (user 2026-10-04 "ngelag banget"): each skinned giant was drawn twice
          // (screen + shadow map) and re-uploaded its bones every frame. Now only the nearest mamas cast a shadow, and
          // far ones (>22 m from the camera, hysteresis) pose their bones on every 2nd frame
          const sk = q.rig.mesh.skeleton;
          if (!sk.__w) {
            const u = sk.update;
            sk.update = function () {
              if (!this.__skip) u.call(this);
            };
            sk.__w = 1;
          }
          const dc = Math.hypot(q.x - cam.position.x, q.z - cam.position.z);
          q.far = q.far ? dc > 20 : dc > 24;
          sk.__skip = q.far && ((frame + i) & 1) === 1;
          q.dH = Math.hypot(q.x - G.x, q.z - G.z);
        }
        // shadow casters: the 3 nearest drawn mamas within 18 m (20 m to stay), nearest first; allocation-free selection
        for (const q of GD) q.rig.mesh.castShadow = false;
        for (let k = 0; k < 3; k++) {
          let best = null;
          for (const q of GD) if (q.rig.g.visible && !q.rig.mesh.castShadow && q.dH < (q.shd ? 20 : 18) && (!best || q.dH < best.dH)) best = q;
          if (!best) break;
          best.rig.mesh.castShadow = true;
          nShadow++;
        }
        for (const q of GD) q.shd = q.rig.mesh.castShadow;
        for (const b of BABIES) {
          _sph.center.set(b.g.position.x, 0.6, b.g.position.z);
          _sph.radius = 1.6;
          b.g.visible = b.g.position.z > lz - RA && _fr.intersectsSphere(_sph);
        }
      }
      function loop(ts) {
        requestAnimationFrame(loop);
        
        // even pacing: a 120/144 Hz screen the phone cannot fill alternates 1- and 2-vsync frames (judder, the "stutter" players
        // see even at high fps). Then we draw on every 2nd vsync: a perfectly even 60/72 fps instead of an uneven 80-110
        // cool phone (no heat): menus, idle moments and the title don't need 120 Hz -> even 60 fps there; any touch = full rate again
        const calm = state !== 'play' || (CO.idleT > 15 && !anyChase() && !G.carry.length && Math.hypot(G.vx, G.vz) < 0.1);
        const pace = Math.max(PACE, calm && HZ > 60 ? Math.round(HZ / 60) : 1);
        if (pace > 1 && ++paceN % pace !== 0) return;
        
        // a panel pauses the game: draw the frozen scene a couple of times, then stop re-rendering an image that can't change
        if ((panel) && state === 'play') {
          if (++panelF > 2) {
            last = ts;
            try {
              coachUpdate(0.016);
              if (++frame % 3 === 0) hud(0.05);
            } catch (_) {}
            return;
          }
        } else panelF = 0;
        const t0 = performance.now();
        let rdt = last ? (ts - last) / 1000 : 0;
        last = ts;
        rdt = clamp(rdt, 0, 0.1);
        let dt = (panel) && state === 'play' ? 0 : Math.min(rdt, 0.05);
        if (G.slowT > 0) {
          G.slowT -= rdt;
          dt *= G.slow;
          if (G.slowT <= 0) G.slow = 1;
        }
        try {
          
          updateBgm();
          
        } catch (_) {}
        try {
          update(dt, rdt);
        } catch (e) {
          report('update', e);
        }
        
        try {
          
          cullGuards();
          
          // the sun (shadow camera) moves ONLY on frames that redraw the shadow map: moving it while the map is stale made
          // every shadow jump/flicker under a running hero (shadows drawn every 2nd/3rd frame on lower tiers)
          const shF = SHN <= 1 || frame % SHN === 0;
          R.shadowMap.autoUpdate = SHN <= 1;
          if (shF) {
            sun.position.set(SUNX + 9, 24, SUNZ + 8);
            sun.target.position.set(SUNX, 0, SUNZ);
            if (SHN > 1) R.shadowMap.needsUpdate = true;
          }
          R.info.reset();
          
          if (!ldCover ) R.render(scene, cam);
          
        } catch (e) {
          report('render', e);
        }
        
        try {
          
          coachUpdate(rdt);
          
        } catch (e) {
          report('coach', e);
        }
        if (++frame % 3 === 0)
          try {
            
            hud(rdt * 3);
            
          } catch (e) {
            report('hud', e);
          }
        const ms = performance.now() - t0;
        
        perfAvg = perfAvg * 0.95 + ms * 0.05;
        perfPeak = Math.max(perfPeak * 0.999, ms);
        flushTier();
        // display refresh (60/90/120/144 Hz): the fastest steady interval the screen gives us; the watchdog holds THAT rate, not 60
        if (rdt > 0 && rdt < 0.05 && !document.hidden && pace === 1) {
          HZB.push(rdt * 1000);
          if (HZB.length >= 120) {
            HZB.sort((x, y) => x - y);
            const f = 1000 / HZB[30], // 25th percentile interval = the screen's own rate even when some frames run late
              hz = [60, 90, 120, 144].reduce((b, h) => (Math.abs(h - f) < Math.abs(b - f) ? h : b), 60); // nearest standard rate
            if (hz > HZ) HZ = hz; // only ever goes up (a slow stretch must not lower the target)
            if (HZ >= 120 && PERF.p === 2 && PACE === 1) PACE = 2; // last session needed the even half rate on this screen
            HZB.length = 0;
          }
        }
        wdStep(rdt, pace);
        // FPS meter (Settings -> Show FPS): frames actually drawn per second / screen Hz / tier / even half rate / calm 60
        fpsN++;
        if (ts - fpsT0 > 500) {
          if (S.fps) $('fpsT').textContent = Math.round((fpsN * 1000) / (ts - fpsT0)) + ' FPS / ' + HZ + ' Hz' + (tier ? ' · T' + tier : '') + (PACE > 1 ? ' · ½' : pace > 1 ? ' · ' + tr('fpsIdle') : '');
          fpsN = 0;
          fpsT0 = ts;
        }
      }
      // quality controller (user 2026-10-04: weak phones an even 60, phones that can = the screen's Hz).
      // Steps DOWN on a slow EWMA (2 s): T1 -> T2 -> on >=105 Hz screens an even half rate, else T3 -> T4. Never permanent:
      // while playing, after 20 s settled it tries one step UP for 3 s (full rate first, then resolution) and keeps it when
      // the frames hold; a failure goes back and waits 20 -> 40 -> 80 -> 120 s (max 3 failures a session).
      const PRB = { t: 0, wait: 20, fail: 0, on: 0, wasHalf: false, e: 0, n: 0, miss: 0 };
      function setTierAbs(t) {
        tier = t;
        LOWFX = t >= 1;
        RDA = t >= 3 ? 38 : t >= 1 ? 46 : 60;
        RDB = t >= 3 ? 26 : t >= 1 ? 30 : 35;
        const sm = t >= 1 ? 512 : 1024;
        if (sun.shadow.mapSize.x !== sm) {
          sun.shadow.mapSize.set(sm, sm);
          if (sun.shadow.map) {
            sun.shadow.map.dispose();
            sun.shadow.map = null;
          }
        }
        R.setSize([720, 648, 540, 540, 432][t], [1280, 1152, 960, 960, 768][t], false);
      }
      function wdStep(rdt, pace) {
        if (rdt <= 0 || document.hidden || ldCover) return;
        const fms = rdt * 1000;
        if (PRB.on > 0) {
          if (pace !== PACE || state !== 'play' || panel) {
            // a calm moment / panel interrupted the trial: undo it without counting a failure
            if (PRB.wasHalf) PACE = 2;
            else setTierAbs(tier + 1);
            PRB.on = 0;
            PRB.t = 0;
            return;
          }
          const tgt = 1000 / HZ;
          PRB.e += (fms - PRB.e) * 0.1;
          PRB.n++;
          if (fms > tgt * 1.6) PRB.miss++;
          PRB.on -= rdt;
          if (PRB.on <= 0) {
            if (PRB.e <= tgt * 1.15 && PRB.miss / PRB.n < 0.05) (PRB.wait = 20), (PRB.fail = 0), perfSave(tier, PACE);
            else {
              if (PRB.wasHalf) PACE = 2;
              else setTierAbs(tier + 1);
              PRB.fail++;
              PRB.wait = Math.min(PRB.wait * 2, 120);
            }
            PRB.on = 0;
            PRB.t = 0;
            lastPace = -1;
            slowT = 0;
          }
          return;
        }
        if (state === 'play' && !panel && pace === PACE && (PACE > 1 || tier > 0) && !window.__noWD && PRB.fail < 3) {
          PRB.t += rdt;
          if (PRB.t > PRB.wait && !(G.slowT > 0)) {
            PRB.wasHalf = PACE > 1;
            if (PACE > 1) PACE = 1;
            else setTierAbs(tier - 1);
            PRB.on = 3;
            PRB.e = 1000 / HZ;
            PRB.n = PRB.miss = 0;
            return;
          }
        }
        // one-way watchdog: EWMA (a .07) of the real frame interval vs the frame time we aim for (+17 %). It also runs on the
        // title and in calm moments, against their paced target (60 fps on a 120 Hz screen), so a phone that can't hold even
        // that is lightened BEFORE the first PLAY, not during the first chase
        if (state === 'play' || state === 'title') {
          const fms = rdt * 1000,
            tgt = (1000 / HZ) * pace;
          if (pace !== lastPace) (lastPace = pace), (ftE = tgt), (slowT = 0);
          ftE = ftE ? ftE + (fms - ftE) * 0.07 : fms;
          slowT = ftE > tgt * 1.17 ? slowT + rdt : 0;
          if (slowT > 2 && !window.__noWD) {
            slowT = 0;
            PRB.t = 0;
            if (HZ >= 105 && tier >= 2 && PACE === 1) {
              // a fast screen this phone can't fill: an even half rate (60 on 120 Hz) after two lighter tiers
              PACE = 2;
              ftE = tgt * 2;
              perfSave(tier, 2);
            } else if (tier < 4) {
              tier++;
              ftE = tgt;
              applyTier();
              perfSave(tier, PACE);
            } else if (HZ >= 105 && PACE === 1) {
              // last resort: even at the lightest quality this phone can't fill the fast screen -> an even half rate
              // (half rate shows each frame twice = a faint double image on moving things, so it comes after every other step)
              PACE = 2;
              ftE = tgt * 2;
              perfSave(tier, 2);
            }
          }
          // a whole minute of play with lots of headroom (e.g. last time the phone was hot): next session may try one step up
          goodT = state === 'play' && pace === PACE && ftE < tgt * 0.7 ? goodT + rdt : goodT;
          if (goodT > 60 && (tier > 0 || PACE > 1) && PERF.t === tier && PERF.p === PACE) {
            perfSave(PACE > 1 ? tier : tier - 1, 1);
            goodT = -1e9; // once per session
          }
        }
      }
      // quality tiers (one way, never back up). No step ever recompiles a shader (switching shadows off rebuilt every program =
      // the big hitch players felt right after a gate opened): tier 1 shadow map 512 + half particles + shorter render distance ·
      // tier 1 also 648x1152 · tier 2 backbuffer 540x960 + shadows every 2nd frame · tier 3 shortest render distance + shadows every 3rd frame · tier 4 432x768
      let SHN = 1,
        RDA = 60, // render distance ahead (m, north of the camera's look point)
        RDB = 35; // and behind
      function applyTier() {
        if (tier >= 1) {
          LOWFX = true;
          RDA = 46;
          RDB = 30;
          if (sun.shadow.mapSize.x !== 512) {
            sun.shadow.mapSize.set(512, 512);
            if (sun.shadow.map) {
              sun.shadow.map.dispose();
              sun.shadow.map = null;
            }
          }
        }
        if (tier === 1) R.setSize(648, 1152, false);
        if (tier === 2) R.setSize(540, 960, false);
        // shadows are redrawn EVERY frame on every tier: a map redrawn every 2nd/3rd frame left the hero's shadow trailing him (ghost image)
        if (tier >= 3) (RDA = 38), (RDB = 26);
        if (tier === 4) R.setSize(432, 768, false); // last resort for the weakest phones: a steady frame rate beats sharpness
      }
      function flushTier() {}

      // compile every shader program (skinned, instanced, shadow-depth, every egg/mutation variant) during loading
      async function prewarm() {
        // one shadow-depth material per caster KIND (skinned / instanced / static): three's single internal depth material
        // flipped its skinning/instancing flags between casters and rebuilt program parameters several times a frame
        const INSTDEPTH = new THREE.MeshDepthMaterial();
        SKDEPTH = SKDEPTH || new THREE.MeshDepthMaterial();
        scene.traverse((o) => {
          if (!o.castShadow || o.customDepthMaterial) return;
          if (o.isSkinnedMesh) o.customDepthMaterial = SKDEPTH;
          else if (o.isInstancedMesh) o.customDepthMaterial = INSTDEPTH;
        });
        const tmp = [];
        for (let r = 0; r < 7; r++) {
          const e = makeEgg(Math.min(5, r), r === 6);
          e.position.set((r - 3) * 1.2, 0, -6);
          scene.add(e);
          tmp.push(e);
        }
        const pe = makeEgg(1, false);
        pe.material = eggMat(1).clone();
        pe.material.map = makeEggTex(EGG_CANVAS[1]);
        pe.position.set(0, 0, -4);
        scene.add(pe);
        tmp.push(pe);
        for (let m = 0; m < 5; m++) {
          const b = buildBaby([0, 6, 12, 17, 27][m], false, m);
          if (m && b.userData.mesh) b.userData.mesh.material = mutMat(m);
          b.position.set((m - 2) * 1.8, 0, -2);
          scene.add(b);
          tmp.push(b);
        }
        // every program that can appear later: all telegraphs, shockwave rings, the hero x-ray (skinned + basic), gate lintels
        GD.forEach((q) => Object.values(q.tele).forEach((m) => (m.visible = true)));
        GD.forEach((q) => (q.rig.g.visible = true));
        WAVES.forEach((w) => (w.m.visible = true));
        if (HERO) HERO.xr.visible = true;
        CRACKS[0].m.visible = true;
        pillar.visible = true;
        pathArrows.visible = true;
        pathArrows.material.opacity = 0.5;
        spawnCoin(0, -3, 1);
        burst(0, 1, -5, 6, '#ffffff', 1, 1, 0.2, 0.3);
        ring(0, -5, '#ffffff', 0.5, 1, 0.3);
        RAIN[0].on = true;
        Object.assign(RAIN[0], { x: 1, z: -5, y: 1, vy: 0, life: 1, b: 0 });
        cam.position.set(0, 9, 6);
        cam.lookAt(0, 0, -5);
        // draw EVERYTHING once (culling off): every vertex buffer reaches the GPU now, not on its first sight in play
        const fc = [];
        scene.traverse((o) => {
          if ((o.isMesh || o.isPoints) && o.frustumCulled) (o.frustumCulled = false), fc.push(o);
        });
        for (const z of ZBAND) for (const b of z) b.visible = true;
        R.compile(scene, cam);
        // upload every texture now (far zones are frustum-culled at boot, their first sight would stall a frame)
        const texs = new Set();
        scene.traverse((o) => {
          if (!o.material) return;
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap', 'aoMap']) if (m[k] && m[k].isTexture) texs.add(m[k]);
        });
        texs.forEach((t) => R.initTexture(t));
        // warm-up draws into a 4×4 px viewport: every program is still linked and every buffer uploaded (one draw call per
        // object), but the two full-screen fills of the whole 6-zone world (~4 s of loading on a slow GPU) are skipped
        const vp = R.getSize(new THREE.Vector2());
        R.setScissorTest(true);
        R.setScissor(0, 0, 4, 4);
        R.setViewport(0, 0, 4, 4);
        await yieldF();
        R.render(scene, cam);
        await yieldF();
        R.render(scene, cam);
        R.setScissorTest(false);
        R.setViewport(0, 0, vp.x, vp.y);
        fc.forEach((o) => (o.frustumCulled = true));
        tmp.forEach((o) => {
          scene.remove(o);
          o.traverse((q) => {
            if (q.isMesh && q.geometry !== EGG_GEO) q.geometry.dispose();
          });
        });
        pe.material.map.dispose();
        pe.material.dispose();
        GD.forEach((q) => Object.values(q.tele).forEach((m) => (m.visible = false)));
        WAVES.forEach((w) => (w.m.visible = false));
        if (HERO) HERO.xr.visible = false;
        CRACKS[0].m.visible = false;
        pillar.visible = false;
        pathArrows.material.opacity = 0;
        COINS.forEach((c) => (c.on = false));
        RAIN[0].on = false;
        FX.forEach((q) => (q.l = 0));
      }

      // ================= boot =================
      (async function boot() {
        applyLang();
        await task(
          38,
          async () => {
            THREE = await import(THREE_SPEC); // resolved by the page's import map (CDN), never bundled
            // the per-frame scene matrix walk skips hidden subtrees (spare ghost avatars, off-duty mamas, far decor = ~47% of all
            // nodes); a hidden node is flagged so its subtree recomputes in full the frame it shows again
            const umw = THREE.Object3D.prototype.updateMatrixWorld;
            THREE.Object3D.prototype.updateMatrixWorld = function (force) {
              if (this.visible === false && this.parent !== null && !this.isCamera && !this.isLight) {
                this.matrixWorldNeedsUpdate = true;
                return;
              }
              umw.call(this, force);
            };
            for (let i = 0; i < 200 && !window.__ADD; i++) await new Promise((r) => setTimeout(r, 25));
            ADD = window.__ADD || null;
          },
          20000
        );
        if (!THREE || !ADD) {
          $('ldP').textContent = tr('netErr');
          return;
        }
        physicsLoad();
        await task(16, async () => {
          // no MSAA anywhere (like RUN! Pet Thief 3D, which stays smooth): at 720x1280 it was the biggest GPU cost on phones
          R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance', stencil: false });
          R.setPixelRatio(1);
          R.setSize(720, 1280, false);
          R.outputColorSpace = THREE.SRGBColorSpace;
          R.toneMapping = THREE.ACESFilmicToneMapping;
          R.toneMappingExposure = 0.95;
          R.shadowMap.enabled = true;
          R.shadowMap.type = THREE.PCFShadowMap;
          R.info.autoReset = false;
          tmpV = new THREE.Vector3();
          camPos = new THREE.Vector3(0, 12, 16);
          camLook = new THREE.Vector3(0, 1.6, -5);
          camPosT = camPos.clone();
          camLookT = camLook.clone();
          buildWorld();
          buildFootprints();
          buildParadeMeshes();
          buildGuardians();
          buildVault();
          buildRaider();
          
          // weak phone guess (few cores / little RAM): start one tier down, the watchdog takes it from there
          const hc = navigator.hardwareConcurrency || 8,
            dm = navigator.deviceMemory || 8;
          if ((hc <= 4 || dm <= 2) && !window.__noWD) tier = 1;
          if (!window.__noWD) tier = Math.max(tier, PERF.t);
          if (tier) applyTier();
        });
        await task(
          12,
          async () => {
            for (let i = 0; i < 30 && !window.lib; i++) await new Promise((r) => setTimeout(r, 20));
            if (!window.lib) mockLib();
            
            const l = window.lib;
            // a failed read is retried (a transient failure must not start a fresh game that later overwrites the real save)
            let r = null,
              err = null;
            for (let k = 0; k < 3; k++) {
              try {
                r = await withTO(l.getUserGameState && l.getUserGameState(), /*AC*/1500/*END AC*/);
                err = null;
                break;
              } catch (e) {
                err = e;
                await new Promise((res) => setTimeout(res, 350));
              }
            }
            
            if (err) report('state', err);
            let s = r && (r.state !== undefined ? r.state : r);
            if (typeof s === 'string') {
              try {
                s = JSON.parse(s);
              } catch (_) {
                s = null;
              }
            }
            sanitize(s);
            // nest vault: half of the pen income while away, capped at 4 hours
            const off = now() - S.last;
            if (S.last > 0 && off > 120e3) S.vault += Math.round((ips() * 0.5 * Math.min(off, 4 * 3600e3)) / 1000);
            dailyRoll();
            
          },
          /*AC*/5800/*END AC*/
        );
        loaded = true;
        await task(
          14,
          async () => {
            const pack = await loadHero();
            player = buildPlayer(pack);
            buildGhosts();
            scene.add(player, basket);
            for (const o of [player, basket]) o.traverse((m) => m.isMesh && m !== HERO.xr && (m.renderOrder = 2));
            wearCrown();
            player.position.set(G.x, BELLY, G.z);
          },
          15000
        );
        await task(6, async () => bakeThumbs());
        await task(
          4,
          async () => {
            const L = [document.fonts.load('800 20px "Baloo 2"', 'DINO')];
            if (lang === 'ar') L.push(document.fonts.load('800 20px "Baloo Bhaijaan 2"', 'مرحبا'));
            if (lang === 'hi') L.push(document.fonts.load('800 20px "Baloo 2"', 'नमस्ते'));
            if (lang === 'bn') L.push(document.fonts.load('800 20px "Baloo 2"', 'বাংলা'));
            await Promise.all(L);
          },
          1500
        );
        await task(10, async () => {
          // restore the base: eggs waiting on pads + baby dinos in the pen
          S.pads.forEach((v, i) => {
            if (v < 0) return;
            const mut = v >= 20,
              gold = v % 20 >= 10,
              e = { m: makeEgg(v % 10, gold), r: v % 10, gold, mut };
            if (mut) e.m.userData.mut = true;
            scene.add(e.m);
            padEgg(i, e);
          });
          S.padT.forEach((t, i) => S.pads[i] < 0 && (S.padT[i] = 0));
          S.pen.forEach(([s, m]) => spawnBaby(s, m, rand(-7, 7), rand(8, 12), false));
          if (S.bud >= 0) setBuddy(S.bud, false);
          for (const Z of ZN) startVisit(Z, Z.i <= S.gate ? chooseSit(Z) : 0, true);
          for (let i = 1; i <= S.gate; i++) openGate(i, true);
          gatesUpdate(0);
          // physics builds as soon as its download lands; until then the hand-written movement fallback keeps the hero out of walls
          if (physP) physP.then(() => physicsBuild());
          setTOD(Math.floor(S.visits / 5) % 3);
          todK = 0.999;
          todUpdate(1);
          await prewarm();
          cam.position.copy(camPos);
          cam.lookAt(camLook);
          setSnd(S.snd);
          $('tgVib').classList.toggle('on', !!S.vib);
          $('tgFps').classList.toggle('on', !!S.fps);
          $('fpsT').classList.toggle('on', !!S.fps);
          cashShown = lastCash = S.cash;
        });
        applyLang();
        state = 'title';
        setMode('title');
        requestAnimationFrame(loop);
        renderLoop(0); // the Plains music loop is ready before PLAY (no work at the first tap); starts while the loader still covers
        await new Promise((r) => {
          const c = () => (ldShown >= LD_TOTAL ? r() : setTimeout(c, 30));
          c();
        });
        clearInterval(ldTipTimer);
        ldPaid = true;
        if (ldTaps) {
          S.cash += ldBonus();
          setTimeout(() => toast('🪙 ' + tr('ldGot', ldBonus())), 600);
        }
        await new Promise((r) => setTimeout(r, 300));
        ldCover = false;
        funnel('loaded');
        $('loader').classList.add('done');
        
        setTimeout(() => {
          $('loader').style.display = 'none';
        }, 500);
      })();
export { realRun as run };
