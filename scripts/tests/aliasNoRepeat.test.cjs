// Alias: no word twice in the same game
const path = require('path');
const { test, assert, eq, ROOT } = require('./run.cjs');
const { dealGameTurnDeck, wordsShownInTurn, MIN_FRESH_WORDS } = require(path.join(ROOT, 'src/logic/alias.js'));
const L = require(path.join(ROOT, 'src/logic/aliasLocal.js'));

const pool = Array.from({ length: 300 }, (_, i) => `w${i}`);

test('alias: a turn never deals a word already shown this game', () => {
  const used = pool.slice(0, 200);
  const { deck, restarted } = dealGameTurnDeck(pool, used, 200);
  assert(!restarted, 'enough words left');
  eq(deck.length, 100, 'only the 100 unseen words');
  assert(deck.every((w) => !used.includes(w)), 'none of the used words');
  eq(new Set(deck).size, deck.length, 'no duplicates');
});

test('alias: the pool starts over only when almost every word was shown', () => {
  const used = pool.slice(0, pool.length - (MIN_FRESH_WORDS - 1));
  const { deck, restarted } = dealGameTurnDeck(pool, used, 200);
  assert(restarted, 'restarted');
  eq(deck.length, 200, 'full deck again');
});

test('alias: shown words = answered cards + the word on screen at time-up', () => {
  const cards = [{ words: 'a', status: 'correct' }, { words: 'b', status: 'skipped' }, { words: 'c', isLastWord: true }];
  eq(wordsShownInTurn(cards, 'c'), ['a', 'b', 'c'], 'no duplicate of the last word');
  eq(wordsShownInTurn([], 'z'), ['z'], 'time-up word only');
  eq(wordsShownInTurn([{ words: ['old'] }], null), ['old'], 'old array format');
});

test('alias single-phone: finishing a turn remembers its words', () => {
  let g = L.createLocalGame([{ name: 'A', players: ['x'] }, { name: 'B', players: ['y'] }]);
  eq(g.used_words, [], 'new game: empty');
  g = { ...g, show_round_summary: true, used_cards: [{ words: 'a' }, { words: 'b' }], last_word_on_time_up: 'c' };
  g = L.finishRound(g);
  eq(g.used_words, ['a', 'b', 'c'], 'remembered');
});
