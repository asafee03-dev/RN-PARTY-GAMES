#!/usr/bin/env node
/**
 * Read-only export of the Hebrew content lists (WordCard, DrawWord,
 * SpyLocation, FrequencyTopic) through the public Firestore REST API (these
 * collections are world-readable). Writes content-translations/he/<name>.json.
 * Cost: one billed read per doc.
 */
const fs = require('fs');
const path = require('path');
const KEY = 'AIzaSyBxWdCNo8RV0nNT9iGaUR3DswYZ1nbcA34';
const BASE = 'https://firestore.googleapis.com/v1/projects/party-games-c1025/databases/default/documents';
const val = (v) => {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, val(x)]));
  return undefined;
};
(async () => {
  const out = path.join(__dirname, '..', 'content-translations', 'he');
  fs.mkdirSync(out, { recursive: true });
  for (const name of process.argv.slice(2).length ? process.argv.slice(2) : ['WordCard', 'DrawWord', 'SpyLocation', 'FrequencyTopic']) {
    const docs = [];
    let token = '';
    do {
      const res = await fetch(`${BASE}/${name}?pageSize=300&key=${KEY}${token ? `&pageToken=${token}` : ''}`);
      if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`);
      const json = await res.json();
      (json.documents || []).forEach((d) => docs.push({ id: d.name.split('/').pop(), ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, val(v)])) }));
      token = json.nextPageToken || '';
    } while (token);
    fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(docs, null, 1));
    console.log(`✅ ${name}: ${docs.length} docs`);
  }
})().catch((e) => { console.error('⚠️', e.message); process.exit(1); });
