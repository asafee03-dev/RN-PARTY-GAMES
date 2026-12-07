// Text files: English and Spanish have exactly the same keys as Hebrew
const path = require('path');
const { test, assert, eq, ROOT } = require('./run.cjs');
const he = require(path.join(ROOT, 'src/strings/he.js')).default;
const en = require(path.join(ROOT, 'src/strings/en.js')).default;
const es = require(path.join(ROOT, 'src/strings/es.js')).default;
const strings = require(path.join(ROOT, 'src/strings/index.js'));

// Every leaf as "path:type" (arrays count as one leaf with their length)
const shape = (obj, prefix = '') => Object.keys(obj).sort().flatMap((k) => {
  const v = obj[k];
  const p = prefix ? `${prefix}.${k}` : k;
  if (Array.isArray(v)) return [`${p}:array${v.length}`];
  if (v && typeof v === 'object') return shape(v, p);
  return [`${p}:${typeof v}`];
});

for (const [name, dict] of [['en', en], ['es', es]]) {
  test(`strings: ${name} has the same keys and types as he`, () => {
    const a = shape(he);
    const b = shape(dict);
    const missing = a.filter((x) => !b.includes(x));
    const extra = b.filter((x) => !a.includes(x));
    eq({ missing, extra }, { missing: [], extra: [] }, `${name} shape`);
  });

  test(`strings: every ${name} text function returns a string`, () => {
    const walk = (o, p = '') => Object.entries(o).forEach(([k, v]) => {
      if (typeof v === 'function') {
        const out = v.length >= 2 ? v(1, 2, 3) : v(k === 'mismatch' || k === 'missingList' ? ['A'] : 1);
        assert(typeof out === 'string' && out.length > 0, `${p}${k}`);
      } else if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, `${p}${k}.`);
    });
    walk(dict);
  });
}

test('strings: setLanguage swaps the texts in place and falls back to Hebrew', () => {
  const { S, setLanguage, getLanguage } = strings;
  const alias = () => S.home.games.alias.name;
  setLanguage('en');
  eq([getLanguage(), S.common.exit], ['en', 'Exit'], 'english');
  setLanguage('es');
  eq([getLanguage(), S.common.exit], ['es', 'Salir'], 'spanish');
  setLanguage('xx');
  eq([getLanguage(), alias()], ['he', 'אליאב'], 'unknown -> hebrew');
});
