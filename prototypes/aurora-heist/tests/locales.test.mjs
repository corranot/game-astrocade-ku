import assert from 'node:assert/strict';
import { languageCode, copyFor } from '../src/logic/locales.js';
assert.equal(languageCode('ar-EG', 'en-US'), 'ar');
assert.equal(languageCode('id-ID'), 'id');
assert.equal(languageCode('fr-FR'), 'en');
assert.equal(copyFor('id', 'grab'), 'AMBIL TELUR');
assert.match(copyFor('ar', 'share', 5), /شارك/);
assert.match(copyFor('en', 'shareBank', 4), /4 eggs/);
console.log('locale tests passed');
