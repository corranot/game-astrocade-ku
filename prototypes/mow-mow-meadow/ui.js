// PROTOTYPE - NOT FOR PRODUCTION
// HUD and overlays, drawn as garden stationery (cream paper, dark teal ink, coral for the one thing to press).
// Grid in 720-wide design units (--u): margin 32 plus the safe area, one height of 80 for every pill and button,
// gaps of 16, icons 48, one number size. Top row: coin pill, progress pill, then the button column on the same
// margin. Every pill and button carries a short caption (24 units) under it, and the row under the top row holds
// the goal line: one sentence that says what to do now. Nothing sits in the bottom half during play. The layer ignores touches except on its buttons.

const I = {
  coin: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#f6b93b" stroke="#b97f1c" stroke-width="4"/><circle cx="24" cy="24" r="12" fill="none" stroke="#fbe08e" stroke-width="4"/><path d="M24 15c-5 3-5 12 0 18 5-6 5-15 0-18z" fill="#fff3c4"/></svg>',
  star: '<svg viewBox="0 0 48 48"><path d="M24 4l6.2 12.6 13.8 2-10 9.8 2.4 13.8L24 35.6 11.6 42.2 14 28.4 4 18.6l13.8-2z" stroke-width="4" stroke-linejoin="round"/></svg>',
  book: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M24 12c-4-3-10-4-16-3v27c6-1 12 0 16 3 4-3 10-4 16-3V9c-6-1-12 0-16 3zM24 12v27"/></svg>',
  tool: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M30 8a9 9 0 0 0-8.6 11.8L8 33.2a4.8 4.8 0 0 0 6.8 6.8l13.4-13.4A9 9 0 0 0 40 18l-6 6-6-2-2-6 6-6c-.7-1.3-1.3-2-2-2z"/></svg>',
  snd: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 19v10h7l9 8V11l-9 8z" fill="currentColor"/><path class="w" d="M31 17c3 4 3 10 0 14M36 12c6 7 6 17 0 24"/><path class="x" d="M31 19l10 10M41 19L31 29"/></svg>',
  x: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"><path d="M13 13l22 22M35 13L13 35"/></svg>',
  hand: '<svg viewBox="0 0 64 64"><path d="M24 30V12a5 5 0 0 1 10 0v14l12 3a7 7 0 0 1 5 8l-2 12a9 9 0 0 1-9 7H30a9 9 0 0 1-7-4L12 38a4.5 4.5 0 0 1 7-5z" fill="#fff6e3" stroke="#1f4f4a" stroke-width="4" stroke-linejoin="round"/></svg>',
  map: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12l12-4 12 4 12-4v28l-12 4-12-4-12 4zM18 8v28M30 12v28"/></svg>',
  lock: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="21" width="28" height="20" rx="5" fill="currentColor"/><path d="M16 21v-6a8 8 0 0 1 16 0v6"/></svg>',
  share: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M24 30V8M15 16l9-9 9 9M10 26v12h28V26"/></svg>',
  check: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 25l10 10 18-22"/></svg>',
  deck: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="18" width="36" height="14" rx="7"/><path d="M2 25h4M42 25h4M12 12l-4-4M36 12l4-4"/></svg>',
  engine: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M27 5L11 27h11l-3 16 18-24H25z"/></svg>',
  baler: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="2" fill="currentColor"/></svg>',
  gear: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="7"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.5 10.5l4.3 4.3M33.2 33.2l4.3 4.3M10.5 37.5l4.3-4.3M33.2 14.8l4.3-4.3"/></svg>',
  hat: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 30c0-10 4-18 12-18s12 8 12 18"/><ellipse cx="24" cy="31" rx="20" ry="6"/></svg>',
  paw: '<svg viewBox="0 0 48 48" fill="currentColor"><ellipse cx="24" cy="31" rx="11" ry="9"/><circle cx="10" cy="20" r="5"/><circle cx="19" cy="11" r="5"/><circle cx="30" cy="11" r="5"/><circle cx="39" cy="20" r="5"/></svg>',
  toy: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="17"/><path d="M8 20c10 6 22 6 32 0M24 7c-6 10-6 24 0 34"/></svg>',
  ribbon: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="18" r="11"/><path d="M17 27l-4 15 11-6 11 6-4-15"/></svg>',
  brush: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M40 7L21 26l5 5L43 10z" fill="currentColor"/><path d="M19 28c-6 0-8 4-8 8 0 3-3 4-5 4 3 3 16 4 18-7z" fill="currentColor"/></svg>',
  sun: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"><circle cx="24" cy="24" r="8" fill="currentColor"/><path d="M24 5v5M24 38v5M5 24h5M38 24h5M11 11l3.5 3.5M33.5 33.5L37 37M11 37l3.5-3.5M33.5 14.5L37 11"/></svg>',
  music: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 34V12l20-4v22"/><circle cx="13" cy="34" r="5" fill="currentColor"/><circle cx="33" cy="30" r="5" fill="currentColor"/></svg>',
  calm: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18c6-6 12 6 18 0s12 6 18 0M6 30c6-6 12 6 18 0s12 6 18 0"/></svg>',
  globe: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"><circle cx="24" cy="24" r="18"/><path d="M6 24h36M24 6c-8 10-8 26 0 36M24 6c8 10 8 26 0 36"/></svg>',
  flip: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 16h30l-7-7M40 32H10l7 7"/></svg>',
  redo: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M38 24a14 14 0 1 1-5-10.7M38 8v9h-9"/></svg>',
  gift: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="21" width="32" height="21" rx="3"/><path d="M5 13h38v8H5zM24 13v29M24 13c-3-8-13-8-11-3 1 3 6 3 11 3zm0 0c3-8 13-8 11-3-1 3-6 3-11 3z"/></svg>',
  next: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 24h29M27 12l12 12-12 12"/></svg>',
  grass: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 42c2-12 2-20 6-30 1 10 3 18 4 30M19 42c1-14 3-24 7-36 1 12 2 24 2 36M31 42c2-10 4-17 10-25-2 9-2 17-2 25"/></svg>',
  rake: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M33 6L19 30M9 26l18 10M11 30l-3 6M17 33l-3 6M23 36l-3 6"/></svg>',
  shears: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="36" r="6"/><circle cx="31" cy="38" r="6"/><path d="M17 31L38 7M27 33L15 9"/></svg>',
  hammer: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 40l18-18"/><path d="M21 13l8-6 12 12-6 8z"/></svg>',
  can: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 18h20v20H10z"/><path d="M30 24l12-10M14 18c0-8 12-8 12 0"/><path d="M40 20v2M44 18v2" stroke-width="3.5"/></svg>',
  seed: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M24 42V24"/><path d="M24 26c-10 0-13-7-13-12 6 0 13 3 13 12zM24 22c0-8 5-12 13-12 0 6-4 12-13 12z"/><path d="M14 42h20"/></svg>',
};
export const ICONS = I;

const CSS = `
/* one layout spec, in design units (720 across a phone): margin 32, gap 16, control height 80, button width 112, info-chip height 56, corner radius 28, border 4, caption 22/24. Everything below is placed from these. */
#app{--u:.5px;--ink:#1f4f4a;--paper:#fff6e3;--edge:#e9d7ad;--coral:#e9795b;--gold:#f6b93b;--leaf:#7cc25a;--m:calc(var(--u)*32);--h:calc(var(--u)*80);--g:calc(var(--u)*16);--bw:calc(var(--u)*112);--hs:calc(var(--u)*56);--r:calc(var(--u)*28);--bd:calc(var(--u)*4);--capf:calc(var(--u)*22);--capl:calc(var(--u)*24);
 --st:calc(var(--m) + env(safe-area-inset-top,0px));--sb:calc(var(--m) + env(safe-area-inset-bottom,0px));--sl:calc(var(--m) + env(safe-area-inset-left,0px));--sr:calc(var(--m) + env(safe-area-inset-right,0px));
 font-family:"Baloo 2","Arial Rounded MT Bold","Nunito","Varela Round","Noto Sans","Noto Sans Arabic","Noto Sans Devanagari","Noto Sans Bengali",system-ui,sans-serif;font-weight:800;color:var(--ink)}
.hud{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.hud button{pointer-events:auto;cursor:pointer;font:inherit;color:inherit;border:0;padding:0;margin:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.hud svg{display:block}
.paper{background:linear-gradient(#fffaf0,var(--paper));border:var(--bd) solid var(--edge);border-radius:var(--r);box-shadow:0 calc(var(--u)*6) 0 rgba(31,79,74,.28),0 calc(var(--u)*12) calc(var(--u)*24) rgba(31,79,74,.18);box-sizing:border-box}
/* the frame: a phone-wide column, centred on a tablet; the top grid inside it holds every HUD item on the same tracks */
.frame{position:absolute;top:0;bottom:0;left:50%;width:min(100%,calc(var(--u)*720));transform:translateX(-50%);pointer-events:none}
.top{position:absolute;top:var(--st);left:var(--sl);right:var(--sr);display:grid;grid-template-columns:auto minmax(0,1fr) var(--bw);grid-auto-rows:var(--h);gap:var(--g);pointer-events:none}
.coins{grid-column:1;grid-row:1}.prog{grid-column:2;grid-row:1}.btn.mute{grid-row:1}.top>.btn{grid-column:3}.strip{grid-column:1/3;grid-row:2;position:relative;min-width:0}.quest{grid-column:1/3;grid-row:3;display:flex;gap:var(--g);min-width:0}.quest[hidden]{display:none}
.hud.lefty .top{grid-template-columns:var(--bw) minmax(0,1fr) auto}.hud.lefty .coins{grid-column:3}.hud.lefty .top>.btn{grid-column:1}.hud.lefty .strip,.hud.lefty .rcpt,.hud.lefty .quest{grid-column:2/4}
.pill{position:relative;height:var(--h);display:flex;align-items:center;gap:calc(var(--u)*8);padding:0 calc(var(--u)*20) 0 calc(var(--u)*12);min-width:0}
.pill>svg,.pill>i{width:calc(var(--u)*48);height:calc(var(--u)*48);flex:none}
.num{font-size:calc(var(--u)*38);line-height:1;font-variant-numeric:tabular-nums;direction:ltr;letter-spacing:0}
.coins{min-width:calc(var(--u)*168)}
.stk{display:flex;flex-direction:column;justify-content:center;min-width:0;flex:1}
.pr{display:flex;align-items:center;gap:calc(var(--u)*12);height:calc(var(--u)*38)}
.coins.bump,.btn.bump,.prog.bump{animation:bump .3s ease-out}
.prog{padding:0 calc(var(--u)*20)}
.bar{position:relative;flex:1;margin-inline-end:calc(var(--u)*16);height:calc(var(--u)*24);border-radius:calc(var(--u)*12);background:#dfe9c8;box-shadow:inset 0 calc(var(--u)*3) 0 rgba(31,79,74,.18)}
.bar b{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:inherit;background:repeating-linear-gradient(90deg,#8ccb62 0 calc(var(--u)*16),#74b84e calc(var(--u)*16) calc(var(--u)*32));transition:width .25s ease-out}
.bar i{position:absolute;top:50%;width:calc(var(--u)*36);height:calc(var(--u)*36);margin:calc(var(--u)*-18);fill:#fff6e3;stroke:#b9c59a;transition:fill .2s,stroke .2s}
.bar i svg{width:100%;height:100%}
.bar i.on{fill:var(--gold);stroke:#b97f1c;animation:stamp .45s ease-out}
.pct{min-width:calc(var(--u)*88);text-align:end}
/* the one caption style: inside its control, under the value or the icon */
.cap{font-size:var(--capf);line-height:var(--capl);height:var(--capl);white-space:nowrap;opacity:.72;pointer-events:none;display:block;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.btn{width:var(--bw);height:var(--h);display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;transition:transform .08s,opacity .2s}
.btn svg{width:calc(var(--u)*40);height:calc(var(--u)*40)}
.btn:active{transform:translateY(calc(var(--u)*4))}
.btn[hidden]{display:none}
.btn em{position:absolute;top:calc(var(--u)*-6);inset-inline-end:calc(var(--u)*-6);width:calc(var(--u)*20);height:calc(var(--u)*20);border-radius:50%;background:var(--coral);border:var(--bd) solid var(--paper);display:none}
.btn.dot em{display:block;animation:pulse 1.2s ease-in-out infinite}
.mute .x{display:none}.mute.off .w{display:none}.mute.off .x{display:block}

.goal{position:absolute;inset:0;padding:0 calc(var(--u)*24);font-size:calc(var(--u)*26);line-height:1.2;text-align:center;display:flex;align-items:center;justify-content:center}
.goal:empty,.strip.busy .goal{display:none}
.goal.bump{animation:glow .3s ease-out}@keyframes glow{40%{filter:brightness(1.1)}}
.chip{position:absolute;inset:0;display:flex;align-items:center;gap:calc(var(--u)*12);padding:0 calc(var(--u)*16);justify-content:center;font-size:calc(var(--u)*26);line-height:1.2;animation:drop .22s cubic-bezier(.3,1.5,.5,1)}
.chip>span{min-width:0;text-align:center}.chip small{font-size:var(--capf);opacity:.72}
.chip.out{animation:lift .16s ease-in forwards}
.chip canvas,.chip svg{width:calc(var(--u)*56);height:calc(var(--u)*56);flex:none}
.stick{position:absolute;width:calc(var(--u)*176);height:calc(var(--u)*176);margin:calc(var(--u)*-88);border-radius:50%;border:calc(var(--u)*5) solid rgba(255,246,227,.75);background:rgba(31,79,74,.14);box-sizing:border-box;opacity:0;transition:opacity .12s}
.stick.on{opacity:1}
.stick i{position:absolute;left:50%;top:50%;width:calc(var(--u)*72);height:calc(var(--u)*72);margin:calc(var(--u)*-36);border-radius:50%;background:radial-gradient(circle at 40% 35%,#fffaf0,#e9d7ad);box-shadow:0 0 0 calc(var(--u)*4) rgba(31,79,74,.6)}
.fly{position:absolute;left:0;top:0;width:calc(var(--u)*44);height:calc(var(--u)*44);margin:calc(var(--u)*-22);will-change:transform;display:none}
.fly svg{width:100%;height:100%}
.ft{position:absolute;left:0;top:0;font-size:calc(var(--u)*40);color:#fff6e3;-webkit-text-stroke:calc(var(--u)*7) var(--ink);paint-order:stroke fill;white-space:nowrap;transform:translate(-50%,-50%);animation:rise .9s ease-out forwards;display:flex;align-items:center;gap:calc(var(--u)*6)}
.ft svg{width:calc(var(--u)*40);height:calc(var(--u)*40)}
.rv{position:absolute;inset:0;display:none;--k:0}.rv.on{display:block}
.rv canvas{position:absolute;inset:0;width:100%;height:100%;clip-path:inset(0 0 0 calc(var(--k) * 100%))}
.rv .ln{position:absolute;top:0;bottom:0;left:calc(var(--k) * 100%);width:calc(var(--u)*10);margin-left:calc(var(--u)*-5);background:linear-gradient(90deg,rgba(255,246,227,0),#fff6e3 40%,#fff6e3 60%,rgba(255,246,227,0));box-shadow:0 0 calc(var(--u)*28) calc(var(--u)*6) rgba(255,224,150,.85);display:none}.rv.mid .ln{display:block}
.rv .lb{position:absolute;top:64%;padding:0 calc(var(--u)*24);height:var(--h);line-height:calc(var(--h) - var(--bd)*2);font-size:calc(var(--u)*32);background:linear-gradient(#fffaf0,var(--paper));border:var(--bd) solid var(--edge);border-radius:var(--r);box-shadow:0 calc(var(--u)*6) 0 rgba(31,79,74,.28);box-sizing:border-box;white-space:nowrap}
.rv .bf{right:var(--m)}.rv .af{left:var(--m);opacity:0;transition:opacity .25s}.rv.mid .af{opacity:1}
.prog.stg .bar i{display:none}
.vig{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 56%,transparent 46%,rgba(23,51,47,.5) 100%)}
.spot{position:absolute;inset:0;opacity:0;transition:opacity .2s;background:radial-gradient(circle at var(--sx,50%) var(--sy,50%),transparent 0,transparent var(--srr,80px),rgba(18,44,40,var(--dim,.55)) calc(var(--srr,80px) + 48px))}
.spot.on{opacity:1}
.hint{position:absolute;left:0;top:0;width:calc(var(--u)*112);height:calc(var(--u)*112);margin:calc(var(--u)*-20) 0 0 calc(var(--u)*-44);display:none;filter:drop-shadow(0 calc(var(--u)*6) 0 rgba(31,79,74,.3))}
.hint.thumb{display:block;animation:drag 1.5s ease-in-out infinite}
.hint svg{width:100%;height:100%}
.pulse{position:absolute;left:0;top:0;width:calc(var(--u)*160);height:calc(var(--u)*160);margin:calc(var(--u)*-80);border-radius:50%;border:calc(var(--u)*8) solid var(--paper);box-sizing:border-box;display:none}
.pulse.on{display:block;animation:ringp 1.2s ease-out infinite}
/* price labels above the upgrade pads */
.padl{position:absolute;left:0;top:0;height:var(--hs);min-width:calc(var(--u)*248);padding:0 calc(var(--u)*16);display:none;align-items:center;gap:calc(var(--u)*8);transform:translate(-50%,-50%)}
.padl svg{width:calc(var(--u)*36);height:calc(var(--u)*36)}
.padl .kind{display:flex;align-items:center;justify-content:center;width:calc(var(--u)*44);height:calc(var(--u)*44);border-radius:50%;background:var(--ink,#3d4a3a);color:#fff8e6}
.padl .kind svg{width:calc(var(--u)*30);height:calc(var(--u)*30)}
.padl .num{font-size:calc(var(--u)*30)}
.padl .pn{font-size:calc(var(--u)*24);white-space:nowrap;margin-inline-end:auto}
.padl.no{opacity:.75;filter:saturate(.4)}
.arrow{position:absolute;left:0;top:0;width:calc(var(--u)*88);height:calc(var(--u)*88);margin:calc(var(--u)*-44);display:none}
.arrow.on{display:block}
.arrow svg{width:100%;height:100%;filter:drop-shadow(0 calc(var(--u)*5) 0 rgba(31,79,74,.4));animation:arrowgo .7s ease-in-out infinite alternate}
@keyframes arrowgo{from{transform:translateY(calc(var(--u)*10))}to{transform:translateY(calc(var(--u)*-10))}}
.dimmer{position:absolute;inset:0;background:rgba(18,44,40,.2);opacity:0;transition:opacity .2s;pointer-events:none}
.dimmer.on{opacity:1;pointer-events:auto}
.sheet{position:absolute;left:50%;bottom:0;width:min(100%,calc(var(--u)*720));height:72%;transform:translate(-50%,105%);transition:transform .22s cubic-bezier(.3,1.25,.5,1);border-radius:var(--r) var(--r) 0 0;border-bottom:0;display:flex;flex-direction:column;pointer-events:auto;padding-bottom:env(safe-area-inset-bottom,0px)}
/* one height per panel, so the tabs never move under a finger: the album is 72% tall, the shop as tall as its Settings tab (72% at most) */
.sheet.low{height:min(72%,calc(var(--u)*856))}
.sheet.on{transform:translate(-50%,0)}
.sheet .shead{display:flex;align-items:center;justify-content:space-between;gap:var(--g);padding:var(--m) var(--m) 0;flex:none}
.sheet .ttl{display:flex;align-items:center;gap:calc(var(--u)*12);font-size:calc(var(--u)*36);line-height:1.2;min-width:0}
.sheet .ttl i{width:calc(var(--u)*48);height:calc(var(--u)*48);flex:none}.sheet .ttl svg{width:100%;height:100%}
.sheet .head{display:flex;align-items:center;gap:var(--g);padding:var(--g) var(--m);flex:none}
.sheet .tabs{display:flex;gap:var(--g);flex:1;min-width:0}
.tab{flex:1;min-width:0;height:var(--h);border-radius:var(--r);display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f0e3c2;opacity:.75}
.tab svg{width:calc(var(--u)*40);height:calc(var(--u)*40)}
.tab small{font-size:calc(var(--u)*20);line-height:1.2;white-space:nowrap}
.note{font-size:calc(var(--u)*24);line-height:1.3;opacity:.7;margin:0 0 var(--g)}
.tab.on{background:var(--coral);color:#fff6e3;opacity:1}
.sheet .body{overflow-y:auto;overflow-x:hidden;padding:0 var(--m) var(--m);flex:1;min-height:0;display:flex;flex-direction:column;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.sheet .body>*{flex:none}
.sheet .body>.cards.fill{flex:1 0 auto}
.sheet .body>h3:first-child{margin-top:0}
.sheet h3{margin:var(--g) 0 calc(var(--u)*8);min-height:calc(var(--u)*48);font-size:calc(var(--u)*30);line-height:1.5;display:flex;align-items:center;gap:calc(var(--u)*8)}
.sheet h3 span{opacity:.6;font-variant-numeric:tabular-nums;direction:ltr}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--g)}
.grid.g3{grid-template-columns:repeat(3,1fr)}
.cell{aspect-ratio:1;border-radius:var(--r);background:#f3e7c8;position:relative;display:grid;place-items:center;overflow:hidden;border:calc(var(--u)*4) solid transparent;box-sizing:border-box}
.cell canvas,.cell img{width:100%;height:100%;display:block}
.cell.no canvas,.cell.no img{filter:brightness(0) opacity(.16)}
.cell.new{border-color:var(--coral)}
.cell.use{border-color:var(--ink)}
.cell.gold{background:linear-gradient(135deg,#ffe9a8,#f6c95a)}
.cell small{position:absolute;left:0;right:0;bottom:0;padding:calc(var(--u)*2) calc(var(--u)*16);text-align:center;font-size:calc(var(--u)*20);line-height:1.15;background:rgba(255,246,227,.88);overflow-wrap:anywhere}
.cell .tag{position:absolute;inset-inline-end:calc(var(--u)*6);top:calc(var(--u)*6);width:calc(var(--u)*32);height:calc(var(--u)*32)}
.cell .tag svg{width:100%;height:100%}
.cards{display:grid;grid-auto-rows:1fr;gap:var(--g)}
.card{display:flex;align-items:center;gap:var(--g);padding:calc(var(--u)*12) var(--g);border-radius:var(--r);background:#f3e7c8;min-height:calc(var(--u)*112);box-sizing:border-box}
.card .ic{width:var(--h);height:var(--h);border-radius:50%;background:var(--paper);display:grid;place-items:center;flex:none}
.card .ic svg{width:calc(var(--u)*48);height:calc(var(--u)*48)}
.card .mid{flex:1;min-width:0}
.card .nm{font-size:calc(var(--u)*30);line-height:1.2;overflow-wrap:anywhere}
.card .fx{font-size:calc(var(--u)*22);line-height:1.3;opacity:.7}
.card .rbn{display:flex;gap:calc(var(--u)*16);margin-top:calc(var(--u)*4);color:var(--coral)}
.card .rbn span{display:flex;align-items:center;gap:calc(var(--u)*4);font-size:calc(var(--u)*20);color:var(--ink)}
.card .rbn svg{width:calc(var(--u)*32);height:calc(var(--u)*32);color:var(--coral)}
.pips{display:flex;gap:calc(var(--u)*6);margin-top:calc(var(--u)*8)}
.pips i{width:calc(var(--u)*24);height:calc(var(--u)*16);border-radius:calc(var(--u)*8);background:#dccfa8}
.pips i.on{background:var(--leaf)}
/* a Buy button is a centred stack: the word on top, coin and price as one group under it, both on the button's centre line */
.card .buy{height:var(--h);width:calc(var(--u)*192);border-radius:var(--r);background:var(--coral);color:#fff6e3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*2);padding:0 calc(var(--u)*12);box-shadow:0 calc(var(--u)*6) 0 #b9553c;flex:none;box-sizing:border-box}
.card .buy small{font-size:calc(var(--u)*24);line-height:calc(var(--u)*26);white-space:nowrap}
.buy .pc{display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*8);height:calc(var(--u)*32)}
.buy .pc svg{width:calc(var(--u)*32);height:calc(var(--u)*32);flex:none}
.buy .num{font-size:calc(var(--u)*32)}
.card .buy:active{transform:translateY(calc(var(--u)*4));box-shadow:0 calc(var(--u)*2) 0 #b9553c}
.card .buy.no{background:#cfc4a4;box-shadow:0 calc(var(--u)*6) 0 #a89d80;color:#5b5746}
.card .buy.done{background:var(--leaf);box-shadow:0 calc(var(--u)*6) 0 #5a9a3e}
.sw{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--g)}
.sw button{aspect-ratio:1;border-radius:var(--r);position:relative;border:calc(var(--u)*6) solid #f3e7c8;box-sizing:border-box;display:grid;place-items:end center;overflow:hidden}
.sw button.use{border-color:var(--ink)}
.sw button small{background:rgba(255,246,227,.92);border-radius:calc(var(--u)*18);padding:0 calc(var(--u)*16);margin-bottom:calc(var(--u)*6);font-size:calc(var(--u)*24);line-height:1;height:calc(var(--u)*36);display:flex;align-items:center;gap:calc(var(--u)*4);direction:ltr}
.sw button small svg{width:calc(var(--u)*24);height:calc(var(--u)*24)}
.set{display:grid;grid-template-columns:1fr 1fr;gap:var(--g)}
.set button{height:var(--h);border-radius:var(--r);background:var(--coral);color:#fff6e3;display:flex;align-items:center;gap:calc(var(--u)*8);justify-content:center;padding:0 calc(var(--u)*16);font-size:calc(var(--u)*24);line-height:1.15;text-align:center;min-width:0}
.set button.off{background:#e3d7b6;color:var(--ink)}
.set button svg{width:calc(var(--u)*40);height:calc(var(--u)*40);flex:none}
.langs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--g)}
.langs button{height:var(--h);display:flex;align-items:center;justify-content:center;padding:0 calc(var(--u)*16);min-width:0;border-radius:var(--r);background:#f0e3c2;font-size:calc(var(--u)*24);white-space:nowrap}
.langs button.on{background:var(--ink);color:#fff6e3}
.lane{position:relative;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;gap:var(--g)}
.lane .badge{position:relative;border-radius:var(--r);background:#f3e7c8;padding:calc(var(--u)*12) calc(var(--u)*16);display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*4);min-height:calc(var(--u)*176);box-sizing:border-box}
.badge canvas{width:calc(var(--u)*96);height:calc(var(--u)*96)}
.badge.no{opacity:.5}
.badge.day{background:#ffe9a8;box-shadow:inset 0 0 0 calc(var(--u)*4) var(--gold)}
.badge.cur{box-shadow:inset 0 0 0 calc(var(--u)*6) var(--coral)}
.badge .st{display:flex;gap:calc(var(--u)*2)}
.badge .st svg{width:calc(var(--u)*28);height:calc(var(--u)*28);fill:#fff6e3;stroke:#b9c59a}
.badge .st svg.on{fill:var(--gold);stroke:#b97f1c}
.badge small{font-size:calc(var(--u)*22);line-height:1.2;text-align:center;overflow-wrap:anywhere;max-width:100%}
.rcpt{grid-column:1/3;grid-row:2/7;z-index:2;transform:translateY(-140%);transition:transform .22s cubic-bezier(.3,1.35,.5,1);padding:calc(var(--u)*16) calc(var(--u)*20);display:grid;grid-template-columns:calc(var(--u)*112) minmax(0,1fr) auto;grid-template-rows:calc(var(--u)*60) calc(var(--u)*64) var(--h) calc(var(--u)*64) var(--h);column-gap:var(--g);row-gap:calc(var(--u)*16);align-items:center;align-content:center;pointer-events:none}
.rcpt.on{transform:none}
.hud.rc .strip,.hud.rc .quest,.hud.qt .strip,.hud.qt .quest{visibility:hidden}
.rcpt:not(.on){visibility:hidden;transition:transform .16s ease-in,visibility 0s .16s}
.rcpt canvas{grid-column:1;grid-row:1/4;width:calc(var(--u)*112);height:calc(var(--u)*112);border-radius:50%;background:#f3e7c8}
.rcpt .hd{grid-column:2/4;grid-row:1;display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u)*8);min-width:0}.rcpt .big{grid-column:2;grid-row:2}.rcpt .stars{grid-column:2;grid-row:3}.rcpt .tip{grid-column:3;grid-row:2;justify-self:end}.rcpt .sh{grid-column:3;grid-row:3;justify-self:end}.rcpt .upb{grid-column:1/4;grid-row:4}.rcpt .acts{grid-column:1/4;grid-row:5}
.rcpt .big{font-size:calc(var(--u)*64);line-height:1;font-variant-numeric:tabular-nums}
.rcpt .nm{font-size:calc(var(--u)*26);line-height:1.15;opacity:.75;overflow-wrap:anywhere;min-width:0}
.rcpt .stars{display:flex;gap:calc(var(--u)*4)}
.rcpt .stars svg{width:calc(var(--u)*48);height:calc(var(--u)*48);fill:#f3e7c8;stroke:#d5c79d}
.rcpt .stars svg.on{fill:var(--gold);stroke:#b97f1c;animation:stamp .45s ease-out}
.rcpt .rb{display:flex;gap:calc(var(--u)*4);color:var(--coral);flex:none}
.rcpt .rb svg{width:calc(var(--u)*40);height:calc(var(--u)*40)}
.rcpt .tip{display:grid;grid-template-columns:auto auto;justify-content:end;align-items:center;column-gap:calc(var(--u)*6);font-size:calc(var(--u)*38);line-height:1}.rcpt .tip small{grid-column:1/3;text-align:end;line-height:var(--capl)}
.rcpt .tip small,.rcpt .rb small{font-size:var(--capf);color:var(--ink);opacity:.72}
.rcpt .rb{align-items:center;margin-inline-end:calc(var(--u)*-6)} /* the ribbon drawing has 3 px of air inside its box: pull it onto the card's right edge, in line with the tip and Share */
.rcpt .tip svg{width:calc(var(--u)*40);height:calc(var(--u)*40)}
.rcpt button{pointer-events:auto;position:relative;height:var(--h);border-radius:var(--r);padding:0 calc(var(--u)*20);background:var(--coral);color:#fff6e3;display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*8);font-size:calc(var(--u)*26);line-height:1.1;box-shadow:0 calc(var(--u)*6) 0 #b9553c;box-sizing:border-box}
.rcpt button:active{transform:translateY(calc(var(--u)*4))}
/* the quiet buttons of the card (Share, Shop) are paper; the one that leads on (Next garden, Open) is coral */
.rcpt .sh,.rcpt .sb{background:linear-gradient(#fffaf0,var(--paper));color:var(--ink);border:var(--bd) solid var(--edge);box-shadow:0 calc(var(--u)*6) 0 rgba(31,79,74,.28)}
.rcpt .acts{display:flex;gap:var(--g);min-width:0}
.rcpt .nx{flex:1 1 0;min-width:0;overflow:hidden;font-size:calc(var(--u)*28)}
.rcpt .nx .cd{position:absolute;left:0;right:0;bottom:0;height:calc(var(--u)*10);background:rgba(120,40,20,.28)}
.rcpt .nx .cd b{display:block;height:100%;background:#fff6e3;transform-origin:left;transform:scaleX(var(--cd,1))}
[dir=rtl] .rcpt .nx .cd b{transform-origin:right}[dir=rtl] .rcpt .nx svg{transform:scaleX(-1)}
.rcpt .sb em{position:absolute;top:calc(var(--u)*-16);inset-inline-end:calc(var(--u)*2);width:calc(var(--u)*20);height:calc(var(--u)*20);border-radius:50%;background:var(--coral);border:var(--bd) solid var(--paper);display:none}
.rcpt .sb.dot em{display:block;animation:pulse 1.2s ease-in-out infinite}
.rcpt .acts>.sb:only-child{flex:1}
.rcpt .upb{display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:calc(var(--u)*12);align-items:center;align-content:center;min-width:0}
.rcpt .upb>svg{width:calc(var(--u)*48);height:calc(var(--u)*48);grid-row:1/3}.rcpt .upb .cap{grid-column:2/4;grid-row:2}
.rcpt .ub{height:calc(var(--u)*20);border-radius:calc(var(--u)*10);background:#dfe9c8;box-shadow:inset 0 calc(var(--u)*3) 0 rgba(31,79,74,.18);overflow:hidden}
.rcpt .ub b{display:block;height:100%;border-radius:inherit;background:var(--gold)}
.rcpt .un{display:flex;align-items:center;gap:calc(var(--u)*6);font-size:calc(var(--u)*30);line-height:1;flex:none}.rcpt .un svg{width:calc(var(--u)*36);height:calc(var(--u)*36)}
/* the daily gift card: a title, seven days in a row, today's gift and one button */
.rcpt.dg{grid-row:2/6;display:flex;flex-direction:column;justify-content:center;gap:calc(var(--u)*16);align-items:stretch}
.rcpt .dh{display:flex;align-items:center;gap:calc(var(--u)*12);font-size:calc(var(--u)*30);line-height:1.1;min-width:0}.rcpt .dh svg{width:calc(var(--u)*44);height:calc(var(--u)*44);flex:none;color:var(--coral)}.rcpt .dh b{flex:1;min-width:0}.rcpt .dh small{font-size:calc(var(--u)*24);opacity:.72;flex:none}
.rcpt .days{display:flex;gap:calc(var(--u)*8)}.rcpt .d7{text-align:center;margin-top:calc(var(--u)*-12)}
.rcpt .days i{flex:1 1 0;height:calc(var(--u)*60);border-radius:calc(var(--u)*16);background:#f3e7c8;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:calc(var(--u)*28);line-height:1;box-sizing:border-box;border:var(--bd) solid transparent}
.rcpt .days svg{width:calc(var(--u)*32);height:calc(var(--u)*32)}
.rcpt .days .got{background:#dff2c8;color:#3f8f3a}.rcpt .days .now{background:#fff1c4;border-color:var(--gold);animation:pulse 1.2s ease-in-out infinite}
.rcpt .rw{display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*10);font-size:calc(var(--u)*44);line-height:1;height:calc(var(--u)*56)}.rcpt .rw svg{width:calc(var(--u)*48);height:calc(var(--u)*48)}
.rcpt .rw .swp{width:calc(var(--u)*48);height:calc(var(--u)*48);border-radius:50%;border:var(--bd) solid var(--edge);box-sizing:border-box}
/* the little tasks under the goal line and the gift box in the button column */
.quest .task{flex:1 1 0;padding:0;padding-inline:calc(var(--u)*12) calc(var(--u)*20);transition:background .2s}
.task .num{font-size:calc(var(--u)*30)}.task .num.long{font-size:calc(var(--u)*26)}
.task .pay{flex:none;display:flex;align-items:center;gap:calc(var(--u)*2);font-size:calc(var(--u)*22);line-height:1}.task .pay svg{width:calc(var(--u)*28);height:calc(var(--u)*28)}
.task>svg{width:calc(var(--u)*44);height:calc(var(--u)*44)}.task.k-star>svg{fill:var(--gold);stroke:#b97f1c}
.task.done{background:#dff2c8;border-color:#9fcf7a;animation:bump .3s ease-out}
.hud .gift{background:linear-gradient(0deg,#ffe3a0 var(--gf,0%),#fffaf0 var(--gf,0%))}
.hud .gift.dot{background:linear-gradient(#fff1c4,#ffd978);border-color:#e3b24a;animation:bump .6s ease-out}
.rcpt button svg{width:calc(var(--u)*44);height:calc(var(--u)*44)}
.wipe{position:absolute;inset:0;background:radial-gradient(circle at 20% 30%,#8ccb62 0 12%,transparent 13%),radial-gradient(circle at 70% 60%,#74b84e 0 14%,transparent 15%),#7cc25a;transform:translateX(-105%);pointer-events:none}
.wipe.go{animation:wipe .9s ease-in-out}
[dir=rtl] .hint{transform:scaleX(-1)}

.sheet .body>*{animation:up .2s ease-out both}
@keyframes up{from{opacity:0;transform:translateY(calc(var(--u)*20))}}
@keyframes bump{40%{transform:scale(1.12)}}
@keyframes stamp{0%{transform:scale(2.2);opacity:0}55%{transform:scale(.86);opacity:1}100%{transform:scale(1)}}
@keyframes pulse{50%{transform:scale(1.18)}}
@keyframes drop{from{opacity:0}}
@keyframes lift{to{opacity:0}}
@keyframes rise{0%{opacity:0;margin-top:0}15%{opacity:1}100%{opacity:0;margin-top:calc(var(--u)*-120)}}
@keyframes drag{0%{transform:translateY(calc(var(--u)*70));opacity:0}18%{opacity:1}75%{transform:translateY(calc(var(--u)*-70));opacity:1}100%{transform:translateY(calc(var(--u)*-70));opacity:0}}
@keyframes ringp{0%{transform:scale(.55);opacity:.95}100%{transform:scale(1.25);opacity:0}}
@keyframes wipe{0%{transform:translateX(-105%)}40%,60%{transform:translateX(0)}100%{transform:translateX(105%)}}
@media (prefers-reduced-motion: reduce){.hint.thumb,.pulse.on,.btn.dot em{animation-duration:3s}.sheet .body>*{animation:none}}
`;

export const fmt = (n) => (n >= 1e6 ? Math.floor(n / 1e5) / 10 + 'M' : n >= 1e5 ? Math.floor(n / 1000) + 'K' : n >= 1e4 ? Math.floor(n / 100) / 10 + 'K' : String(Math.floor(n))); // 99929 reads 99.9K, so the pill never overflows
/** Maps coverage (0..1) to the bar: 0-90% fills the first half, 90-97% the next quarter, 97-100% the last quarter. */
export const barShare = (c, st) => (c < st[0] ? c / st[0] * 0.5 : c < st[1] ? 0.5 + (c - st[0]) / (st[1] - st[0]) * 0.25 : 0.75 + Math.min(1, (c - st[1]) / (st[2] - st[1])) * 0.25);

/**
 * Builds the HUD inside `root` (after the canvas). `on` holds the handlers: album(), shop(), mute(), skip().
 * Returns the controls used by the game; see each method.
 */
export function createUI(root, cfg, on) {
  const style = document.createElement('style'); style.textContent = CSS; root.appendChild(style);
  const hud = document.createElement('div'); hud.className = 'hud'; root.appendChild(hud);
  hud.innerHTML = `
  <div class="spot"></div><div class="vig"></div><div class="rv"><i class="ln"></i><b class="lb af"></b><b class="lb bf"></b></div>
  <div class="stick"><i></i></div><div class="pulse"></div><div class="arrow"><svg viewBox="0 0 64 64"><path d="M32 5l23 27H42v14a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8V32H9z" fill="#e9795b" stroke="#fff6e3" stroke-width="6" stroke-linejoin="round"/></svg></div><div class="hint">${I.hand}</div>
  <div class="frame"><div class="top">
    <div class="pill paper coins">${I.coin}<span class="stk"><span class="num">0</span><small class="cap" data-k="c_coins"></small></span></div>
    <div class="pill paper prog"><span class="stk"><span class="pr"><div class="bar"><b></b><i style="left:50%">${I.star}</i><i style="left:75%">${I.star}</i><i style="left:100%">${I.star}</i></div><span class="num pct">0%</span></span><small class="cap" data-k="c_mown"></small></span></div>
    <button class="btn paper mute" aria-label="Sound">${I.snd}<small class="cap" data-k="b_sound"></small></button>
    <button class="btn paper album" aria-label="Album" hidden>${I.book}<em></em><small class="cap" data-k="b_album"></small></button>
    <button class="btn paper shop" aria-label="Workshop" hidden>${I.tool}<em></em><small class="cap" data-k="b_shop"></small></button>
    <button class="btn paper gift" aria-label="Gift" hidden>${I.gift}<em></em><small class="cap" data-k="b_gift"></small></button>
    <button class="btn paper skip" aria-label="Skip" hidden>${I.x}<small class="cap" data-k="b_skip"></small></button>
    <div class="strip"><div class="goal paper"></div><div class="chips"></div></div>
    <div class="quest" hidden></div>
    <div class="rcpt paper"></div>
  </div></div>
  <div class="dimmer"></div>
  <div class="sheet paper"><div class="shead"><b class="ttl"><i></i><span></span></b><button class="btn paper close" aria-label="Close">${I.x}<small class="cap" data-k="b_close"></small></button></div><div class="head"><div class="tabs"></div></div><div class="body"></div></div>
  <div class="wipe"></div>`;
  const $ = (s) => hud.querySelector(s), E = { coins: $('.coins'), coinN: $('.coins .num'), prog: $('.prog'), fill: $('.bar b'), stars: [...hud.querySelectorAll('.bar i')], pct: $('.pct'), mute: $('.mute'), album: $('.album'), shop: $('.shop'), gift: $('.gift'), quest: $('.quest'), skip: $('.skip'), stick: $('.stick'), knob: $('.stick i'), spot: $('.spot'), hint: $('.hint'), pulse: $('.pulse'), arrow: $('.arrow'), vig: $('.vig'), row2: $('.strip'), goal: $('.goal'), chips: $('.chips'), rcpt: $('.rcpt'), dim: $('.dimmer'), sheet: $('.sheet'), tabs: $('.sheet .tabs'), body: $('.sheet .body'), wipe: $('.wipe'), rv: $('.rv') };
  const tap = (el, fn) => el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
  tap(E.mute, () => on.mute()); tap(E.album, () => on.album()); tap(E.shop, () => on.shop()); tap(E.gift, () => on.gift && on.gift()); tap(E.skip, () => on.skip()); tap($('.close'), () => api.closeSheet()); tap(E.dim, () => api.closeSheet());
  // flying coins: a small pool, animated with the Web Animations API (no per-frame DOM writes)
  const flies = []; for (let i = 0; i < 14; i++) { const f = document.createElement('div'); f.className = 'fly'; f.innerHTML = I.coin; hud.appendChild(f); flies.push({ el: f, busy: false }); }
  let stageOn = false, stageKey = '', u = 0.5, shown = { coins: -1, pct: -1, stars: -1, fill: -1 }, chipT = null, goalText = '', sheetName = null, rcptT = null, lastSpot = '', taskKey = '', giftKey = '';
  const bump = (el) => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
  /** Shrinks a caption that would be cut off (a long word in some languages) down to 70% of its size, so no label ever shows an ellipsis. */
  const fit = (root) => { for (const el of root.querySelectorAll('.cap')) { el.style.fontSize = ''; for (let k = 0.95; el.scrollWidth > el.clientWidth && k > 0.68; k -= 0.05) el.style.fontSize = `calc(var(--capf) * ${k.toFixed(2)})`; } };

  const api = {
    el: hud, E,
    /** Sets the design unit from the stage size: 720 units across a phone, capped so a tablet keeps phone sizes. */
    resize(w, h) { u = Math.max(0.42, Math.min(0.75, Math.min(w, h * 0.62) / 720)); root.style.setProperty('--u', u + 'px'); return u; },
    unit: () => u,
    /** Stage y (pixels) below which the world is clear of the top row and the goal strip: margin, row, gap, strip, gap. */
    clearTop: () => (32 + 80 + 16 + 80 + 16 + (E.quest.hidden ? 0 : 96)) * u,
    /** Stage y (pixels) of the open card's bottom edge (result card: 5 rows, daily card: 4), or 0 when no card is up. */
    cardBottom: () => (E.rcpt.classList.contains('on') ? (128 + (E.rcpt.classList.contains('dg') ? 368 : 464)) * u : 0),
    setCoins(n, doBump) { n = Math.floor(n); if (n === shown.coins) return; shown.coins = n; E.coinN.textContent = fmt(n); if (doBump) bump(E.coins); },
    /** Coverage 0..1 (the digits are the true rounded-down %) and stars 0..3. */
    setProgress(c, pct, stars) {
      if (stageOn) return; // the pill shows the restoration stage instead
      const f = Math.round(barShare(c, cfg.stars) * 1000); if (f !== shown.fill) { shown.fill = f; E.fill.style.width = f / 10 + '%'; }
      if (pct !== shown.pct) { shown.pct = pct; E.pct.textContent = pct + '%'; }
      if (stars !== shown.stars) { shown.stars = stars; E.stars.forEach((s, i) => s.classList.toggle('on', i < stars)); if (stars > 0) bump(E.prog); }
    },
    /**
     * The progress pill as a restoration stage: { frac (0..1), num ('3/8'), cap ('Rake 2/6') }, or null for the mown share.
     * It keeps the pill's place and size; the star marks hide.
     */
    stage(d) {
      const key = d ? `${Math.round(d.frac * 200)}|${d.num}|${d.cap}` : ''; if (key === stageKey) return; stageKey = key; stageOn = !!d; E.prog.classList.toggle('stg', !!d);
      const cap = E.prog.querySelector('.cap');
      if (!d) { shown.fill = shown.pct = shown.stars = -1; cap.textContent = cap.dataset.t || cap.textContent; fit(E.prog); return; }
      if (!cap.dataset.t) cap.dataset.t = cap.textContent; cap.textContent = d.cap; E.fill.style.width = Math.round(d.frac * 1000) / 10 + '%'; E.pct.textContent = d.num; fit(E.prog);
    },
    /** The before/after reveal: `pic` (a canvas of the garden as it was) covers the world; `revealK(k)` wipes it away from the start side. Null removes it. */
    reveal(pic, before, after) {
      for (const c of E.rv.querySelectorAll('canvas')) c.remove(); E.rv.classList.toggle('on', !!pic); if (!pic) return;
      E.rv.prepend(pic); E.rv.querySelector('.bf').textContent = before; E.rv.querySelector('.af').textContent = after; api.revealK(0);
    },
    /** Hides the goal line, its chips and the task row while a finish plays, so nothing in the HUD changes under it. */
    quiet(on) { hud.classList.toggle('qt', !!on); },
    revealK(k) { E.rv.style.setProperty('--k', k.toFixed(3)); E.rv.classList.toggle('mid', k > 0.02 && k < 0.98); },
    setMute(m) { E.mute.classList.toggle('off', !!m); },
    showButtons(album, shop) { E.album.hidden = !album; E.shop.hidden = !shop; },
    dot(which, v) { E[which].classList.toggle('dot', !!v); },
    showSkip(v) { E.skip.hidden = !v; },
    /** The stick: the ring at (x, y) in stage pixels where the thumb came down, the knob (kx, ky) design units from its centre, under the thumb. */
    stick(show, x, y, kx, ky) { E.stick.classList.toggle('on', !!show); if (show) { E.stick.style.transform = `translate(${x}px,${y}px)`; E.knob.style.transform = `translate(${kx * u}px,${ky * u}px)`; } },
    /** n coins fly from (x, y) to the coin pill; `each` runs as each one lands. */
    coinFly(x, y, n, each) {
      const r = E.coins.getBoundingClientRect(), rr = root.getBoundingClientRect(), tx = r.left - rr.left + 36 * u, ty = r.top - rr.top + r.height / 2; let k = 0;
      for (const f of flies) {
        if (k >= n) break; if (f.busy) continue; f.busy = true; const i = k++, sx = x + (Math.random() - 0.5) * 60 * u, sy = y + (Math.random() - 0.5) * 40 * u, mx = (sx + tx) / 2 + (Math.random() - 0.5) * 160 * u, my = Math.min(sy, ty) - 60 * u;
        f.el.style.display = 'block';
        const a = f.el.animate([{ transform: `translate(${sx}px,${sy}px) scale(.4)`, opacity: 0 }, { transform: `translate(${sx}px,${sy - 30 * u}px) scale(1.1)`, opacity: 1, offset: 0.18 }, { transform: `translate(${mx}px,${my}px) scale(1)`, offset: 0.6 }, { transform: `translate(${tx}px,${ty}px) scale(.7)`, opacity: 1 }], { duration: 520 + i * 55, easing: 'ease-in-out' });
        a.onfinish = a.oncancel = () => { f.busy = false; f.el.style.display = 'none'; each && each(i); };
      }
      for (; k < n; k++) each && each(k); // more coins than the pool: they count at once
    },
    /** A short "+N" in ink that rises from (x, y). */
    floatText(x, y, html) { const d = document.createElement('div'); d.className = 'ft'; d.innerHTML = html; d.style.left = x + 'px'; d.style.top = Math.max(y, api.clearTop() + 20 * u) + 'px'; hud.appendChild(d); setTimeout(() => d.remove(), 950); },
    /** A chip under the top row for `secs` seconds (a request, a find, a ribbon). */
    chip(html, secs = 2.4) { clearTimeout(chipT); E.chips.innerHTML = `<div class="chip paper">${html}</div>`; E.row2.classList.add('busy'); const c = E.chips.firstChild; chipT = setTimeout(() => { c.classList.add('out'); setTimeout(() => { if (E.chips.firstChild === c) { E.chips.innerHTML = ''; E.row2.classList.remove('busy'); } }, 170); }, secs * 1000); return c; },
    /** The goal line under the top row: one short sentence that says what to do now. An empty text hides it. */
    goal(text) { if (text === goalText) return; goalText = text; E.goal.textContent = text; if (text) bump(E.goal); },
    /** Fills every caption from the string table (`T` maps a key to the current language). */
    setText(T) { for (const n of hud.querySelectorAll('[data-k]')) { n.textContent = T(n.dataset.k); delete n.dataset.t; } stageKey = '#'; fit(hud); },
    /** The soft dark edge that frames a camera beat (0..1); it sits under the HUD, so every label stays readable. */
    bars(w) { const s = w.toFixed(2); if (E.vig.style.opacity !== s) E.vig.style.opacity = s; },
    /** The FTUE spotlight: a soft cutout at (x, y) radius r (stage pixels), with a hint: 'thumb', 'ring' or none. */
    spot(s) {
      if (!s) { if (lastSpot) { lastSpot = ''; E.spot.classList.remove('on'); E.hint.className = 'hint'; E.pulse.classList.remove('on'); } return; }
      const key = `${Math.round(s.x)},${Math.round(s.y)},${Math.round(s.r)},${s.hint},${s.dim}`; if (key === lastSpot) return; lastSpot = key;
      E.spot.classList.add('on'); E.spot.style.setProperty('--sx', s.x + 'px'); E.spot.style.setProperty('--sy', s.y + 'px'); E.spot.style.setProperty('--srr', s.r + 'px'); E.spot.style.setProperty('--dim', s.dim ?? cfg.ftue.dim);
      E.hint.className = 'hint' + (s.hint === 'thumb' ? ' thumb' : ''); if (s.hint === 'thumb') { E.hint.style.left = (s.hx ?? s.x) + 'px'; E.hint.style.top = (s.hy ?? s.y) + 'px'; }
      E.pulse.classList.toggle('on', s.hint === 'ring'); if (s.hint === 'ring') E.pulse.style.translate = `${s.x}px ${s.y}px`;
    },
    /** A small arrow at (x, y) turned to angle `a` (radians, 0 = up): it sits beside the hero and points at the goal. */
    arrow(show, x, y, a) { E.arrow.classList.toggle('on', !!show); if (show) E.arrow.style.transform = `translate(${x}px,${y}px) rotate(${a}rad)`; },
    /** The receipt slip: { face (canvas), name, pct, stars, ribbons: [..], tip, share: fn|null }. Folds away by itself. */
    receipt(d, secs = 3) {
      clearTimeout(rcptT); if (!d) { E.rcpt.classList.remove('on'); hud.classList.remove('rc'); return; }
      E.rcpt.classList.remove('dg'); E.rcpt.style.removeProperty('--cd');
      E.rcpt.innerHTML = `<div class="hd"><div class="nm"></div><div class="rb">${(d.ribbons || []).map(() => I.ribbon).join('')}</div></div><div class="big"><bdi dir="ltr">${d.pct}%</bdi></div><div class="stars">${[0, 1, 2].map(() => I.star).join('')}</div><div class="tip"><small class="tl"></small>${I.coin}<span dir="ltr">+${d.tip}</span></div>${d.share ? `<button class="sh" aria-label="Share">${I.share}<span class="sl"></span></button>` : ''}`
        + (d.up ? `<div class="upb">${I[d.up.kind]}<span class="ub"><b style="width:${Math.round(Math.min(1, d.up.have / d.up.price) * 100)}%"></b></span><span class="un">${I.coin}<span dir="ltr">${fmt(Math.min(d.up.have, d.up.price))}/${fmt(d.up.price)}</span></span><small class="cap"></small></div>` : '')
        + `<div class="acts">${d.shop ? `<button class="sb${d.shopDot ? ' dot' : ''}" aria-label="Shop">${I.tool}<span></span><em></em></button>` : ''}${d.next ? `<button class="nx" aria-label="Next">${'<span></span>'}${I.next}${d.auto ? '<i class="cd"><b></b></i>' : ''}</button>` : ''}</div>`;
      E.rcpt.querySelector('.tl').textContent = d.tipLabel || ''; if (d.share) E.rcpt.querySelector('.sl').textContent = d.shareLabel || ''; if ((d.ribbons || []).length && d.ribLabel) { const rl = document.createElement('small'); rl.textContent = d.ribLabel; E.rcpt.querySelector('.rb').prepend(rl); }
      E.rcpt.querySelector('.nm').textContent = d.name; if (d.face) E.rcpt.prepend(d.face);
      if (d.up) E.rcpt.querySelector('.upb .cap').textContent = d.up.label; if (d.shop) { E.rcpt.querySelector('.sb span').textContent = d.shopLabel || ''; tap(E.rcpt.querySelector('.sb'), d.shop); } if (d.next) { E.rcpt.querySelector('.nx span').textContent = d.nextLabel || ''; tap(E.rcpt.querySelector('.nx'), d.next); }
      if (d.share) tap(E.rcpt.querySelector('.sh'), d.share);
      E.rcpt.classList.add('on'); hud.classList.add('rc'); const st = [...E.rcpt.querySelectorAll('.stars svg')];
      for (let i = 0; i < d.stars; i++) setTimeout(() => { st[i].classList.add('on'); d.onStar && d.onStar(i); }, 260 + i * 330);
      if (secs > 0) rcptT = setTimeout(() => api.receipt(null), secs * 1000);
    },
    /** The countdown on the card's leading button: k from 1 (full) to 0. */
    cardBar(k) { const v = k.toFixed(2); if (E.rcpt.style.getPropertyValue('--cd') !== v) E.rcpt.style.setProperty('--cd', v); },
    /** The daily gift card: { title, dayLabel, lastLabel (what day 7 gives), day (1 to 7), coins, paint: [c0, c1]|null, paintLabel, openLabel, open: fn }. Folds away by itself. */
    daily(d, secs = 9) {
      clearTimeout(rcptT); E.rcpt.classList.add('dg');
      E.rcpt.innerHTML = `<div class="dh">${I.gift}<b></b><small></small></div><div class="days">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<i class="${n < d.day ? 'got' : n === d.day ? 'now' : ''}">${n < d.day ? I.check : n === 7 ? I.brush : n}</i>`).join('')}</div><small class="cap d7"></small><div class="rw">${d.paint ? `<span class="swp" style="background:linear-gradient(135deg,${d.paint[0]} 0 55%,${d.paint[1]} 55%)"></span><span></span>` : `${I.coin}<span dir="ltr">+${d.coins}</span>`}</div><div class="acts"><button class="nx" aria-label="Open">${I.gift}<span></span></button></div>`;
      E.rcpt.querySelector('.dh b').textContent = d.title; E.rcpt.querySelector('.dh small').textContent = d.dayLabel; E.rcpt.querySelector('.d7').textContent = d.lastLabel; if (d.paint) E.rcpt.querySelector('.rw span:last-child').textContent = d.paintLabel; E.rcpt.querySelector('.nx span').textContent = d.openLabel;
      tap(E.rcpt.querySelector('.nx'), () => { const b = E.rcpt.querySelector('.nx'); if (!b || b.disabled) return; b.disabled = true; b.style.visibility = 'hidden'; const c = E.rcpt.querySelector('.days .now'); if (c) { c.className = 'got'; c.innerHTML = I.check; } clearTimeout(rcptT); rcptT = setTimeout(() => api.receipt(null), 1500); d.open(); });
      E.rcpt.classList.add('on'); hud.classList.add('rc'); if (secs > 0) rcptT = setTimeout(() => api.receipt(null), secs * 1000);
    },
    dailyOpen: () => E.rcpt.classList.contains('on') && E.rcpt.classList.contains('dg'),
    /** The gift box button: shown or not, how full (0 to 1), ready to open, and its caption. */
    gift(show, k, ready, label) { const key = `${show}|${Math.round(k * 20)}|${ready}|${label}`; if (key === giftKey) return; giftKey = key; E.gift.hidden = !show; E.gift.style.setProperty('--gf', Math.round(k * 20) * 5 + '%'); E.gift.classList.toggle('dot', !!ready); const c = E.gift.querySelector('.cap'); c.dataset.k = ready ? 'open' : 'b_gift'; c.textContent = label; },
    /** The little tasks under the goal line: [{ k, icon, text, label, done }], or null to hide the row. */
    tasks(list) {
      const key = list ? list.map((t) => `${t.k}${t.text}${t.label}${t.pay}${t.done ? 1 : 0}`).join('|') : ''; if (key === taskKey) return; taskKey = key; E.quest.hidden = !list; if (!list) return;
      E.quest.innerHTML = list.map((t) => `<div class="pill paper task k-${t.k}${t.done ? ' done' : ''}">${t.done ? I.check : I[t.icon]}<span class="stk"><span class="num${String(t.text).length > 4 ? ' long' : ''}">${t.text}</span><small class="cap"></small></span><span class="pay">${I.coin}<span dir="ltr">+${t.pay}</span></span></div>`).join(''); [...E.quest.children].forEach((n, i) => { n.querySelector('.cap').textContent = list[i].label; }); fit(E.quest);
    },
    /** Stage point (pixels) at the middle of task `i`, or of the gift button with 'gift'. */
    spotOf(i) { const n = i === 'gift' ? E.gift : i === 'card' ? E.rcpt : E.quest.children[i], rr = root.getBoundingClientRect(); if (!n) return { x: 0, y: 0 }; const r = n.getBoundingClientRect(); return { x: r.left - rr.left + r.width / 2, y: r.top - rr.top + r.height / 2 }; },
    receiptOpen: () => E.rcpt.classList.contains('on'),
    /** Opens a bottom sheet: tabs = [{ icon, id, label }], `fill(body, tabId)` draws a tab's content. */
    sheet(name, tabs, fill, first) {
      sheetName = name; E.sheet.classList.toggle('low', name === 'shop'); { const from = E[name], ttl = E.sheet.querySelector('.ttl'); if (from) { ttl.firstChild.innerHTML = from.querySelector('svg').outerHTML; ttl.lastChild.textContent = from.querySelector('.cap').textContent; } } E.tabs.innerHTML = tabs.map((t) => `<button class="tab" data-t="${t.id}" aria-label="${t.id}">${I[t.icon]}<small></small></button>`).join(''); [...E.tabs.children].forEach((b, i) => { b.lastChild.textContent = tabs[i].label || ''; });
      const pick = (id) => { [...E.tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.t === id)); E.body.innerHTML = ''; E.body.scrollTop = 0; fill(E.body, id, () => pick(id)); };
      [...E.tabs.children].forEach((b) => tap(b, () => { on.click && on.click(); pick(b.dataset.t); }));
      pick(first || tabs[0].id); E.sheet.classList.add('on'); E.dim.classList.add('on'); on.sheet && on.sheet(name, true);
    },
    closeSheet() { if (!sheetName) return; const n = sheetName; sheetName = null; E.sheet.classList.remove('on'); E.dim.classList.remove('on'); on.sheet && on.sheet(n, false); },
    sheetOpen: () => sheetName,
    wipe(mid) { E.wipe.classList.remove('go'); void E.wipe.offsetWidth; E.wipe.classList.add('go'); setTimeout(mid, 400); },
    setLefty(v) { hud.classList.toggle('lefty', !!v); },
    setDir(rtl) { hud.dir = rtl ? 'rtl' : 'ltr'; },
    /** Rectangles of the HUD items in stage pixels, and the spec in pixels, for the layout test and the grid overlay. */
    layout() {
      const rr = root.getBoundingClientRect(), R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return el.hidden || !r.width ? null : { x: r.left - rr.left, y: r.top - rr.top, w: r.width, h: r.height }; }, all = (q) => [...hud.querySelectorAll(q)].map(R).filter(Boolean);
      return { u, stage: { w: rr.width, h: rr.height }, spec: { m: 32 * u, g: 16 * u, h: 80 * u, bw: 112 * u, hs: 56 * u }, frame: R($('.frame')), rtl: hud.dir === 'rtl', lefty: hud.classList.contains('lefty'),
        coins: R(E.coins), prog: R(E.prog), mute: R(E.mute), album: R(E.album), shop: R(E.shop), skip: R(E.skip), gift: R(E.gift), quest: R(E.quest), tasks: all('.task'), dg: E.rcpt.classList.contains('dg'), strip: R(E.row2), goal: R(E.goal), chip: R(E.chips.firstChild), rcpt: E.rcpt.classList.contains('on') ? R(E.rcpt) : null, caps: all('.top .cap'), pads: all('.padl'),
        sheet: sheetName ? { box: R(E.sheet), head: R($('.sheet .head')), tabs: all('.tab'), close: R($('.close')), body: R(E.body), titles: all('.body h3'), notes: all('.body .note'), cells: all('.grid .cell'), cards: all('.card'), buys: all('.buy'), sw: all('.sw button'), set: all('.set button'), langs: all('.langs button'), badges: all('.badge') } : null };
    },
    destroy() { clearTimeout(chipT); clearTimeout(rcptT); hud.remove(); style.remove(); },
  };
  return api;
}
