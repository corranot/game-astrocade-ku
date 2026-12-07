// HoloPop Card Shop: loads platform assets through lib.getAsset and caches three.js textures and <img> urls.
// Card art loads on demand (only the first series before the first frame), so the first picture comes fast.
// THREE is the global the page's library script sets (window.THREE), read only at call time.

const cache = new Map();

export function assetUrl(id) {
  try {
    const a = window.lib && window.lib.getAsset && window.lib.getAsset(id);
    return a && a.url ? a.url : '';
  } catch (e) {
    return '';
  }
}

/**
 * A cached texture (sRGB, mipmapped). Big images are drawn down to `max` px on their long side first, so 30 card
 * characters stay small in GPU memory on phones. onLoad fires once the image is in (null on failure).
 */
export function texture(id, onLoad, max = 512, high = false) {
  let e = cache.get(id);
  if (!e) {
    const url = assetUrl(id);
    e = { tex: null, ready: false, waiters: [] };
    cache.set(id, e);
    const done = (t) => {
      e.tex = t;
      e.ready = true;
      e.waiters.splice(0).forEach((f) => f(t));
    };
    if (url) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      if (high && 'fetchPriority' in img) img.fetchPriority = 'high';
      img.onload = () => {
        let src = img;
        const k = Math.min(1, max / Math.max(img.width, img.height));
        if (k < 1) {
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k);
          c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          src = c;
        }
        const t = new THREE.Texture(src);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        t.needsUpdate = true;
        done(t);
      };
      img.onerror = () => done(null);
      img.src = url;
    } else {
      e.ready = true;
    }
  }
  if (onLoad) {
    if (e.ready) onLoad(e.tex);
    else e.waiters.push(onLoad);
  }
  return e.tex;
}

/** Resolves once every listed texture is loaded (or failed). */
export function preload(ids) {
  return Promise.all(ids.map((id) => new Promise((r) => texture(id, r))));
}

/** Disposes and clears cached GPU textures on destroy() so a subsequent run() binds cleanly to the new WebGL context. */
export function clearTextureCache() {
  for (const e of cache.values()) {
    if (e.tex && e.tex.dispose) e.tex.dispose();
  }
  cache.clear();
}
