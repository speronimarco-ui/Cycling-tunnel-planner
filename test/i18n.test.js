const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const I = require('../public/i18n.js');
const read = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join();

test('every text exists in every language, with the same values', () => {
  for (const [key, row] of Object.entries(I.ROWS)) {
    assert.equal(row.length, I.ORDER.length, key);
    for (const text of row) { assert.ok(text.trim(), key); assert.equal(holes(text), holes(key), text); }
  }
});
test('every text the app uses has a translation', () => {
  const html = read('index.html'), app = read('app.js'), core = read('core.js');
  const used = [...html.matchAll(/data-t(?: [^>]*)?>([^<]+)</g), ...html.matchAll(/data-label="([^"]+)"/g), ...app.matchAll(/\bT\('([^']+)'/g), ...app.matchAll(/\b(?:stat|status)\('([^']+)'/g),
    ...app.matchAll(/chip\('\w+', '([^']+)'/g), ...app.matchAll(/\? '([^']{12,})' : '([^']{12,})', \{/g), ...app.matchAll(/new Error\('([^']+)'/g), ...core.matchAll(/new Error\('([^']+)'/g),
    ...core.matchAll(/(?:return|push\()\s*\[?'([^']{3,})'/g), ...core.matchAll(/unknown\.push\('([^']+)'/g)].flatMap(m => m.slice(1));
  assert.ok(used.length > 60, String(used.length));
  for (const text of used) assert.ok(text in I.ROWS, text);
});
test('fills in values, falls back to English, picks a language', () => {
  assert.equal(I.translate('it', ['Speed limit {v} km/h', { v: 70 }]), 'Limite di velocit\u00e0 70 km/h');
  assert.equal(I.translate('en', 'chip.bypassed'), 'Bypassed');
  assert.equal(I.translate('de', 'constructor'), 'constructor');
  assert.equal(I.choose([null, 'pt-BR', 'de-AT', 'en']), 'de');
  assert.equal(I.choose(['ja']), 'en');
});
