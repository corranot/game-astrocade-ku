// Asset loading (images + audio) through window.lib. Shell module.
import { CARDS, DECOR } from '../cards/catalog.js';

export const CUSTOMER_KEYS = ['milo', 'rexy', 'bubu', 'volt', 'luma', 'kiki', 'astral_king'];
export const CUSTOMER_NAMES = ['Milo', 'Rexy', 'Bubu', 'Volt', 'Luma', 'Kiki', 'Astral King'];

const images = {};
let audioCtx = null;
const buffers = {};
let music = null; // HTMLAudio fallback
const musicBufs = {};
let musicGain = null;
let musicSrc = null;
let musicWant = 'music_shop';
let musicNow = null;
let rubSource = null;
let volumes = { music: 0.5, sfx: 0.8 };

function getLib() {
  return window.lib;
}

function loadImage(id) {
  const a = getLib()?.getAsset?.(id);
  if (!a || !a.url) return Promise.resolve(null);
  return new Promise((res) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = a.url;
  });
}

export function img(id) {
  return images[id] || null;
}
export function cardImg(cardId) {
  return images['card_' + CARDS[cardId].key] || null;
}
export function customerImg(who) {
  return images['customer_' + CUSTOMER_KEYS[who]] || null;
}

export async function loadImages(onProgress) {
  const ids = ['shop_background', 'foil_pack', 'title_logo', 'icon_coin', 'icon_starflake', 'prism_box'];
  CUSTOMER_KEYS.forEach((k) => ids.push('customer_' + k));
  CARDS.forEach((c) => ids.push('card_' + c.key));
  DECOR.forEach((d) => ids.push('decor_' + d.id));
  let done = 0;
  await Promise.all(
    ids.map(async (id) => {
      images[id] = await loadImage(id);
      done++;
      onProgress && onProgress(done / ids.length);
    })
  );
}

const SFX = ['sfx_rip', 'sfx_sparkle', 'sfx_coins', 'sfx_bell', 'sfx_flip', 'sfx_levelup', 'sfx_rub', 'sfx_tap', 'sfx_camera'];

export function setVolumes(v) {
  volumes = { ...volumes, ...v };
  if (music) music.volume = Math.max(0, Math.min(1, volumes.music));
  try {
    if (musicGain) musicGain.gain.value = Math.max(0, Math.min(1, volumes.music));
  } catch (e) { /* ignore */ }
}

/** Must be called from a user gesture. Safe to call repeatedly. */
export function unlockAudio() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      SFX.forEach(async (id) => {
        try {
          const a = getLib()?.getAsset?.(id);
          if (!a) return;
          const r = await fetch(a.opus_url || a.url);
          const ab = await r.arrayBuffer();
          buffers[id] = await audioCtx.decodeAudioData(ab);
        } catch (e) {
          try {
            const a = getLib()?.getAsset?.(id);
            const r = await fetch(a.url);
            buffers[id] = await audioCtx.decodeAudioData(await r.arrayBuffer());
          } catch (e2) { /* audio is optional */ }
        }
      });
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (!musicGain) {
      musicGain = audioCtx.createGain();
      musicGain.gain.value = volumes.music;
      musicGain.connect(audioCtx.destination);
      ['music_shop', 'music_clash'].forEach(async (id) => {
        try {
          const a = getLib()?.getAsset?.(id);
          if (!a) return;
          let buf = null;
          try {
            buf = await audioCtx.decodeAudioData(await (await fetch(a.opus_url || a.url)).arrayBuffer());
          } catch (e) {
            buf = await audioCtx.decodeAudioData(await (await fetch(a.url)).arrayBuffer());
          }
          musicBufs[id] = buf;
          if (id === musicWant) startMusic(id);
        } catch (e) {
          if (id === 'music_shop') fallbackMusic();
        }
      });
    } else if (musicWant && musicNow !== musicWant) startMusic(musicWant);
  } catch (e) { /* ignore */ }
}

function fallbackMusic() {
  // Web Audio decode failed: plain looping <audio> (volume may be fixed on iOS)
  try {
    if (!music) {
      const a = getLib()?.getAsset?.('music_shop');
      if (!a) return;
      music = new Audio(a.url);
      music.loop = true;
      music.volume = volumes.music;
    }
    if (music.paused) music.play().catch(() => {});
  } catch (e) { /* ignore */ }
}

function startMusic(id) {
  try {
    if (!audioCtx || !musicBufs[id]) return;
    if (musicSrc) {
      const old = musicSrc;
      try { old.stop(audioCtx.currentTime + 0.05); } catch (e) { /* ignore */ }
    }
    const src = audioCtx.createBufferSource();
    src.buffer = musicBufs[id];
    src.loop = true;
    src.connect(musicGain);
    src.start();
    musicSrc = src;
    musicNow = id;
  } catch (e) { /* ignore */ }
}

/** Switch background track: 'music_shop' | 'music_clash'. */
export function setMusic(id) {
  musicWant = id;
  if (musicNow !== id) startMusic(id);
}

export function play(id, vol = 1, rate = 1) {
  try {
    if (!audioCtx || !buffers[id]) return;
    const src = audioCtx.createBufferSource();
    src.buffer = buffers[id];
    src.playbackRate.value = rate;
    const g = audioCtx.createGain();
    g.gain.value = vol * volumes.sfx;
    src.connect(g).connect(audioCtx.destination);
    src.start();
  } catch (e) { /* ignore */ }
}

export function rubStart() {
  try {
    if (rubSource || !audioCtx || !buffers.sfx_rub) return;
    const src = audioCtx.createBufferSource();
    src.buffer = buffers.sfx_rub;
    src.loop = true;
    const g = audioCtx.createGain();
    g.gain.value = 0.5 * volumes.sfx;
    src.connect(g).connect(audioCtx.destination);
    src.start();
    rubSource = src;
  } catch (e) { /* ignore */ }
}
export function rubStop() {
  try {
    if (rubSource) rubSource.stop();
  } catch (e) { /* ignore */ }
  rubSource = null;
}

export function stopAllAudio() {
  rubStop();
  try {
    if (music) music.pause();
    if (musicSrc) musicSrc.stop();
  } catch (e) { /* ignore */ }
  musicSrc = null;
  musicNow = null;
}

export function haptic(effect) {
  try {
    getLib()?.haptics?.play?.(effect);
  } catch (e) { /* ignore */ }
}
export function hapticStart(level) {
  try {
    getLib()?.haptics?.start?.(level);
  } catch (e) { /* ignore */ }
}
export function hapticStop() {
  try {
    getLib()?.haptics?.stop?.();
  } catch (e) { /* ignore */ }
}

export function suspendAudio(hidden) {
  try {
    if (!audioCtx) return;
    if (hidden) audioCtx.suspend();
    else audioCtx.resume();
  } catch (e) { /* ignore */ }
}
