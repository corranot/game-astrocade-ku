// Fixture: one hit per SDK hygiene rule (tools/lint-game.mjs --self-test).
const host = window.lib;
function buzz() { if (navigator.vibrate) navigator.vibrate(30); }
function retry() { location.reload(); }
function hit() { lib.haptics.play('medium'); }
function bail(app) { app.haptic('heavy'); }
function fever(bgmSource) { bgmSource.playbackRate.value = 1.08; }
const css = '.lite .lite .btn { animation: none; }';
export { host, buzz, retry, hit, bail, fever, css };
