/* Reel & Hatch entry: boot the loader, shared holders and language pack before opening the game modules. */
import "../boot/loadstr.js";import "../boot/loader.js";import "../boot/stage.js";import "../boot/icons.js";import*as holder from"../js/holder.js";import{loadLangPack}from"../js/strings.js";
const langSource=window.__GAME_LANG__;
const langP=loadLangPack(Array.isArray(langSource)?langSource:[langSource||navigator.language||"en"]);
const THREE_URL="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.161.0/three.module.min.js";
/* three.js comes from the URL the page already preloads, so the module is fetched once */
const THREE_SRC=(document.querySelector('link[rel="modulepreload"][href*="three.module"]')||{}).href||THREE_URL;
window.__THREE_URL=THREE_SRC;
const threeP=window.__THREE__?Promise.resolve(window.__THREE__):import(THREE_SRC).then(m=>m.default||m);
let bootRun=null;window.__runQ=[];
async function run(mode){if(bootRun)return bootRun(mode);return new Promise(resolve=>window.__runQ.push([mode,resolve]))}
window.run=run;
const ready=(async()=>{holder.set(await threeP);await import("../js/addons.js");await langP;await import("../js/90_boot.js");bootRun=window.run;})();
ready.catch(e=>{console.error(e);if(window.lib?.log)window.lib.log("error",String(e));});
