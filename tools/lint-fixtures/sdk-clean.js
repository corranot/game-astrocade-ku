// Fixture: SDK use that passes every hygiene rule (tools/lint-game.mjs --self-test).
const lib = window.lib;
function hit() { lib.haptics.play('thud'); lib.haptics.play({ intensity: 0.75, sharpness: 0.8 }); }
function sfx(src) { src.playbackRate.value = 1.04; } // SFX pitch variation is fine; only BGM stays at 1.0
function bgmStart(musicSource) { musicSource.loop = true; musicSource.start(); }
const css = '.lite .btn { animation: none; }';
export { lib, hit, sfx, bgmStart, css };
