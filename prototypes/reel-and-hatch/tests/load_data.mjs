// Loads js/05_data.js (the game's data tables and pure formulas) in node: the game-only imports need
// the browser and three.js, so test constants and a tiny stand-in core are spliced into a temp copy.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const core = {
  CFG: { camera: { sensitivity: 1 }, economy: { cashMul: 1 }, chase: { speedMul: 1 }, eggs: { luckMul: 1 }, farm: { hatchMul: 1 } },
  LG: 'en',
  S: { up: { luck: 0, plots: 0, incubator: 0, reel: 0 }, rodId: 1, rods: [1], boosts: {}, codex: [], speed: 10, tmId: 1,
       hand: [], farm: [], trails: [], trailId: 0, auras: [], auraId: 0, best: 1 },
  rnd: Math.random,
};
globalThis.__TEST_CORE__ = core;

export async function loadData() {
  const src = fs.readFileSync(new URL('../js/05_data.js', import.meta.url), 'utf8');
  const head = 'import"./00_core.js";import{CFG,R,S,TN,TX,clamp}from"./00_core.js";import{FESTIVAL_DROP_CHANCE,FESTIVAL_EGG_ID,canRollFestivalEgg,eventCreaturePick}from"./event_rules.js";import{FIRST_SAFE_EGG_REWARD}from"./experience_rules.js";';
  if (!src.startsWith(head)) throw new Error('05_data.js imports changed; update tests/load_data.mjs');
  const stub = 'const __C=globalThis.__TEST_CORE__,CFG=__C.CFG,LG=__C.LG,S=__C.S,R=()=>__C.rnd(),TN=s=>s,TX=s=>__C.LG==="id"&&s==="Your farm pays more"?"Kebunmu menghasilkan lebih banyak":__C.LG==="id"&&s==="Rarer eggs on every cast"?"Telur langka di setiap lemparan":__C.LG==="id"&&s==="Run and train faster"?"Lari dan latihan lebih cepat":__C.LG==="id"&&s==="Hatch an egg"?"Tetas telur":__C.LG==="id"&&s==="RUN HOME!"?"LARI PULANG!":s,clamp=(v,a,b)=>v<a?a:v>b?b:v,FESTIVAL_DROP_CHANCE=.12,FESTIVAL_EGG_ID=47,canRollFestivalEgg=(n,start,now)=>n===11&&Number.isFinite(start)&&start>0&&now>=start&&now<start+604800000,eventCreaturePick=(cs,r)=>{const a=cs.filter(c=>c.event).sort((x,y)=>x.rank-y.rank);if(!a.length)return null;const x=(r||0)*100;return a[x<55?0:x<90?1:2]},FIRST_SAFE_EGG_REWARD=10000;';
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rh-')), '05_data.mjs');
  fs.writeFileSync(file, stub + src.slice(head.length));
  return import(pathToFileURL(file).href);
}

// Deterministic PRNG for repeatable odds checks.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
