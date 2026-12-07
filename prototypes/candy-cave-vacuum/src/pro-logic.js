// Pure game rules only: no window, DOM, canvas or platform dependencies.
export const PRO_LOGIC = (() => {
        // combo: every piece within COMBO_GAP s of the last keeps the streak; tiers raise the candy value
        const COMBO_GAP = 1.1;
        const COMBO_TIERS = [
          { n: 10, mul: 1.2, key: 'cSweet' },
          { n: 25, mul: 1.35, key: 'cRush' },
          { n: 50, mul: 1.5, key: 'cStorm' },
        ];
        const comboNew = () => ({ n: 0, t: 0, tier: -1, best: 0 });
        function comboTier(n) {
          let t = -1;
          for (let i = 0; i < COMBO_TIERS.length; i++) if (n >= COMBO_TIERS[i].n) t = i;
          return t;
        }
        const comboMul = (st) => (st.tier < 0 ? 1 : COMBO_TIERS[st.tier].mul);
        // Caps simultaneous event bonuses; editor-configured economy.valueMul remains an independent tuning knob.
        const EVENT_VALUE_CAP = 20;
        const SWEET_DAILY_CAP = 10;
        function eventValueMul({ rare = false, ended = false, comboTier = -1, golden = false, dailySweet = false } = {}) {
          const tier = Math.max(-1, Math.min(COMBO_TIERS.length - 1, comboTier | 0));
          const combo = tier < 0 ? 1 : COMBO_TIERS[tier].mul;
          return Math.min(
            EVENT_VALUE_CAP,
            (rare ? 10 : 1) * (ended ? 2 : 1) * combo * (golden ? GOLD.mul : 1) * (dailySweet ? 2 : 1)
          );
        }
        // Stable UTC day rotation through the four ordinary candy color/type slots.
        const sweetTypeForDay = (day) => ((((day | 0) * 3 + 1) % 4) + 4) % 4;
        const isDailySweet = (type, sweetType, count) =>
          (type | 0) >= 0 && (type | 0) < 4 && (type | 0) === (sweetType | 0) && (count | 0) < SWEET_DAILY_CAP;
        // one piece sucked: returns the new tier index when the streak just climbed a tier, else -1
        function comboHit(st) {
          st.n++;
          st.t = COMBO_GAP;
          if (st.n > st.best) st.best = st.n;
          const t = comboTier(st.n);
          if (t > st.tier) {
            st.tier = t;
            return t;
          }
          return -1;
        }
        // time passes: returns the streak length that just ended (0 = still alive / nothing)
        function comboStep(st, dt) {
          if (st.n <= 0) return 0;
          st.t -= dt;
          if (st.t > 0) return 0;
          const n = st.n;
          st.n = 0;
          st.tier = -1;
          st.t = 0;
          return n;
        }
        // Golden Hour: first after 100 s of play, then every 150 s, for 15 s; every candy is worth x3
        const GOLD = { first: 100, every: 150, len: 15, mul: 3 };
        const goldNew = () => ({ on: false, t: GOLD.first });
        function goldStep(g, dt) {
          g.t -= dt;
          if (g.t > 0) return null;
          g.on = !g.on;
          g.t = g.on ? GOLD.len : GOLD.every;
          return g.on ? 'start' : 'end';
        }
        // Backward-compatible preferences: older saves have neither comfort toggle.
        function sanitizeComfortSettings(raw = {}) {
          return {
            reduceMotion: !!raw && raw.reduceMotion === true,
            haptics: !raw || raw.haptics !== false,
          };
        }
        // candy ranks: lifetime coins (the Candy Score) -> a title
        const RANKS = [0, 300, 3000, 25000, 150000, 700000, 3000000];
        function rankOf(life) {
          let r = 0;
          for (let i = 0; i < RANKS.length; i++) if (life >= RANKS[i]) r = i;
          return r;
        }
        // mini missions: a fixed cycle, goals and rewards scaled by the cart's tank and the next upgrade price
        const M_CYCLE = ['suck', 'unload', 'combo', 'coins', 'suck', 'upgrade', 'combo', 'unload'];
        function makeMission(i, ctx) {
          const kind = M_CYCLE[i % M_CYCLE.length],
            cap = Math.max(10, ctx.cap | 0),
            pr = Math.max(10, ctx.price | 0),
            lap = Math.floor(i / M_CYCLE.length);
          let goal;
          if (kind === 'suck') goal = Math.round(cap * (1 + 0.25 * Math.min(lap, 4)));
          else if (kind === 'unload') goal = 2 + Math.min(lap, 2);
          else if (kind === 'combo')
            goal = cap >= 60 ? COMBO_TIERS[2].n : cap >= 30 ? COMBO_TIERS[1].n : COMBO_TIERS[0].n;
          else if (kind === 'coins') goal = Math.max(20, Math.round(pr * 0.8));
          else goal = 1;
          const reward = Math.max(15, Math.round(pr * (kind === 'upgrade' ? 0.25 : 0.4)));
          return { i, kind, goal, have: 0, reward, done: false };
        }
        // an event for the mission; 'combo' reports the current streak (best counts), the rest add. true = just completed
        function missionEvent(m, kind, v) {
          if (!m || m.done || m.kind !== kind) return false;
          m.have = kind === 'combo' ? Math.max(m.have, v) : m.have + v;
          if (m.have >= m.goal) {
            m.have = m.goal;
            m.done = true;
            return true;
          }
          return false;
        }
        return {
          COMBO_GAP, COMBO_TIERS, comboNew, comboTier, comboMul, comboHit, comboStep,
          EVENT_VALUE_CAP, eventValueMul, SWEET_DAILY_CAP, sweetTypeForDay, isDailySweet,
          sanitizeComfortSettings, GOLD, goldNew, goldStep, RANKS, rankOf, M_CYCLE, makeMission, missionEvent,
        };
      })();
