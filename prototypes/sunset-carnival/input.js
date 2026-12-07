// Dual-zone touch input (left half: floating walk stick, right half: look drag, action button: press/hold) plus
// keyboard and mouse. Lost-lift safe: a pointerdown whose id is still tracked first releases that pointer (Android
// reuses ids after a lost lift), a new press of the same role replaces an older pointer of that role (a finger the
// browser still holds never keeps the stick or the action on), and blur / hidden tab clear everything.
// Nothing here reads isPrimary.

export class Input {
  /**
   * @param {HTMLElement} root element receiving pointer events (the game root)
   * @param {{actionBtn:HTMLElement, stickBase:HTMLElement, stickKnob:HTMLElement}} els
   */
  constructor(root, els) {
    this.root = root; this.actionBtn = els.actionBtn; this.stickBase = els.stickBase; this.stickKnob = els.stickKnob;
    this.pointers = new Map(); this.keys = new Set(); this.stickRight = false;
    this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.presses = 0; this.gestures = 0;
    this.actionKey = false; this.actionMouse = false; this.actionTouch = false; this.actionDragLook = true; this.enabled = true; this.lookOnly = false;
    this.stickR = 44; this.moved = 0; this.looked = 0; this.drag = null; this.onDrag = null; this.onTapWorld = null;
    this.pointerLocked = false; this.canPointerLock = null; this.onPointerLock = null; this.onWheel = null; this._plSkip = 0;
    const on = (t, ty, f, o) => { t.addEventListener(ty, f, o); return () => t.removeEventListener(ty, f, o); };
    const onPL = () => {
      const el = document.pointerLockElement;
      const locked = el === root || !!(el && root.contains(el));
      if (locked === this.pointerLocked) return;
      this.pointerLocked = locked;
      if (locked) {
        this._plSkip = 2; // absorb first-frame cursor-warp spike on lock entry
        for (const [id, p] of [...this.pointers]) if (!p.touch && p.role === 'look') this.pointers.delete(id);
      } else {
        this.actionMouse = false;
        if (!this.actionTouch) this.actionBtn.classList.remove('on');
        for (const [id, p] of [...this.pointers]) if (p.role === 'mouse') this.pointers.delete(id);
      }
      if (this.onPointerLock) this.onPointerLock(locked);
    };
    this.offs = [
      on(root, 'pointerdown', (e) => this._down(e), { passive: false }),
      on(window, 'pointermove', (e) => this._move(e), { passive: false }),
      on(window, 'mousemove', (e) => this._mouseMoveLocked(e), { passive: true }),
      on(window, 'pointerup', (e) => this._up(e)),
      on(window, 'pointercancel', (e) => this._up(e)),
      on(window, 'mouseup', (e) => { if (this.pointerLocked && e.button === 0) this._releaseRole('mouse'); }),
      on(root, 'wheel', (e) => { if (this.onWheel && Math.abs(e.deltaY) > 2) this.onWheel(Math.sign(e.deltaY)); }, { passive: true }),
      on(document, 'pointerlockchange', onPL),
      on(window, 'keydown', (e) => this._key(e, true)),
      on(window, 'keyup', (e) => this._key(e, false)),
      on(window, 'blur', () => { this.unlockPointer(); this.clearAll(); }),
      on(document, 'visibilitychange', () => { if (document.hidden) { this.unlockPointer(); this.clearAll(); } }),
      on(root, 'contextmenu', (e) => e.preventDefault()),
      // one finger on the glass: every other tracked touch lost its lift, release it (stick or action stuck otherwise)
      on(window, 'touchstart', (e) => { if (e.touches.length === 1) for (const [id, p] of [...this.pointers]) if (p.touch && id !== this.lastDownId) this._releasePointer(id); }, { capture: true, passive: true }),
    ];
  }
  dispose() { this.unlockPointer(); for (const f of this.offs) f(); this.clearAll(); }
  lockPointer() {
    if (this.pointerLocked || !this.enabled || !this.root.requestPointerLock) return;
    try {
      const p = this.root.requestPointerLock();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) { /* pointer lock unavailable or in browser cooldown */ }
  }
  unlockPointer() {
    if (document.pointerLockElement && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (e) { /* already unlocked */ }
    }
  }
  _mouseMoveLocked(e) {
    if (!this.pointerLocked || !this.enabled) return;
    let dx = e.movementX || 0, dy = e.movementY || 0;
    if (this._plSkip > 0) { this._plSkip--; if (Math.hypot(dx, dy) > 100) return; }
    dx = Math.max(-140, Math.min(140, dx)) * 0.6;
    dy = Math.max(-140, Math.min(140, dy)) * 0.6;
    if (!dx && !dy) return;
    this.look.x += dx; this.look.y += dy; this.looked += Math.abs(dx) + Math.abs(dy);
  }
  _gesture() { this.gestures++; if (this.onGesture) this.onGesture(); }
  get action() { return this.actionKey || this.actionMouse || this.actionTouch; }

  _releasePointer(id) {
    const p = this.pointers.get(id);
    if (!p) return;
    this.pointers.delete(id);
    if (p.role === 'stick') { this.move.x = 0; this.move.y = 0; this.stickBase.style.display = 'none'; }
    if (p.role === 'action') { this.actionTouch = false; if (!this.actionMouse) this.actionBtn.classList.remove('on'); }
    if (p.role === 'mouse') { this.actionMouse = false; if (!this.actionTouch) this.actionBtn.classList.remove('on'); }
    if (p.role === 'drag' && this.onDrag) this.onDrag(null, p);
    if (p.role === 'tapworld' && this.onTapWorld && Math.hypot(p.x - p.sx, p.y - p.sy) < 12) this.onTapWorld(p.x, p.y);
  }
  _releaseRole(role) { for (const [id, p] of [...this.pointers]) if (p.role === role) this._releasePointer(id); }
  /** Ends a held action button (e.g. on tool swap); with keepLook, a finger still down seamlessly keeps panning the camera. */
  releaseAction(keepLook = false) {
    this.actionTouch = false; this.actionMouse = false; this.actionBtn.classList.remove('on');
    for (const [id, p] of [...this.pointers]) {
      if (p.role === 'mouse') { this.pointers.delete(id); continue; }
      if (p.role !== 'action') continue;
      if (keepLook) { p.role = 'look'; p.dragged = true; }
      else this.pointers.delete(id);
    }
  }

  _down(e) {
    const t = e.target; this.lastDownId = e.pointerId;
    this._gesture();
    // purge a stale pointer with the same id BEFORE anything else (Android lost-lift id reuse)
    if (this.pointers.has(e.pointerId)) this._releasePointer(e.pointerId);
    // desktop FPS pointer lock: left-click uses/holds the active tool, right-click frees the cursor immediately
    if (this.pointerLocked && e.pointerType === 'mouse') {
      e.preventDefault();
      if (!this.enabled) return;
      if (e.button === 2) { this.unlockPointer(); return; }
      if (e.button === 0) {
        this._releaseRole('mouse');
        this.actionMouse = true; this.presses++; this.actionBtn.classList.add('on');
        this.pointers.set(e.pointerId, { role: 'mouse', touch: false, sx: 0, sy: 0, x: 0, y: 0, rx: 0, ry: 0, dragged: false });
      }
      return;
    }
    // HUD buttons other than the action button keep their own click path (the lost-lift shim covers them)
    if (t && t.closest && t.closest('button,.goal,.coach,.dbar,.pal,.modal,.mbg,.ba,.pol,.pbar') && !(t.closest('button') === this.actionBtn)) return;
    e.preventDefault();
    if (!this.enabled) return;
    const r = this.actionBtn.getBoundingClientRect();
    const onBtn = this.actionBtn.offsetParent !== null && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    let role, rx = 0, ry = 0;
    if (onBtn) { this._releaseRole('action'); role = 'action'; this.actionTouch = true; this.presses++; this.actionBtn.classList.add('on'); }
    else if (this.drag) { this._releaseRole('drag'); role = 'drag'; }
    else if (this.lookOnly) {
      role = 'look';
      if (e.pointerType === 'mouse' && e.button === 0 && this.canPointerLock && this.canPointerLock()) this.lockPointer();
    } else if (e.pointerType === 'mouse') {
      role = 'look';
      if (e.button === 0 && !this.tapWorld && this.canPointerLock && this.canPointerLock()) this.lockPointer();
    }
    else if ((e.clientX < window.innerWidth * 0.5) !== this.stickRight) { // the stick lives on the side away from the buttons
      this._releaseRole('stick'); role = 'stick';
      const rect = this.root.getBoundingClientRect(); rx = rect.left; ry = rect.top;
      this.stickBase.style.display = 'block';
      this.stickBase.style.transform = `translate(${e.clientX - rx}px, ${e.clientY - ry}px)`;
      this.stickKnob.style.transform = 'translate(0px, 0px)';
    } else role = 'look';
    if (this.tapWorld && role === 'look') role = 'tapworld';
    this.pointers.set(e.pointerId, { role, touch: e.pointerType !== 'mouse', sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, rx, ry, dragged: false });
    if (role === 'drag' && this.onDrag) this.onDrag(this.pointers.get(e.pointerId), null);
  }

  _move(e) {
    if (this.pointerLocked && e.pointerType === 'mouse') return; // handled cleanly via mousemove movementX/Y
    const p = this.pointers.get(e.pointerId); if (!p) return;
    if (e.cancelable) e.preventDefault();
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (p.role === 'stick') {
      let vx = p.x - p.sx, vy = p.y - p.sy; const d = Math.hypot(vx, vy), R = this.stickR;
      if (d > R) {
        vx *= R / d; vy *= R / d;
        // follow-thumb: pull the stick centre behind the finger so reversing or turning never fights a stale anchor
        p.sx = p.x - vx; p.sy = p.y - vy;
        this.stickBase.style.transform = `translate(${p.sx - p.rx}px, ${p.sy - p.ry}px)`;
      }
      this.stickKnob.style.transform = `translate(${vx}px, ${vy}px)`;
      const dz = 0.08, m = Math.min(1, d / R);
      const k = m < dz ? 0 : (m - dz) / (1 - dz) / (m || 1);
      this.move.x = (vx / R) * k; this.move.y = (vy / R) * k;
      if (k > 0) this.moved += 1;
    } else if (p.role === 'look' || p.role === 'tapworld' || (p.role === 'action' && this.actionDragLook)) {
      if (p.role === 'tapworld' && Math.hypot(p.x - p.sx, p.y - p.sy) < 12) return;
      if (p.role === 'action' && !p.dragged) { if (Math.hypot(p.x - p.sx, p.y - p.sy) < 4) return; p.dragged = true; }
      this.look.x += dx; this.look.y += dy; this.looked += Math.abs(dx) + Math.abs(dy);
    } else if (p.role === 'drag' && this.onDrag) this.onDrag(p, null);
  }

  _up(e) { if (this.pointers.has(e.pointerId)) this._releasePointer(e.pointerId); }

  _key(e, down) {
    const k = e.key.toLowerCase();
    if (down && k === 'tab' && this.pointerLocked) { e.preventDefault(); this.unlockPointer(); return; }
    if (down && (k === ' ' || k === 'e' || k === 'enter')) { if (!this.actionKey) this.presses++; this.actionKey = true; this._gesture(); e.preventDefault(); return; }
    if (!down && (k === ' ' || k === 'e' || k === 'enter')) { this.actionKey = false; return; }
    if (down) { this.keys.add(k); this._gesture(); } else this.keys.delete(k);
  }

  /** Movement vector combining stick and WASD/arrows (x right, y forward-negative like the stick). */
  moveVector() {
    let x = this.move.x, y = this.move.y;
    const K = this.keys;
    if (K.has('w') || K.has('arrowup')) y -= 1; if (K.has('s') || K.has('arrowdown')) y += 1;
    if (K.has('a') || K.has('arrowleft')) x -= 1; if (K.has('d') || K.has('arrowright')) x += 1;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }
  /** Look delta since the last call (pixels). */
  takeLook() { const l = { x: this.look.x, y: this.look.y }; this.look.x = 0; this.look.y = 0; return l; }
  /** Number of action presses since the last call. */
  takePresses() { const n = this.presses; this.presses = 0; return n; }

  clearAll() {
    for (const id of [...this.pointers.keys()]) this._releasePointer(id);
    this.keys.clear();
    this.actionKey = false; this.actionMouse = false; this.actionTouch = false;
    this.actionBtn.classList.remove('on');
    this.move.x = 0; this.move.y = 0; this.look.x = 0; this.look.y = 0;
    this.stickBase.style.display = 'none';
  }
}

/** Tap helper for DOM buttons: fires on touch pointerup or on click (the shim's click after a lost lift), once. */
let lastUp = 0; // one touch = one action: the click that trails a fired touch lift is dropped wherever it lands
export function onTap(el, fn) {
  let last = 0, down = null;
  const fire = (e) => {
    const now = performance.now();
    if (e.type === 'click' && now - lastUp < 450) return; // a rebuilt button under the finger must not fire again
    if (now - last < 450) return; last = now; if (e.type === 'pointerup') lastUp = now; fn(e);
  };
  const onDown = (e) => { if (e.pointerType !== 'mouse') down = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
  const up = (e) => {
    if (e.pointerType === 'mouse') return;
    if (down && down.id === e.pointerId) {
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
      if (moved > 14) { lastUp = performance.now(); return; } // finger scrolled a carousel or modal sheet: drop tap and any trailing click
    }
    fire(e);
  };
  el.addEventListener('pointerdown', onDown, { passive: true });
  el.addEventListener('pointerup', up); el.addEventListener('click', fire);
  return () => { el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointerup', up); el.removeEventListener('click', fire); };
}
