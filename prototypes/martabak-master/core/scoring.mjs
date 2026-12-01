// Pure scoring rules. These functions deliberately know nothing about canvases, game state or the host API.
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function scoreTier(total) {
  const score = Number(total);
  if (score >= 92) return 1;
  if (score >= 80) return 2;
  if (score >= 65) return 3;
  return 4;
}

export function gradeAxes(values, minimumTotal = 50) {
  const axes = (Array.isArray(values) ? values : []).map((value) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(clamp(n, 0, 25)) : 0;
  });
  const sum = axes.reduce((total, value) => total + value, 0);
  const floor = Number.isFinite(Number(minimumTotal)) ? Math.max(0, Number(minimumTotal)) : 50;
  const total = Math.max(floor, sum);
  return { axes, total, tier: scoreTier(total) };
}

export function sugarTimingScore(progress, zone) {
  const p = Number(progress);
  const a = Number(zone && zone[0]);
  const b = Number(zone && zone[1]);
  if (!Number.isFinite(p) || !Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b < a)
    return 0.3;
  if (p < a) return 0.35 + 0.65 * Math.pow(p / a, 2);
  if (p <= b) return 1;
  return Math.max(0.3, 1 - ((p - b) / 0.45) * 0.7);
}

export function cutPrecisionScore(cuts, pieces, radius) {
  const n = Math.floor(Number(pieces));
  const r = Number(radius);
  const needed = n - 1;
  if (!Array.isArray(cuts) || n < 2 || !Number.isFinite(r) || r <= 0 || cuts.length < needed)
    return 0;
  const sorted = cuts.slice(0, needed).map(Number).sort((a, b) => a - b);
  if (sorted.some((x) => !Number.isFinite(x))) return 0;
  let error = 0;
  for (let j = 0; j < needed; j++) {
    const ideal = -r + ((j + 1) * 2 * r) / n;
    error += Math.abs(sorted[j] - ideal);
  }
  error = error / needed / ((2 * r) / n);
  return 25 * clamp(1 - error * 1.4, 0.35, 1);
}
