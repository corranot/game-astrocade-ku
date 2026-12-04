// Paws & Chaos wall framing (3 Dec 2026): the kitten is placed with its back to each wall (camera on the wall side)
// and left idle; the camera must swing round to a low look of at least 5 m instead of a steep close shot down the
// wall. Corners with a potted plant may stay top-down (reported, not failed).
//   MODE=plain VH=780 node tools/touch-audit/audit.js <wrapped dir> tools/touch-audit/paws-and-chaos-walls.js <outdir>
module.exports = async (A) => {
  const G = (f, a) => A.probe(f, a);
  await A.until(() => window.__game && window.__game.state.loaded && document.querySelector('canvas'), null, 30000); await A.wait(1200);
  await A.tapEl('#playBtn'); await A.wait(1200); await A.tapEl('#ftueSkip'); await A.wait(4000);
  await A.until(() => document.getElementById('daily').hidden, null, 9000).catch(() => {});
  const spots = [[-2.8, -11.3, Math.PI], [3, -11.3, Math.PI], [11.3, 0, Math.PI / 2], [-11.3, 3, -Math.PI / 2], [0, 11.3, 0], [5, 11.3, 0], [-11, -11, -2.4], [11, 11, 0.8]];
  {
    let i = 0;
    for (const [x, z, y] of spots) {
      const r = await G(async ([x, z, y]) => { const g = window.__game; const c = g.cat; c.x = x; c.z = z; c.y = 0; c.vx = c.vz = 0; c.yaw = y + Math.PI; g.rig.yaw = y; g.rig.dragT = 9;
        await new Promise((r) => setTimeout(r, 3500)); const p = g.cam; return [+Math.hypot(p.x - c.x, p.y - c.y - 1, p.z - c.z).toFixed(2), +(Math.atan2(p.y - c.y - 1, Math.hypot(p.x - c.x, p.z - c.z)) * 57.3).toFixed(0), +c.x.toFixed(1), +c.z.toFixed(1)]; }, [x, z, y]);
      const corner = Math.abs(x) > 10.5 && Math.abs(z) > 10.5;
      if (corner) console.log(`  corner ${x},${z}: ${r[0]} m at ${r[1]} deg`); else A.check(r[0] >= 5 && r[1] < 45, `wall ${x},${z}: low look ${r[0]} m at ${r[1]} deg`);
      await A.shot(`wall-${i++}`);
    }
  }
};
