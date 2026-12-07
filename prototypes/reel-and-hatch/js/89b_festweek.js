/* Weekly Festival checklist: three goals per festival week (catch 3 Lantern Eggs, hatch a Lantern creature, play on
   3 festival days) shown on the festival badge and in a panel with a CLAIM button each. Lantern Luck: the first
   festival catch of each day is a Lantern Egg (rolled in 05_data.js), announced here when it lands.
   Rules live in festweek_rules.js; this module counts events, renders the badge line and the panel, and pays out. */
import { $, R, S, TX, fmt, saveSoon } from "./00_core.js";
import { EGGS, EGG_BY, HAND_MAX, LANTERN_LUCK, eggQuality, luckOf, rar } from "./05_data.js";
import { sfx } from "./10_audio.js";
import { misTap } from "./57_mission.js";
import { addMoney, farmRate } from "./60_farm.js";
import { PANEL, icoSvg, openPanel, pic, renderPanel, rowHtml } from "./65_shop.js";
import { iaFresh } from "./66_itemart.js";
import { GAME, SEL } from "./70_play.js";
import { coinFly, hudRefresh, popup, refreshHotbar, toast } from "./80_ui.js";
import { FESTIVAL_CREATURE_IDS, FESTIVAL_DURATION_MS, FESTIVAL_EGG_ID, festivalActive, festivalDaysLeft, festivalWeek } from "./event_rules.js";
import { FW_GOALS, fwFor, fwHave, fwDone, fwPlayDay, fwReady, fwReadyCount } from "./festweek_rules.js";
import { addHandItem } from "./inventory_rules.js";

/** Reward sizes; tuning values. */
const FWCFG = { CASH_S: 600, CASH_MIN: 2000, FROM_TUT: 7 };
const FW_UI = { line: null, last: "", t: 0 };

const fwOn = (now = Date.now()) => S.tut >= FWCFG.FROM_TUT && festivalActive(S.festivalStart, now);
/** This week's checklist, cleaned and reset when the festival week moved on. */
function fwNow(now = Date.now()) {
  const wk = festivalWeek(S.festivalStart, now);
  if (!S.fw || S.fw.wk !== wk) S.fw = fwFor(S.fw, wk);
  return S.fw;
}
const cashOf = () => Math.max(FWCFG.CASH_MIN, Math.floor(farmRate() * FWCFG.CASH_S));
const GOAL_TX = [() => TX("Catch 3 Lantern Eggs"), () => TX("Hatch a Lantern creature"), () => TX("Play on 3 festival days")];
const REWARD_TX = [() => "+$" + fmt(cashOf()), () => TX("Lantern Egg"), () => TX("Mythic Egg")];
/** A paper festival lantern, drawn in the HUD icon style (the 3D creature renders crop badly at this size). */
const LANTERN_SVG = '<svg viewBox="0 0 24 24" width="34" height="34" stroke="#06304f" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">' +
  '<path d="M12 1.4v2.4" fill="none"/><rect x="8" y="3.6" width="8" height="2.4" rx="1" fill="#b8742e"/>' +
  '<ellipse cx="12" cy="12.2" rx="7.6" ry="6.4" fill="#ff5a4a"/><ellipse cx="12" cy="12.2" rx="3.2" ry="4" fill="#ffd23c" stroke="none"/>' +
  '<path d="M12 5.9v12.6M8 6.9c-1.8 3-1.8 7.6 0 10.6M16 6.9c1.8 3 1.8 7.6 0 10.6" fill="none" stroke="#a8282a" stroke-width="1"/>' +
  '<rect x="8" y="18.2" width="8" height="2.4" rx="1" fill="#b8742e"/><path d="M12 20.6v2.4" stroke="#ffd23c" stroke-width="1.8"/></svg>';
const GOAL_PIC = [() => pic("egg" + FESTIVAL_EGG_ID), () => LANTERN_SVG, () => icoSvg("chest")];

function mythic() {
  const eggs = EGGS.filter((e) => e.rarity === "mythic" && !e.event);
  return eggs[Math.floor(R() * eggs.length)];
}
function giveEgg(e) {
  if (!addHandItem(S.hand, { kind: "egg", id: e.id, q: eggQuality(luckOf(Date.now()), false) }, HAND_MAX)) return false;
  SEL.idx = S.hand.length; refreshHotbar(); popup(TX("GIFT!"), e.name, rar(e.rarity).colour, 2.6, false);
  return true;
}

/** Claims goal i: pays the reward and marks it, or says why not. */
function fwClaim(i) {
  const f = fwNow();
  if (!fwReady(f, i)) return;
  const g = FW_GOALS[i];
  if (g.reward === "cash") { const c = cashOf(); addMoney(c); coinFly(10); toast("+$" + fmt(c) + "!", "gold"); }
  else if (!giveEgg(g.reward === "lantern" ? EGG_BY.get(FESTIVAL_EGG_ID) : mythic())) {
    toast(TX("Hands full! Store an egg or move/sell a pet first."), "bad"); return;
  }
  f.got |= 1 << i; sfx("gift", 1); saveSoon(true); hudRefresh(true); renderPanel(); FW_UI.last = "";
}

function fwRender() {
  const f = fwNow(), now = Date.now(), l = $("fwList");
  let h = "";
  FW_GOALS.forEach((g, i) => {
    const done = fwDone(f, i), ready = fwReady(f, i);
    // CLAIM is a button only when the goal is ready; otherwise a plain progress or DONE chip, never a dead button
    const row = rowHtml({ ic: GOAL_PIC[i](), name: GOAL_TX[i](), col: done ? "#9fe6a0" : "#ffd23c", can: ready,
      sub: "<br>" + REWARD_TX[i](), btn: ready ? TX("CLAIM") : "", act: "fw:" + i, cls: "gold" });
    h += ready ? row : row.slice(0, -6) + '<div class="fwProg tx' + (done ? " done" : "") + '" data-fw="' + i + '">' +
      (done ? TX("DONE") : fwHave(f, i) + "/" + g.need) + "</div></div>";
  });
  h += '<div class="fwFoot tx">' + TX("New goals in {d}d", { d: festivalDaysLeft(S.festivalStart, now) }) + "</div>";
  l.innerHTML !== h && (l.innerHTML = h, iaFresh());
}

/** Catch and hatch events from the mission bus. */
function fwEvent(k, v, id) {
  if (!fwOn()) return;
  const f = fwNow();
  const luck = k === "catch" && LANTERN_LUCK.hit;
  if (k === "catch") LANTERN_LUCK.hit = false;
  if (k === "catch" && id === FESTIVAL_EGG_ID) {
    f.l++;
    if (luck) { popup(TX("LANTERN LUCK!"), TX("First catch of the day"), "#ffd23c", 2.4, false); }
  } else if (k === "hatch" && FESTIVAL_CREATURE_IDS.includes(id)) f.h++;
  else return;
  FW_UI.last = ""; saveSoon();
}

/** Makes the festival badge a button and adds its checklist line. */
export function fwInit() {
  misTap(fwEvent);
  PANEL.fest = fwRender; PANEL.fw = fwClaim;
  const b = $("festivalHud");
  if (!b) return;
  b.classList.add("fwBtn"); b.setAttribute("role", "button");
  let at = 0;
  const run = () => { if (GAME.phase === "play" && b.classList.contains("on")) openPanel("pnFest"); };
  b.addEventListener("pointerup", (e) => { if (e.button === 0 || e.pointerType === "touch" || e.pointerType === "pen") { at = performance.now(); e.preventDefault(); run(); } });
  b.addEventListener("click", () => { performance.now() - at > 500 && run(); });
  // the click that follows the opening touch lands on the new panel's backdrop; it must not close it again
  const p = $("pnFest");
  p.addEventListener("click", (e) => { e.target === p && performance.now() - at < 500 && (e.preventDefault(), e.stopImmediatePropagation()); }, true);
}

/** Marks today's festival day and refreshes the badge's goal line (a few times a second). */
export function fwUpdate(dt) {
  if ((FW_UI.t -= dt) > 0) return;
  FW_UI.t = 0.25;
  const b = $("festivalHud");
  if (!b) return;
  if (!FW_UI.init) { FW_UI.init = true; fwInit(); }
  const now = Date.now();
  if (!fwOn(now)) { FW_UI.line && (FW_UI.line.remove(), FW_UI.line = null, FW_UI.last = ""); return; }
  const f = fwNow(now), d0 = f.d;
  fwPlayDay(f, Math.floor(((now - S.festivalStart) % FESTIVAL_DURATION_MS) / 864e5));
  f.d !== d0 && saveSoon();
  if (!FW_UI.line || !FW_UI.line.isConnected) { FW_UI.line = document.createElement("span"); FW_UI.line.className = "fwLine"; b.append(FW_UI.line); FW_UI.last = ""; }
  const n = fwReadyCount(f), got = FW_GOALS.filter((_, i) => fwDone(f, i)).length;
  const tx = n ? TX("REWARD READY! Tap") : got === FW_GOALS.length ? TX("All goals done!") : TX("Goals {n}/3 - tap", { n: got });
  if (tx !== FW_UI.last) { FW_UI.last = tx; FW_UI.line.textContent = tx; b.classList.toggle("fwReady", n > 0); }
}

export { FWCFG, fwClaim };
