import test from 'node:test';
import assert from 'node:assert/strict';
import { ballRadius, bankSnowball, cameraRelativeInput, cameraSwipeDelta, canRivalRam, chooseCompetitiveTarget, coinDropAmount, coinMultiplier, avalancheActiveAt, coinsNeededToPass, dampAngle, dampJoystickAxis, growthMultiplier, growSnowball, magnetPullRadius, movePlayer, rankRace, rivalBankThreshold, keyboardMoveInput, shapeJoystickInput, terrainHeight, upgradeCost, nextUpgradeOffer, isNewBankBest } from '../src/winter-logic.mjs';

test('snowball growth is bounded and reaches the arena cap', () => {
  assert.ok(Math.abs(growSnowball(0.5, 0.18) - 0.68) < 1e-12);
  assert.equal(growSnowball(14.95, 0.18), 15);
  assert.ok(ballRadius(15) > ballRadius(0.5));
  assert.equal(ballRadius(99), ballRadius(15));
});

test('bank converts size to coins and resets only when there is snow to deposit', () => {
  assert.deepEqual(bankSnowball(0.8, 12), { size: 0.5, coins: 12, earned: 0 });
  assert.deepEqual(bankSnowball(7.2, 12), { size: 0.5, coins: 84, earned: 72 });
});

test('movement normalizes diagonal input and ice has a faster glide target', () => {
  let regular = { position: { x: 0, z: 0 }, velocity: { x: 0, z: 0 } };
  let icy = { ...regular, position: { x: 0, z: 0 }, velocity: { x: 0, z: 0 } };
  for (let i = 0; i < 12; i++) {
    regular = movePlayer(regular.position, regular.velocity, { x: 1, z: 1 }, 0.08, 5.4, false, 1.6);
    icy = movePlayer(icy.position, icy.velocity, { x: 1, z: 1 }, 0.08, 5.4, true, 1.6);
  }
  assert.ok(Math.abs(Math.hypot(regular.velocity.x, regular.velocity.z) - 5.4) < 0.02);
  assert.ok(Math.hypot(icy.velocity.x, icy.velocity.z) > Math.hypot(regular.velocity.x, regular.velocity.z));
  assert.ok(Math.abs(regular.velocity.x - regular.velocity.z) < 1e-9);
});

test('analog joystick shaping filters drift, preserves fine control, and caps diagonals', () => {
  assert.deepEqual(shapeJoystickInput(2, 0, 50), { x: 0, z: 0 });
  const fine = shapeJoystickInput(10, 0, 50);
  assert.ok(fine.x > 0 && fine.x < 0.1);
  assert.equal(fine.z, 0);
  const fullDiagonal = shapeJoystickInput(100, 100, 50);
  assert.ok(Math.abs(Math.hypot(fullDiagonal.x, fullDiagonal.z) - 1) < 1e-12);
  assert.equal(shapeJoystickInput(50, 0, 0).x, 0);
});

test('screen directions stay camera-relative as the camera turns', () => {
  const initialUp = cameraRelativeInput(0, -1, Math.PI);
  const initialRight = cameraRelativeInput(1, 0, Math.PI);
  assert.ok(Math.abs(initialUp.x) < 1e-12 && Math.abs(initialUp.z + 1) < 1e-12);
  assert.ok(Math.abs(initialRight.x - 1) < 1e-12 && Math.abs(initialRight.z) < 1e-12);
  const turnedUp = cameraRelativeInput(0, -1, Math.PI / 2);
  const turnedRight = cameraRelativeInput(1, 0, Math.PI / 2);
  assert.ok(Math.abs(turnedUp.x - 1) < 1e-12 && Math.abs(turnedUp.z) < 1e-12);
  assert.ok(Math.abs(turnedRight.x) < 1e-12 && Math.abs(turnedRight.z - 1) < 1e-12);
});

test('WASD and arrow keys map to camera-relative joystick directions', () => {
  assert.deepEqual(keyboardMoveInput(new Set(['w', 'a'])), { x: -1, z: -1 });
  assert.deepEqual(keyboardMoveInput(new Set(['arrowright', 'arrowdown'])), { x: 1, z: 1 });
  assert.deepEqual(keyboardMoveInput(new Set(['w', 'arrowup'])), { x: 0, z: -1 });
  assert.deepEqual(keyboardMoveInput(new Set()), { x: 0, z: 0 });
});

test('camera vertical swipe follows the finger while horizontal orbit stays inverted', () => {
  const rightDown = cameraSwipeDelta(100, 100);
  const leftUp = cameraSwipeDelta(-100, -100);
  assert.ok(rightDown.yaw < 0 && rightDown.pitch > 0);
  assert.ok(leftUp.yaw > 0 && leftUp.pitch < 0);
  assert.ok(Math.abs(rightDown.yaw + 0.45) < 1e-12);
  assert.ok(Math.abs(rightDown.pitch - 0.35) < 1e-12);
});

test('competitive rivals split contested pickups and avoid an active oversized player', () => {
  const contested = { x: 3, z: 0, active: true };
  const safeLane = { x: 0, z: 5, active: true };
  const self = { id: 'r1', x: 0, z: 0, size: 1, skill: 0.9, status: 'active' };
  const teammate = { id: 'r2', x: 2.4, z: 0, size: 1, status: 'active', goal: contested };
  const player = { id: 'player', x: 3, z: 0, size: 5, speed: 4, status: 'active' };
  assert.equal(chooseCompetitiveTarget(self, [contested, safeLane], [self, teammate], player), safeLane);
  assert.equal(chooseCompetitiveTarget(self, [{ x: 1, z: 0, active: false }], [self], null), null);
});

test('first-run trail protection can extend without changing the normal rival grace period', () => {
  const trail = { x: 1, z: 0, active: true, tutorial: true };
  const openPile = { x: 0, z: 2, active: true };
  const self = { id: 'r', x: 0, z: 0, size: 1, skill: 0.9, status: 'active' };
  assert.equal(chooseCompetitiveTarget(self, [trail, openPile], [self], null, null, 4), openPile);
  assert.equal(chooseCompetitiveTarget(self, [trail, openPile], [self], null, null, 8), trail);
  assert.equal(chooseCompetitiveTarget(self, [trail, openPile], [self], null, null, 8, 20), openPile);
});

test('rival banking responds to home distance and race pressure', () => {
  const closeBank = rivalBankThreshold(1, 50, 50, 0.9);
  const farBank = rivalBankThreshold(24, 50, 50, 0.9);
  const catchUpBank = rivalBankThreshold(12, 20, 120, 0.9);
  const protectLeadBank = rivalBankThreshold(12, 120, 20, 0.9);
  assert.ok(closeBank > farBank);
  assert.ok(catchUpBank > protectLeadBank);
});

test('camera heading follows the shortest turn arc with a gentle angular speed cap', () => {
  const wrapped = dampAngle(Math.PI - 0.05, -Math.PI + 0.05, 0.016);
  assert.ok(wrapped > Math.PI - 0.05);
  assert.ok(wrapped - (Math.PI - 0.05) < 0.02);
  const capped = dampAngle(0, Math.PI, 0.1, 10, 2);
  assert.ok(Math.abs(capped - 0.2) < 1e-12);
});

test('joystick smoothing eases in and settles quickly after release', () => {
  const pressed = dampJoystickAxis(0, 1, 0.05, 20);
  assert.ok(pressed > 0.6 && pressed < 0.65);
  const released = dampJoystickAxis(pressed, 0, 0.05, 20);
  assert.ok(released >= 0 && released < pressed);
  assert.equal(dampJoystickAxis(pressed, 0, 0, 20), pressed);
});

test('race rank and exact overtake gap update with coin totals', () => {
  const board = rankRace([
    { id: 'player', name: 'YOU', coins: 30 },
    { id: 'a', name: 'PIP', coins: 47 },
    { id: 'b', name: 'BOP', coins: 18 },
  ]);
  assert.equal(board.rank, 2);
  assert.equal(board.nextRival.id, 'a');
  assert.equal(board.coinsToPass, 18);
  assert.equal(coinsNeededToPass(47, 47), 1);
  assert.equal(rankRace([{ id: 'player', coins: 60 }, { id: 'a', coins: 47 }]).rank, 1);
});

test('a zero-coin opening tie places the player ahead rather than last', () => {
  const board = rankRace([
    { id: 'rival-a', name: 'PIP', coins: 0 },
    { id: 'player', name: 'YOU', coins: 0 },
    { id: 'rival-b', name: 'BOP', coins: 0 },
  ]);
  assert.equal(board.rank, 1);
  assert.equal(board.sorted[0].id, 'player');
});

test('only the larger snowball launches its rival and half the rival coins drop', () => {
  assert.equal(canRivalRam(3, 2), true);
  assert.equal(canRivalRam(2, 2), false);
  assert.equal(coinDropAmount(51), 25);
});

test('upgrade tiers scale costs, absorption, magnet reach and prestige/pet earnings', () => {
  assert.equal(upgradeCost('magnet', 0), 80);
  assert.ok(upgradeCost('magnet', 3) > upgradeCost('magnet', 2));
  assert.equal(upgradeCost('prestige', 1), 2000);
  assert.equal(magnetPullRadius(0), 0);
  assert.ok(magnetPullRadius(3) > magnetPullRadius(1));
  assert.equal(growthMultiplier(4), 2.2);
  assert.ok(Math.abs(coinMultiplier(2, 3) - 5.44) < 1e-12);
});

test('avalanche seasons repeat every 90 seconds and last 30 seconds', () => {
  assert.equal(avalancheActiveAt(89.99), false);
  assert.equal(avalancheActiveAt(90), true);
  assert.equal(avalancheActiveAt(119.99), true);
  assert.equal(avalancheActiveAt(120), false);
  assert.equal(avalancheActiveAt(180), true);
});

test('single-bank leaderboard accepts only strict personal-best improvements', () => {
  assert.equal(isNewBankBest(51, 50), true);
  assert.equal(isNewBankBest(50, 50), false);
  assert.equal(isNewBankBest(49, 50), false);
  assert.equal(isNewBankBest(-1, 0), false);
});

test('next-upgrade guidance selects the cheapest remaining useful pad', () => {
  assert.deepEqual(nextUpgradeOffer(50, { magnet: 0, growth: 0, prestige: 0 }), { kind: 'magnet', cost: 80, level: 0, affordable: false });
  assert.equal(nextUpgradeOffer(100, { magnet: 0, growth: 0, prestige: 0 }).affordable, true);
  assert.equal(nextUpgradeOffer(0, { magnet: 2, growth: 0, prestige: 0 }).kind, 'growth');
  assert.equal(nextUpgradeOffer(0, { magnet: 6, growth: 6, prestige: 12 }), null);
});

test('the center aurora platform sits above the starter meadow', () => {
  assert.ok(terrainHeight(0, 0) > terrainHeight(-18, 18));
  assert.ok(terrainHeight(14, -14) > terrainHeight(-18, 18));
});
