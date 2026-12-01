/** Pure coordinate helpers for the creator HUD editor. */
export const STAGE_WIDTH = 405;
export const STAGE_HEIGHT = 720;

export function clamp(value, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : 0;
}

/** Normalize untrusted serialized layout data into bounded finite offsets. */
export function readOffset(value) {
  if (!value || typeof value !== 'object') return { x: 0, y: 0 };
  return {
    x: clamp(value.x, -STAGE_WIDTH, STAGE_WIDTH),
    y: clamp(value.y, -STAGE_HEIGHT, STAGE_HEIGHT),
  };
}

/** Clamp a proposed offset to bounds computed in stage-local coordinates. */
export function clampOffset(x, y, limits) {
  return {
    x: clamp(x, limits.minX, limits.maxX),
    y: clamp(y, limits.minY, limits.maxY),
  };
}

export function roundOffset(value, precision = 2) {
  const scale = 10 ** precision;
  return Math.round(value * scale) / scale;
}

/** Pure config round-trip helper used only by Edit mode. */
export function writeLayoutOffset(config, key, offset) {
  const root = config && typeof config === 'object' ? config : {};
  if (!root.editor || typeof root.editor !== 'object') root.editor = {};
  if (!root.editor.layout || typeof root.editor.layout !== 'object') root.editor.layout = {};
  const safe = readOffset(offset);
  root.editor.layout[key] = { x: roundOffset(safe.x), y: roundOffset(safe.y) };
  return root;
}
