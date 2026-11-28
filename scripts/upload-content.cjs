#!/usr/bin/env node
/**
 * Adds the reviewed content in content-additions/new-content.json to Firestore
 * (WordCard, DrawWord, FrequencyTopic) and sets <Collection>/_meta { version }
 * so devices refresh their cached lists. Only adds new docs; never edits or
 * deletes existing ones. Skips anything already in the collection.
 *
 * Run on your own computer (admin access bypasses the security rules):
 *   npm install --no-save firebase-admin
 *   node scripts/upload-content.cjs path/to/service-account.json         # dry run
 *   node scripts/upload-content.cjs path/to/service-account.json --write # writes
 *
 * The service-account key comes from Firebase console > Project settings >
 * Service accounts > Generate new private key. Keep it out of the repo.
 */
const path = require('path');
const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');

const [keyPath, flag] = process.argv.slice(2);
if (!keyPath) {
  console.error('⚠️ Usage: node scripts/upload-content.cjs <service-account.json> [--write]');
  process.exit(1);
}
const write = flag === '--write';

admin.initializeApp({ credential: admin.credential.cert(require(path.resolve(keyPath))) });
const db = getFirestore(admin.app(), 'default'); // named database "default", like src/firebase.js

const data = require('../content-additions/new-content.json');
const norm = (s) => String(s ?? '').replace(/[\s\-״"׳'`]+/g, '').replace(/יי/g, 'י').replace(/וו/g, 'ו');
const keyOf = (coll, d) => (coll === 'FrequencyTopic' ? `${norm(d.left)}|${norm(d.right)}` : norm(d.word));

(async () => {
  for (const [coll, items] of Object.entries(data)) {
    const docs = items.map((w) => (typeof w === 'string' ? { word: w } : w));
    const snap = await db.collection(coll).get();
    const existing = new Set();
    let version = 0;
    snap.forEach((d) => {
      if (d.id === '_meta') { version = Number(d.data().version) || 0; return; }
      existing.add(keyOf(coll, d.data()));
      if (coll === 'FrequencyTopic') existing.add(`${norm(d.data().right)}|${norm(d.data().left)}`);
    });
    const toAdd = docs.filter((d) => !existing.has(keyOf(coll, d)));
    console.log(`🔗 ${coll}: ${snap.size} docs now, ${toAdd.length} to add (${docs.length - toAdd.length} already there)`);
    if (!write) continue;
    for (let i = 0; i < toAdd.length; i += 400) {
      const batch = db.batch();
      toAdd.slice(i, i + 400).forEach((d) => batch.create(db.collection(coll).doc(), d));
      await batch.commit();
    }
    await db.collection(coll).doc('_meta').set({ version: version + 1 });
    const count = (await db.collection(coll).count().get()).data().count;
    console.log(`✅ ${coll}: added ${toAdd.length}, _meta version ${version + 1}, ${count} docs total (incl. _meta)`);
  }
  if (!write) console.log('🚀 Dry run only. Add --write to upload.');
})().catch((e) => { console.error('⚠️', e.message); process.exit(1); });
