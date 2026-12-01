/**
 * Small visual HUD layout editor for Edit mode.
 * Moves only named UI groups, clamps them to the fixed stage and writes every edit
 * immediately to window.gameConfig.editor.layout. Import has no DOM side effects.
 */
import { STAGE_WIDTH, STAGE_HEIGHT, clampOffset, readOffset, writeLayoutOffset } from './layout-logic.js';

const TARGETS = [
  { key: 'brand', label: 'Brand logo', selectors: ['#logo'] },
  { key: 'daily', label: 'Daily special', selectors: ['#daily'] },
  { key: 'dish', label: 'Recipe card', selectors: ['#dishChip'] },
  { key: 'start', label: 'Start prompt', selectors: ['#tapGo'] },
  { key: 'menu', label: 'Title menu buttons', selectors: ['#tBtns'] },
  { key: 'coins', label: 'Coin counter', selectors: ['#coins'] },
  { key: 'progress', label: 'Cooking progress', selectors: ['#prog'] },
  { key: 'rush', label: 'Chef Rush timer', selectors: ['#rushT'] },
  { key: 'topButtons', label: 'Ranks + settings', selectors: ['#bRanks', '#bSet'] },
  { key: 'flame', label: 'Flame control', selectors: ['#dial', '#dialL'] },
  { key: 'action', label: 'Main action button', selectors: ['#act', '#actL', '#actRing'] },
  { key: 'tips', label: 'Cooking hint', selectors: ['#tip'] },
];

let cleanup = null;
const stageSize = { width: STAGE_WIDTH, height: STAGE_HEIGHT };

function ensureLayout() {
  const cfg = (window.gameConfig = window.gameConfig || {});
  cfg.editor = cfg.editor && typeof cfg.editor === 'object' ? cfg.editor : {};
  cfg.editor.layout = cfg.editor.layout && typeof cfg.editor.layout === 'object' ? cfg.editor.layout : {};
  return cfg.editor.layout;
}

function getElements(stage) {
  return new Map(TARGETS.map((target) => [target.key, target.selectors.map((s) => stage.querySelector(s)).filter(Boolean)]));
}

function setTranslate(elements, offset) {
  const value = `${offset.x}px ${offset.y}px`;
  elements.forEach((el) => { el.style.translate = value; });
}

function unionRect(elements) {
  const rects = elements.map((el) => el.getBoundingClientRect());
  return {
    left: Math.min(...rects.map((r) => r.left)),
    top: Math.min(...rects.map((r) => r.top)),
    right: Math.max(...rects.map((r) => r.right)),
    bottom: Math.max(...rects.map((r) => r.bottom)),
  };
}

function legalOffset(stage, elements, current) {
  const sr = stage.getBoundingClientRect();
  const sx = sr.width / STAGE_WIDTH || 1;
  const sy = sx; // uniform scale: the stage can be taller than 720 on tall phones
  const rect = unionRect(elements);
  const base = {
    left: rect.left - current.x * sx,
    top: rect.top - current.y * sy,
    right: rect.right - current.x * sx,
    bottom: rect.bottom - current.y * sy,
  };
  return {
    minX: (sr.left - base.left) / sx,
    maxX: (sr.right - base.right) / sx,
    minY: (sr.top - base.top) / sy,
    maxY: (sr.bottom - base.bottom) / sy,
  };
}

function applySavedLayout(groups) {
  const saved = window.gameConfig?.editor?.layout;
  for (const [key, elements] of groups) {
    const offset = readOffset(saved && saved[key]);
    setTranslate(elements, offset);
  }
}

function makeButton(text, label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'layout-editor-btn';
  button.textContent = text;
  button.setAttribute('aria-label', label);
  button.addEventListener('click', action);
  return button;
}

export function enableLayoutEditor(enabled = true) {
  if (cleanup) { cleanup(); cleanup = null; }
  const stage = document.getElementById('stage');
  if (!stage) return;
  const groups = getElements(stage);
  applySavedLayout(groups);
  stage.classList.toggle('layout-editor-active', !!enabled);
  if (!enabled) return;

  const saved = ensureLayout();
  const bar = document.createElement('section');
  bar.id = 'layoutEditor';
  bar.className = 'layout-editor-panel';
  bar.setAttribute('aria-label', 'HUD layout editor');
  const title = document.createElement('div');
  title.className = 'layout-editor-title';
  title.textContent = 'EDIT HUD LAYOUT';
  const select = document.createElement('select');
  select.className = 'layout-editor-select';
  select.setAttribute('aria-label', 'Choose a HUD group to move');
  TARGETS.forEach(({ key, label }) => {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = label;
    select.append(option);
  });
  const controls = document.createElement('div');
  controls.className = 'layout-editor-controls';
  const current = new Map(TARGETS.map(({ key }) => [key, readOffset(saved[key])]));
  let selected = select.value;
  let pointer = null;
  let selectedEls = [];

  const choose = (key) => {
    stage.querySelectorAll('.layout-edit-selected').forEach((el) => el.classList.remove('layout-edit-selected'));
    selected = key;
    selectedEls = groups.get(key) || [];
    selectedEls.forEach((el) => el.classList.add('layout-edit-selected'));
  };
  select.addEventListener('change', () => choose(select.value));
  choose(selected);

  const save = (key, next) => {
    const cfg = (window.gameConfig = writeLayoutOffset(window.gameConfig, key, next));
    const safe = cfg.editor.layout[key];
    current.set(key, safe);
    setTranslate(groups.get(key) || [], safe);
  };
  const nudge = (dx, dy) => {
    if (!selectedEls.length) return;
    const old = current.get(selected) || { x: 0, y: 0 };
    const next = clampOffset(old.x + dx, old.y + dy, legalOffset(stage, selectedEls, old));
    save(selected, next);
  };

  const arrows = [
    makeButton('↑', 'Move selected group up', () => nudge(0, -8)),
    makeButton('←', 'Move selected group left', () => nudge(-8, 0)),
    makeButton('↓', 'Move selected group down', () => nudge(0, 8)),
    makeButton('→', 'Move selected group right', () => nudge(8, 0)),
  ];
  const reset = makeButton('Reset', 'Reset selected group position', () => save(selected, { x: 0, y: 0 }));
  arrows.forEach((button) => controls.append(button));
  controls.append(reset);
  const note = document.createElement('div');
  note.className = 'layout-editor-note';
  note.textContent = 'Choose a group, then drag it or use arrows. Changes save to gameConfig.';
  bar.append(title, select, controls, note);
  stage.append(bar);

  const findTarget = (node) => {
    for (const target of TARGETS) {
      const els = groups.get(target.key) || [];
      if (els.some((el) => el === node || el.contains(node) || node.contains?.(el))) return target.key;
    }
    return null;
  };
  const onDown = (event) => {
    if (bar.contains(event.target)) return;
    const key = findTarget(event.target);
    if (!key) return;
    event.preventDefault();
    event.stopPropagation();
    if (key !== selected) { select.value = key; choose(key); }
    const old = current.get(selected) || { x: 0, y: 0 };
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, start: old };
    try { stage.setPointerCapture(event.pointerId); } catch {}
  };
  const onMove = (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    event.preventDefault();
    const sr = stage.getBoundingClientRect();
    const sx = sr.width / STAGE_WIDTH || 1;
    const sy = sx; // uniform scale: the stage can be taller than 720 on tall phones
    const proposed = {
      x: pointer.start.x + (event.clientX - pointer.x) / sx,
      y: pointer.start.y + (event.clientY - pointer.y) / sy,
    };
    const limits = legalOffset(stage, selectedEls, current.get(selected) || { x: 0, y: 0 });
    save(selected, clampOffset(proposed.x, proposed.y, limits));
  };
  const onUp = (event) => { if (pointer && pointer.id === event.pointerId) pointer = null; };
  stage.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove, { capture: true, passive: false });
  window.addEventListener('pointerup', onUp, true);
  window.addEventListener('pointercancel', onUp, true);

  cleanup = () => {
    stage.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('pointerup', onUp, true);
    window.removeEventListener('pointercancel', onUp, true);
    bar.remove();
    stage.querySelectorAll('.layout-edit-selected').forEach((el) => el.classList.remove('layout-edit-selected'));
    stage.classList.remove('layout-editor-active');
  };
}
