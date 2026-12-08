#!/usr/bin/env node
/**
 * Builds the English and Spanish content lists from the reviewed files in
 * content-translations/ into content-translations/out/<Collection>_<lang>.json
 * (and the Hebrew DrawWord changes into out/DrawWord_he_changes.json).
 * Offline: no Firestore access. Upload with scripts/upload-translated-content.cjs.
 *
 *   node scripts/build-translated-content.cjs [--draw-review]
 *     --draw-review  apply DrawWord.review.tsv (removals) and
 *                    DrawWord.additions.tsv (new words), after approval
 */
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'content-translations');
const OUT = path.join(DIR, 'out');
const applyDrawReview = process.argv.includes('--draw-review');

const tsv = (file) => fs.readFileSync(path.join(DIR, file), 'utf8').split(/\r?\n/)
  .filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.split('\t').map((c) => c.trim()));
const SKIP = '-';
const norm = (s) => s.toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim();
const unique = (items, key) => {
  const seen = new Set();
  return items.filter((x) => { const k = norm(key(x)); if (seen.has(k)) return false; seen.add(k); return true; });
};
const write = (name, docs) => {
  fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(docs, null, 1));
  console.log(`✅ ${name}: ${docs.length}`);
};
fs.mkdirSync(OUT, { recursive: true });

// Alias / Codenames / Spy word mode
const words = tsv('WordCard.tsv').filter((r) => r[1] !== SKIP);
const extra = tsv('WordCard.additions.tsv');
for (const [i, lang] of [[1, 'en'], [2, 'es']]) {
  write(`WordCard_${lang}`, unique([...words.map((r) => r[i]), ...extra.map((r) => r[i - 1])], (w) => w).map((word) => ({ word })));
}

// Draw
const removals = applyDrawReview ? new Set(tsv('DrawWord.review.tsv').map((r) => r[0])) : new Set();
const drawAdd = applyDrawReview ? tsv('DrawWord.additions.tsv') : [];
const draw = tsv('DrawWord.tsv').filter((r) => r[1] !== SKIP && !removals.has(r[0]));
for (const [i, lang] of [[1, 'en'], [2, 'es']]) {
  write(`DrawWord_${lang}`, unique([...draw.map((r) => r[i]), ...drawAdd.map((r) => r[i])], (w) => w).map((word) => ({ word })));
}
if (applyDrawReview) {
  fs.writeFileSync(path.join(OUT, 'DrawWord_he_changes.json'), JSON.stringify({ remove: [...removals], add: drawAdd.map((r) => r[0]) }, null, 1));
  console.log(`✅ DrawWord (Hebrew): remove ${removals.size}, add ${drawAdd.length}`);
}

// Spy locations: { location, roles }
const spy = JSON.parse(fs.readFileSync(path.join(DIR, 'SpyLocation.json'), 'utf8'));
for (const lang of ['en', 'es']) {
  write(`SpyLocation_${lang}`, spy.map((l) => ({ location: l[lang][0], roles: l[lang].slice(1) })));
}

// Frequency topics: { left, right }
const topics = tsv('FrequencyTopic.tsv').filter((r) => r[1] !== SKIP);
write('FrequencyTopic_en', topics.map((r) => ({ left: r[1], right: r[2] })));
write('FrequencyTopic_es', topics.map((r) => ({ left: r[3], right: r[4] })));
