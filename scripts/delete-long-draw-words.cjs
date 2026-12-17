#!/usr/bin/env node
/**
 * Deletes DrawWord docs whose word has 3 or more words (e.g. "כלב רודף אחרי חתול")
 * and bumps DrawWord/_meta.version so devices refresh their cached list.
 * One- and two-word items are kept.
 *
 *   npm install --no-save firebase-admin@13
 *   node scripts/delete-long-draw-words.cjs path/to/service-account.json           # dry run
 *   node scripts/delete-long-draw-words.cjs path/to/service-account.json --write   # deletes
 */
const path = require('path');
const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');

const [keyPath, flag] = process.argv.slice(2);
if (!keyPath) {
  console.error('⚠️ Usage: node scripts/delete-long-draw-words.cjs <service-account.json> [--write]');
  process.exit(1);
}
const write = flag === '--write';
const MIN_WORDS = 3;

admin.initializeApp({ credential: admin.credential.cert(require(path.resolve(keyPath))) });
const db = getFirestore(admin.app(), 'default'); // named database "default", like src/firebase.js

(async () => {
  const snap = await db.collection('DrawWord').get();
  let version = 0;
  const toDelete = [];
  snap.forEach((d) => {
    if (d.id === '_meta') { version = Number(d.data().version) || 0; return; }
    const w = typeof d.data().word === 'string' ? d.data().word.trim() : '';
    if (w.split(/\s+/).length >= MIN_WORDS) toDelete.push({ ref: d.ref, word: w });
  });
  console.log(`🔗 DrawWord: ${snap.size} docs, ${toDelete.length} with ${MIN_WORDS}+ words:`);
  toDelete.forEach((d) => console.log(`   - ${d.word}`));
  if (!write) { console.log('🚀 Dry run only. Add --write to delete.'); return; }
  for (let i = 0; i < toDelete.length; i += 400) {
    const batch = db.batch();
    toDelete.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  await db.collection('DrawWord').doc('_meta').set({ version: version + 1 });
  const count = (await db.collection('DrawWord').count().get()).data().count;
  console.log(`✅ Deleted ${toDelete.length}, _meta version ${version + 1}, ${count} docs left (incl. _meta)`);
})().catch((e) => { console.error('⚠️', e.message); process.exit(1); });
