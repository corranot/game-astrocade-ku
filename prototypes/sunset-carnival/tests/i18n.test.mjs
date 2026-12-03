// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { STR, LANGS, t, setLang, detectLang, isRTL } from '../i18n.js';

test('8 languages, zero missing or extra keys, no empty strings', () => {
  assert.deepEqual(LANGS, ['en', 'id', 'ar', 'es', 'fr', 'vi', 'hi', 'bn']);
  const base = Object.keys(STR.en).sort();
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(STR[l]).sort(), base, l);
    for (const k of base) assert.ok(String(STR[l][k]).trim().length > 0, `${l}.${k}`);
  }
});
test('every {slot} in English exists in each translation', () => {
  for (const k of Object.keys(STR.en)) {
    const slots = (STR.en[k].match(/\{\w+\}/g) || []).sort();
    for (const l of LANGS) assert.deepEqual((STR[l][k].match(/\{\w+\}/g) || []).sort(), slots, `${l}.${k}`);
  }
});
test('action and button labels stay short (1-2 words)', () => {
  for (const l of LANGS) for (const k of Object.keys(STR.en)) if (/^(a|b)_/.test(k) && k !== 'b_open') assert.ok(STR[l][k].trim().split(/\s+/).length <= 2, `${l}.${k}`);
});
test('detect, RTL and params', () => {
  assert.equal(detectLang(['ar-EG']), 'ar'); assert.equal(detectLang(['in-ID']), 'id'); assert.equal(detectLang(['de-DE']), 'en');
  assert.ok(isRTL('ar')); assert.ok(!isRTL('hi'));
  setLang('id'); assert.equal(t('g_clear', { n: 3, t: 10 }), 'Bersihkan Jalur 3/10'); setLang('en');
  assert.equal(t('missing_key'), 'missing_key');
});
