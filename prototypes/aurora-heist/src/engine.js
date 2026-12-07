// Renderer, camera and screen-projection shared by play & edit modes.
import { pickQuality, QUALITY, stepRenderScale } from './logic/quality.js';
import { setMaterialQuality } from './models.js';

function detectQuality() {
  const nav = window.navigator || {};
  const mm = (q) => { try { return window.matchMedia?.(q).matches; } catch (e) { return false; } };
  return pickQuality({
    coarsePointer: mm('(pointer: coarse)'),
    touchPoints: nav.maxTouchPoints || 0,
    mobileUA: /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent || ''),
    cores: nav.hardwareConcurrency || 8,
    memory: nav.deviceMemory || 8,
  });
}

export function createEngine(THREE, root) {
  const level = detectQuality();
  const q = QUALITY[level];
  setMaterialQuality(q.physical);
  const renderer = new THREE.WebGLRenderer({ antialias: q.antialias, powerPreference: 'high-performance' });
  const baseDpr = Math.min(window.devicePixelRatio || 1, q.maxDpr);
  let renderScale = 1;
  renderer.setPixelRatio(baseDpr);
  renderer.setSize(720, 1280, false);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = q.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  root.appendChild(renderer.domElement);
  const camera = new THREE.PerspectiveCamera(50, 720 / 1280, 0.5, 400);
  const v = new THREE.Vector3();
  const project = (p) => {
    v.copy(p).project(camera);
    return { x: (v.x + 1) * 360, y: (1 - v.y) * 640, behind: v.z > 1 };
  };
  function fit() {
    const w = window.innerWidth, h = window.innerHeight;
    const s = Math.min(w / 720, h / 1280);
    root.style.transform = `translate(${(w - 720 * s) / 2}px, ${(h - 1280 * s) / 2}px) scale(${s})`;
  }
  fit();
  window.addEventListener('resize', fit);

  // Adaptive resolution: smoothed frame time, re-evaluated every ~1.5 s.
  let avgMs = 16, evalT = 0, warm = 0;
  function adapt(dtSec) {
    const ms = dtSec * 1000;
    if (ms <= 0 || ms > 250) return; // skip tab switches / stalls
    warm += dtSec; if (warm < 2) return; // ignore shader-compile frames at start
    avgMs += (ms - avgMs) * 0.08;
    evalT += dtSec; if (evalT < 1.5) return; evalT = 0;
    const next = stepRenderScale(renderScale, avgMs, q.minScale);
    if (next !== renderScale) { renderScale = next; renderer.setPixelRatio(baseDpr * renderScale); renderer.setSize(720, 1280, false); }
  }

  return {
    renderer, camera, project, quality: q, qualityLevel: level, adapt,
    get renderScale() { return renderScale; },
    destroy() {
      window.removeEventListener('resize', fit);
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer.domElement.remove();
    },
  };
}
