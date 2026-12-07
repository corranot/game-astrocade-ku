// Pure save-data sanitization. Platform I/O (lib.get/saveUserGameState) stays in the shell.
const num = (x, d = 0) => {
  const v = Number(x);
  return Number.isFinite(v) && v >= 0 ? v : d;
};
const int = (x, a, b, d = 0) => Math.min(b, Math.max(a, Math.floor(num(x, d))));

/**
 * Normalize a stored save, bounding arrays and numeric fields. Dependencies (defaults, game
 * constants, daily and look sanitizers) are injected so this stays pure and versionable.
 */
export function sanitizeSave(o, cfg) {
  const {
    defaultState, upgrades = [], maxDragons = 400, speciesCount = 30,
    stages = 5, islandCount = 6, languages = [], sanitizeDaily = (d) => d,
    makeLook = (seed) => ({ seed }),
  } = cfg;
  const s = defaultState();
  if (!o || typeof o !== 'object') return s;
  s.gems = num(o.gems);
  s.fruit = num(o.fruit);
  s.xp = num(o.xp);
  s.lvl = int(o.lvl, 1, 999, 1);
  s.best = num(o.best);
  s.tames = int(o.tames, 0, 1e9);
  s.asc = int(o.asc, 0, 40);
  if (o.up && typeof o.up === 'object')
    for (const u of upgrades) s.up[u.k] = int(o.up[u.k], 0, u.max);
  if (Array.isArray(o.drs))
    s.drs = o.drs
      .filter((d) => d && typeof d === 'object')
      .slice(0, maxDragons)
      .map((d) => ({ sp: int(d.sp, 0, speciesCount - 1), st: int(d.st, 0, stages - 1), sh: d.sh ? 1 : 0, id: int(d.id, 0, 1e9) }));
  s.ride = int(o.ride, 0, Math.max(0, s.drs.length - 1));
  s.islOpen = int(o.islOpen, 0, islandCount - 1);
  s.isl = int(o.isl, 0, s.islOpen);
  if (Array.isArray(o.dex) && o.dex.length === speciesCount)
    s.dex = o.dex.map((v) => int(v, 0, 2 ** stages - 1));
  for (const d of s.drs) s.dex[d.sp] |= 1 << d.st;
  s.roost = num(o.roost);
  s.lastSeen = num(o.lastSeen);
  if (o.daily && typeof o.daily === 'object') s.daily = sanitizeDaily(o.daily);
  if (Array.isArray(o.eggs))
    s.eggs = o.eggs.slice(0, 3).filter((e) => e && typeof e === 'object').map((e) => ({ r: int(e.r, 0, 4), at: num(e.at) }));
  s.elder = int(o.elder, 0, 63);
  const lang = o.lang === 'pt' ? 'bn' : o.lang;
  if (languages.includes(lang)) s.lang = lang;
  const langOrder = Array.isArray(o.langOrder) ? o.langOrder.map((l) => (l === 'pt' ? 'bn' : l)) : null;
  if (langOrder && langOrder.length === languages.length && languages.every((l) => langOrder.includes(l))) s.langOrder = langOrder;
  s.sfx = o.sfx !== false;
  s.bgm = o.bgm !== false;
  s.fps = !!o.fps;
  s.rm = !!o.rm;
  s.seen = int(o.seen, 0, 2 ** 30);
  s.tips = int(o.tips, 0, 2 ** 30);
  s.manRide = !!o.manRide;
  s.ftue = int(o.ftue, 0, 9);
  s.lastEv = Math.floor(Number(o.lastEv)) || -1;
  if (o.look && typeof o.look === 'object' && typeof o.look.seed === 'number') s.look = makeLook(o.look.seed);
  s.nid = Math.max(int(o.nid, 1, 1e9, 1), ...s.drs.map((d) => d.id + 1), 1);
  // Additive, safe defaults for the once-daily Sky Festival; never rewrite existing fields.
  s.festivalDay = Number.isFinite(Number(o.festivalDay)) ? Math.floor(Number(o.festivalDay)) : (s.festivalDay ?? -1);
  s.festivalEndAt = num(o.festivalEndAt);
  s.festivalIsland = int(o.festivalIsland, 0, islandCount - 1, s.festivalIsland || 0);
  s.festivalSpawned = !!o.festivalSpawned;
  s.festivalClaimDay = Number.isFinite(Number(o.festivalClaimDay)) ? Math.floor(Number(o.festivalClaimDay)) : (s.festivalClaimDay ?? -1);
  return s;
}
