// In-page DOM helpers shared by the panel and FTUE gates (passed to page.evaluate as strings).
module.exports.VIS = `(e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
  for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05 || n.hidden) return false; } return true; }`;
