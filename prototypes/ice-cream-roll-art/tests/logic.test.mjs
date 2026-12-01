import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { dailyOrder, makeOrder, mulberry32, normalizeWinterTrials, buy, recipeOrder, cleanBook } from '../logic.js';

const cfg = JSON.parse(readFileSync(resolve('game_config.json'), 'utf8'));

test('legacy save winter trial ledger defaults safely and deduplicates new entries', () => {
  assert.deepEqual(normalizeWinterTrials(undefined), []);
  assert.deepEqual(normalizeWinterTrials({ hotcocoa: true }), []);
  assert.deepEqual(normalizeWinterTrials(['hotcocoa', 2, 'hotcocoa']), ['hotcocoa']);
});

test('all eight supported languages include the new share and winter words', () => {
  const keys = ['share', 'shareTitle', 'shareCaption', 'winterOrder', 'winterUsed', 'hotcocoa', 'peppermint', 'gingerbread', 'marshmallow', 'snowflakes', 'snowy'];
  assert.equal(Object.keys(cfg.strings).length, 8);
  for (const [lang, words] of Object.entries(cfg.strings)) for (const key of keys) assert.ok(words[key], `${lang}.${key}`);
});

test('the first cup keeps its instant rolling hook order', () => {
  const order = makeOrder(cfg, [], 0, mulberry32(17));
  assert.equal(order.base, 'strawberry');
  assert.deepEqual(order.fruits, ['strawberry']);
  assert.deepEqual(order.toppings, ['whip']);
  assert.equal(order.art, 'heart');
  assert.equal(order.winter, undefined);
});

test('winter customers sometimes receive a winter base and winter topping order', () => {
  const winterCfg = structuredClone(cfg);
  winterCfg.order.winterChance = 1;
  const order = makeOrder(winterCfg, [], 2, mulberry32(42));
  assert.equal(order.winter, true);
  assert.ok(winterCfg.bases.some((it) => it.id === order.base && it.winter));
  assert.ok(order.toppings.length >= 1);
  assert.ok(order.toppings.every((id) => winterCfg.toppings.some((it) => it.id === id && it.winter)));
});

test('daily special stays on its original free-only menu', () => {
  const order = dailyOrder(cfg, 20260215);
  assert.equal(order.winter, undefined);
  assert.ok(cfg.bases.some((it) => it.id === order.base && !it.cost));
  assert.ok(order.toppings.every((id) => cfg.toppings.some((it) => it.id === id && !it.cost)));
});

test('winter items are coin purchasable without changing existing prices or leaderboard', () => {
  assert.equal(buy(cfg, 'bases', 'hotcocoa', 100, []), 20);
  assert.equal(buy(cfg, 'toppings', 'snowflakes', 100, []), 15);
  assert.equal(buy(cfg, 'cupStyles', 'snowy', 250, []), 50);
  assert.equal(cfg.bases.find((it) => it.id === 'matcha').cost, 40);
  assert.equal(cfg.toppings.find((it) => it.id === 'marshmallow').cost, 75);
  assert.equal(cfg.cupStyles.find((it) => it.id === 'rainbow').cost, 180);
  assert.deepEqual(cfg.persistent_storage_config.leaderboard, { sort_ascending: false });
});

test('order names are distinct in every language: a base never reads like a fruit, no two toppings share a name', () => {
  const en = cfg.strings.en;
  for (const [lang, L] of Object.entries(cfg.strings)) {
    const name = (id, base) => ((base && L['bs_' + id]) || L['is_' + id] || L['i_' + id] || en['i_' + id]).replace(/­/g, '');
    const order = [...cfg.bases.map((b) => name(b.id, true)), ...cfg.fruits.map((f) => name(f.id)), ...cfg.toppings.map((t) => name(t.id))];
    assert.equal(new Set(order).size, order.length, `${lang}: ${order.filter((v, i) => order.indexOf(v) !== i)}`);
  }
});

test('recipe book orders skip learned and locked recipes and clean old saves', () => {
  assert.equal(recipeOrder(cfg, [], [], 4).recipe, 'r_dream');
  assert.equal(recipeOrder(cfg, [], [], 5), null);
  assert.equal(recipeOrder(cfg, [], ['r_dream', 'r_chocoban', 'r_mango', 'r_kiwi'], 7), null);
  assert.deepEqual(cleanBook(cfg, undefined), []);
  assert.deepEqual(cleanBook(cfg, ['r_kiwi', 'r_kiwi', 'x']), ['r_kiwi']);
});
