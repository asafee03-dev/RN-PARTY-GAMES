// "New game" ad: shown once per reset, never for a reset from before joining
const path = require('path');
const { test, assert, ROOT } = require('./run.cjs');
const { isNewReset } = require(path.join(ROOT, 'src/utils/resetAdCore.js'));

test('reset ad: a reset from before joining shows no ad', () => {
  const ref = { current: undefined };
  assert(!isNewReset(ref, 111), 'first snapshot only records');
  assert(!isNewReset(ref, 111), 'same reset again: no ad');
  assert(isNewReset(ref, 222), 'a new reset: ad');
  assert(!isNewReset(ref, 222), 'only once per reset');
});

test('reset ad: a room that was never reset', () => {
  const ref = { current: undefined };
  assert(!isNewReset(ref, undefined), 'first snapshot, no reset');
  assert(!isNewReset(ref, null), 'still nothing');
  assert(isNewReset(ref, 333), 'first reset while in the room: ad');
});
