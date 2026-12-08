#!/usr/bin/env node
/**
 * Uploads content-translations/out/*.json (built by
 * build-translated-content.cjs) to Firestore as new collections
 * (WordCard_en, DrawWord_es, ...), each with a _meta { version } doc so
 * devices refresh their cached lists. A collection that already has docs is
 * skipped unless --replace (then its old docs are deleted first).
 * With out/DrawWord_he_changes.json present, --he-draw also applies the
 * approved Hebrew DrawWord removals/additions.
 *
 * Run on your own computer (admin access bypasses the security rules):
 *   npm install --no-save firebase-admin
 *   node scripts/upload-translated-content.cjs <service-account.json>            # dry run
 *   node scripts/upload-translated-content.cjs <service-account.json> --write    # upload
 * Options: --replace, --he-draw
 *
 * The key comes from Firebase console > Project settings > Service accounts >
 * Generate new private key. Keep it out of the repo.
 */
const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');

const args = process.argv.slice(2);
const keyPath = args.find((a) => !a.startsWith('--'));
if (!keyPath) {
  console.error('⚠️ Usage: node scripts/upload-translated-content.cjs <service-account.json> [--write] [--replace] [--he-draw]');
  process.exit(1);
}
const write = args.includes('--write');
const replace = args.includes('--replace');
const heDraw = args.includes('--he-draw');

admin.initializeApp({ credential: admin.credential.cert(require(path.resolve(keyPath))) });
const db = getFirestore(admin.app(), 'default'); // named database "default", like src/firebase.js
const OUT = path.join(__dirname, '..', 'content-translations', 'out');

const inBatches = async (items, fn) => {
  for (let i = 0; i < items.length; i += 400) {
    const batch = db.batch();
    items.slice(i, i + 400).forEach((x) => fn(batch, x));
    await batch.commit();
  }
};

async function uploadCollection(name, docs) {
  const coll = db.collection(name);
  const existing = await coll.select().get();
  if (!existing.empty && !replace) {
    console.log(`⚠️ ${name}: already has ${existing.size} docs - skipped (use --replace)`);
    return;
  }
  console.log(`🔗 ${name}: ${docs.length} docs to upload${existing.empty ? '' : `, replacing ${existing.size}`}`);
  if (!write) return;
  let version = 0;
  if (!existing.empty) {
    const meta = await coll.doc('_meta').get();
    version = meta.exists ? Number(meta.data().version) || 0 : 0;
    await inBatches(existing.docs, (b, d) => b.delete(d.ref));
  }
  await inBatches(docs, (b, d) => b.create(coll.doc(), d));
  await coll.doc('_meta').set({ version: version + 1 });
  console.log(`✅ ${name}: uploaded ${docs.length}, _meta version ${version + 1}`);
}

async function applyHebrewDraw() {
  const file = path.join(OUT, 'DrawWord_he_changes.json');
  if (!fs.existsSync(file)) {
    console.log('⚠️ No DrawWord_he_changes.json - build with --draw-review first');
    return;
  }
  const { remove, add } = JSON.parse(fs.readFileSync(file, 'utf8'));
  const coll = db.collection('DrawWord');
  const snap = await coll.get();
  const removeSet = new Set(remove);
  const have = new Set();
  const toDelete = [];
  let version = 0;
  snap.forEach((d) => {
    if (d.id === '_meta') { version = Number(d.data().version) || 0; return; }
    const w = String(d.data().word || '').trim();
    if (removeSet.has(w)) toDelete.push(d.ref); else have.add(w);
  });
  const toAdd = add.filter((w) => !have.has(w));
  console.log(`🔗 DrawWord (Hebrew): delete ${toDelete.length}, add ${toAdd.length}`);
  if (!write) return;
  await inBatches(toDelete, (b, ref) => b.delete(ref));
  await inBatches(toAdd, (b, word) => b.create(coll.doc(), { word }));
  await coll.doc('_meta').set({ version: version + 1 });
  console.log(`✅ DrawWord (Hebrew): done, _meta version ${version + 1}`);
}

(async () => {
  const files = fs.readdirSync(OUT).filter((f) => /^[A-Za-z]+_(en|es)\.json$/.test(f)).sort();
  for (const f of files) await uploadCollection(f.replace('.json', ''), JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')));
  if (heDraw) await applyHebrewDraw();
  if (!write) console.log('🚀 Dry run only. Add --write to upload.');
})().catch((e) => { console.error('⚠️', e.message); process.exit(1); });
