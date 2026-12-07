// Touch floating joystick + keyboard input.
export function createInput(root) {
  const state = { x: 0, z: 0, dash: false, throw: false, active: false };
  const keys = new Set();
  const joy = document.createElement('div');
  joy.className = 'ah-joy';
  joy.innerHTML = '<div class="ah-knob"></div>';
  root.appendChild(joy);
  const knob = joy.firstChild;
  let pid = null, ox = 0, oy = 0;
  const R = 70;
  const scale = () => { const r = root.getBoundingClientRect(); return r.width / 720 || 1; };

  function down(e) {
    if (e.target.closest('.ah-btn, .ah-ui')) return;
    // a new finger takes over the stick, so a lost lift can never leave it dead
    pid = e.pointerId; const s = scale(); const r = root.getBoundingClientRect();
    ox = (e.clientX - r.left) / s; oy = (e.clientY - r.top) / s;
    joy.style.transform = `translate(${ox - 80}px, ${oy - 80}px)`; joy.style.opacity = '1';
    knob.style.transform = 'translate(0px,0px)';
    state.active = true;
  }
  function move(e) {
    if (e.pointerId !== pid) return;
    const s = scale(); const r = root.getBoundingClientRect();
    let dx = (e.clientX - r.left) / s - ox, dy = (e.clientY - r.top) / s - oy;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const m = Math.min(1, d / R);
    const dz = d > 8 ? m : 0;
    state.x = d > 0 ? (dx / Math.max(d, 1e-6)) * dz : 0; state.z = d > 0 ? (dy / Math.max(d, 1e-6)) * dz : 0;
  }
  function up(e) {
    if (e.pointerId !== pid) return;
    pid = null; state.x = 0; state.z = 0; state.active = false; joy.style.opacity = '0';
  }
  root.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  const blur = () => up({ pointerId: pid });
  window.addEventListener('blur', blur);
  const kd = (e) => {
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'ShiftLeft') state.dash = true;
    if (e.code === 'KeyF' || e.code === 'KeyJ' || e.code === 'Enter') state.throw = true;
  };
  const ku = (e) => keys.delete(e.code);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);

  state.read = () => {
    let kx = 0, kz = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) kz -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) kz += 1;
    if (kx || kz) { const d = Math.hypot(kx, kz); return { x: kx / d, z: kz / d }; }
    return { x: state.x, z: state.z };
  };
  state.destroy = () => {
    root.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('blur', blur);
    window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
  };
  return state;
}
