// Creator Studio: the edit-mode overlay on the title screen. Gameplay never starts in edit mode; the creator previews
// each temple, edits the logo text and tests the danger effect. Every change is written back to window.gameConfig.
import { readTexts, TEXT_SPEC } from './tuning.js';

const CSS = `
#stage.edit #playBtn,#stage.edit #tLangs{display:none}
#studio{position:absolute;left:12px;right:12px;bottom:12px;z-index:40;background:rgba(43,29,14,.86);border:3px solid #ffd23f;
border-radius:18px;padding:10px 10px 12px;color:#fff;display:flex;flex-direction:column;gap:8px;pointer-events:auto}
#studio h3{margin:0;font-size:17px;font-weight:800;letter-spacing:.5px;color:#ffd23f;text-align:center}
#studio .lbl{font-size:12px;font-weight:700;opacity:.85;margin-bottom:-4px}
#studio .chips{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#studio button{min-height:54px;border-radius:12px;border:2px solid #fff;background:#5a4630;color:#fff;font-size:14px;font-weight:800;padding:0 4px}
#studio button.on{background:linear-gradient(#ffd23f,#f0a020);color:#3a2208}
#studio button.danger{background:linear-gradient(#ff6a4a,#d8301a)}
#studio input{height:54px;border-radius:12px;border:2px solid #ffd23f;background:#fff8e6;color:#3a2208;font-size:18px;font-weight:800;
padding:0 12px;width:100%;box-sizing:border-box;text-align:center}
#studio .row{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#studio .note{font-size:11px;opacity:.75;text-align:center}
`;

function setPath(obj, path, v) {
  const ks = path.split('.');
  let o = obj;
  for (let i = 0; i < ks.length - 1; i++) {
    if (!o[ks[i]] || typeof o[ks[i]] !== 'object') o[ks[i]] = {};
    o = o[ks[i]];
  }
  o[ks[ks.length - 1]] = v;
}

// font size that keeps a line inside the 405 px stage (Baloo glyphs ~0.62 em wide)
export const fitFont = (len, max, width = 370) => Math.floor(Math.min(max, width / (Math.max(1, len) * 0.62)));

let lastKey = '';
/** applies gameConfig.texts to the title logo (both modes); no DOM work when unchanged */
export function applyTexts() {
  const tx = readTexts(window.gameConfig);
  const key = tx.title + '\n' + tx.subtitle;
  if (key === lastKey) return;
  lastKey = key;
  const a = document.querySelector('#logo .a'),
    b = document.querySelector('#logo .b');
  if (a) {
    a.textContent = tx.title;
    a.style.fontSize = fitFont(tx.title.length, 92) + 'px';
  }
  if (b) {
    b.textContent = tx.subtitle;
    b.style.fontSize = fitFont(tx.subtitle.length, 30) + 'px';
  }
}

/** builds the studio once the core is ready; returns true when built */
export function buildStudio(onDangerTest) {
  const stage = document.getElementById('stage');
  const core = window.__CORE;
  if (!stage || !core || document.getElementById('studio')) return !!document.getElementById('studio');
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);
  stage.classList.add('edit');
  if (!window.gameConfig) window.gameConfig = {};
  const el = document.createElement('div');
  el.id = 'studio';
  el.innerHTML =
    '<h3>STUDIO KREATOR</h3><div class="lbl">Pratinjau kuil</div><div class="chips"></div>' +
    '<div class="lbl">Teks judul</div><div class="row"><input id="stTitle" /><input id="stSub" /></div>' +
    '<button class="danger" id="stDanger">Tes efek bahaya</button>' +
    '<div class="note">Kecepatan Golem, pencuri &amp; koin: panel Pengaturan Game. Tekan "Game" untuk main.</div>';
  stage.appendChild(el);
  // keep editor taps from reaching the 3D camera drag underneath
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) el.addEventListener(ev, (e) => e.stopPropagation());

  const chips = el.querySelector('.chips');
  const btns = [];
  for (let i = 0; i < core.biomes(); i++) {
    const b = document.createElement('button');
    b.textContent = core.biomeName(i);
    b.onclick = () => {
      core.setBiome(i);
      btns.forEach((x, k) => x.classList.toggle('on', k === i));
    };
    btns.push(b);
    chips.appendChild(b);
  }
  if (btns[0]) btns[0].classList.add('on');

  const tx = readTexts(window.gameConfig);
  const bind = (id, key) => {
    const inp = el.querySelector('#' + id);
    inp.maxLength = TEXT_SPEC[key].max;
    inp.value = tx[key];
    inp.placeholder = TEXT_SPEC[key].def;
    inp.addEventListener('input', () => {
      setPath(window.gameConfig, 'texts.' + key, inp.value);
      applyTexts();
    });
  };
  bind('stTitle', 'title');
  bind('stSub', 'subtitle');
  el.querySelector('#stDanger').onclick = onDangerTest;
  return true;
}
