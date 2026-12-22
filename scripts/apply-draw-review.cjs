#!/usr/bin/env node
/**
 * Applies a DrawWord review (content-translations/out/DrawWord_he_review.json:
 * { he|en|es: { delete: [word], rename: { old: new } } }) to DrawWord,
 * DrawWord_en and DrawWord_es, then bumps each <Collection>/_meta.version so
 * devices refresh their cached lists.
 * Deletes every doc with a listed word; renames update the doc's `word` in place.
 * A rename whose new word already exists is reported and skipped (no duplicates).
 *
 *   node scripts/apply-draw-review.cjs <service-account.json>            # dry run
 *   node scripts/apply-draw-review.cjs <service-account.json> --write    # apply
 */
const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');

const args = process.argv.slice(2);
const keyPath = args.find((a) => !a.startsWith('--'));
if (!keyPath) {
  console.error('⚠️ Usage: node scripts/apply-draw-review.cjs <service-account.json> [--write]');
  process.exit(1);
}
const write = args.includes('--write');
const reviewFile = path.join(__dirname, '..', 'content-translations', 'out', 'DrawWord_he_review.json');
const review = JSON.parse(fs.readFileSync(reviewFile, 'utf8'));

admin.initializeApp({ credential: admin.credential.cert(require(path.resolve(keyPath))) });
const db = getFirestore(admin.app(), 'default'); // named database "default", like src/firebase.js

const COLLECTIONS = { he: 'DrawWord', en: 'DrawWord_en', es: 'DrawWord_es' };

async function apply(name, review) {
  const coll = db.collection(name);
  const snap = await coll.get();
  let version = 0;
  const byWord = new Map();
  snap.forEach((d) => {
    if (d.id === '_meta') { version = Number(d.data().version) || 0; return; }
    const w = String(d.data().word || '').trim();
    if (!byWord.has(w)) byWord.set(w, []);
    byWord.get(w).push(d.ref);
  });
  const total = [...byWord.values()].reduce((n, refs) => n + refs.length, 0);

  const deletes = [];
  const missing = [];
  review.delete.forEach((w) => {
    const refs = byWord.get(w);
    if (refs) deletes.push(...refs.map((ref) => ({ ref, w }))); else missing.push(w);
  });

  const renames = [];
  const conflicts = [];
  const newWords = new Set();
  Object.entries(review.rename).forEach(([from, to]) => {
    const refs = byWord.get(from);
    if (!refs) { missing.push(from); return; }
    if ((byWord.has(to) && !review.delete.includes(to)) || newWords.has(to)) { conflicts.push(`${from} ← ${to}`); return; }
    newWords.add(to);
    refs.forEach((ref, i) => {
      if (i === 0) renames.push({ ref, from, to });
      else deletes.push({ ref, w: from }); // extra copies of the old word
    });
  });

  console.log(`\n🔗 ${name}: ${total} words now`);
  console.log(`🔗 Delete ${deletes.length} docs, rename ${renames.length}`);
  renames.forEach((r) => console.log(`   ${r.from} → ${r.to}`));
  if (missing.length) console.log(`⚠️ Not found (skipped): ${missing.join(', ')}`);
  if (conflicts.length) console.log(`⚠️ New word already exists, rename skipped: ${conflicts.join(', ')}`);
  console.log(`🔗 After: ${total - deletes.length} words`);
  if (!write) return;

  const ops = [
    ...deletes.map(({ ref }) => (b) => b.delete(ref)),
    ...renames.map(({ ref, to }) => (b) => b.update(ref, { word: to })),
  ];
  for (let i = 0; i < ops.length; i += 400) {
    const batch = db.batch();
    ops.slice(i, i + 400).forEach((op) => op(batch));
    await batch.commit();
  }
  await coll.doc('_meta').set({ version: version + 1 });
  console.log(`✅ ${name}: done, _meta version ${version + 1}`);
}

(async () => {
  for (const [lang, name] of Object.entries(COLLECTIONS)) if (review[lang]) await apply(name, review[lang]);
  if (!write) console.log('\n🚀 Dry run only. Add --write to apply.');
})().catch((e) => { console.error('⚠️', e.message); process.exit(1); });
