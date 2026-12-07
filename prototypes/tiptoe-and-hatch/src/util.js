// Tiny math + number-format helpers.
// Pure module (no window/document/lib access) - imported by src/main.js and unit-tested in tests/.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)),
  rand = (a, b) => a + Math.random() * (b - a),
  angW = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function fmt(n) {
  n = Math.floor(n);
  if (n < 1000) return String(n);
  const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let i = -1;
  while (n >= 1000 && i < u.length - 1) {
    n /= 1000;
    i++;
  }
  return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n)) + u[i];
}
export { clamp, lerp, damp, rand, angW };
