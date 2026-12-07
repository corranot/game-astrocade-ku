// Adaptive quality: when the average frame is slower than about 45 fps, draw the fluid with one pass.
let avg = 16.7;
export function frameTime(ms, read) { if (!read) avg += (Math.min(ms, 100) - avg) * 0.05; return avg; }
export function lowQuality() { return avg > 22; }
