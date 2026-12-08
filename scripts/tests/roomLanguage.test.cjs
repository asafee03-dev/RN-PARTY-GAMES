// Room language rule: everyone must use the room's (host's) language
const path = require('path');
const { test, assert, eq, ROOT } = require('./run.cjs');
const { findLanguageMismatch, needsLanguageUpdate, roomLanguage } = require(path.join(ROOT, 'src/utils/roomLanguageCore.js'));

test('room language: all players in the room language -> no mismatch', () => {
  const room = { language: 'en', player_languages: { Dana: 'en', Avi: 'en' } };
  eq(findLanguageMismatch(room, ['Dana', 'Avi']), [], 'none');
});

test('room language: lists the players using another language', () => {
  const room = { language: 'en', player_languages: { Dana: 'en', Avi: 'es', Noa: 'he' } };
  eq(findLanguageMismatch(room, ['Dana', 'Avi', 'Noa', 'Avi']), ['Avi', 'Noa'], 'mismatched, no duplicates');
});

test('room language: old rooms and old app versions count as Hebrew', () => {
  eq(roomLanguage({}), 'he', 'old room is hebrew');
  eq(findLanguageMismatch({}, ['Dana', 'Avi']), [], 'old room, old players: fine');
  eq(findLanguageMismatch({ language: 'en', player_languages: { Dana: 'en' } }, ['Dana', 'Old']), ['Old'], 'old client in english room');
  eq(findLanguageMismatch({ player_languages: { Dana: 'es' } }, ['Dana']), ['Dana'], 'spanish player in old hebrew room');
});

test('room language: write only when the stored language is missing or different', () => {
  const room = { player_languages: { Dana: 'en' } };
  assert(!needsLanguageUpdate(room, 'Dana', 'en'), 'same -> no write');
  assert(needsLanguageUpdate(room, 'Dana', 'es'), 'changed -> write');
  assert(needsLanguageUpdate(room, 'Avi', 'he'), 'missing -> write (even hebrew)');
  assert(!needsLanguageUpdate(null, 'Avi', 'he'), 'no room yet -> no write');
});

// Hebrew rooms (and rooms from older app versions) must always read the Hebrew lists
const { contentCollectionFor } = require(path.join(ROOT, 'src/utils/contentCacheCore.js'));
test('room language: Hebrew and legacy rooms read the base (Hebrew) collections', () => {
  for (const name of ['WordCard', 'DrawWord', 'SpyLocation', 'FrequencyTopic']) {
    eq(contentCollectionFor(name, roomLanguage({ language: 'he' })), name, `${name} he`);
    eq(contentCollectionFor(name, roomLanguage({})), name, `${name} legacy room`);
    eq(contentCollectionFor(name, roomLanguage(undefined)), name, `${name} no room`);
    eq(contentCollectionFor(name, roomLanguage({ language: 'en' })), `${name}_en`, `${name} en`);
    eq(contentCollectionFor(name, roomLanguage({ language: 'es' })), `${name}_es`, `${name} es`);
  }
});
