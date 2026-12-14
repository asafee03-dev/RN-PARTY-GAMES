// Draw sheet geometry: 3:4 portrait grid, same on every screen size
const path = require('path');
const { test, eq, ROOT } = require('./run.cjs');
const { GRID, GRID_HEIGHT, sheetHeight, toGridPoint } = require(path.join(ROOT, 'src/components/draw/sheet.js'));

test('draw sheet: 3:4 portrait grid', () => {
  eq([GRID, GRID_HEIGHT], [1000, 1333], 'grid');
  eq(sheetHeight(300), 400, 'height for 300px');
});

test('draw sheet: the same spot maps to the same grid point on any screen size', () => {
  eq(toGridPoint(150, 200, 300), toGridPoint(450, 600, 900), 'scales with width');
  eq(toGridPoint(150, 200, 300), { x: 500, y: 667 }, 'middle of the sheet');
  eq(toGridPoint(300, 400, 300), { x: 1000, y: 1333 }, 'bottom corner');
});

test('draw sheet: touches outside the sheet are clamped to its edges', () => {
  eq(toGridPoint(-20, 999, 300), { x: 0, y: 1333 }, 'clamped');
});

test('draw sheet: the drawer shape is kept in range and fills the space', () => {
  const { clampAspect, fitSheet, gridHeight, MIN_ASPECT, MAX_ASPECT } = require(path.join(ROOT, 'src/components/draw/sheet.js'));
  eq(clampAspect(0.5), MIN_ASPECT, 'not wider than square');
  eq(clampAspect(3), MAX_ASPECT, 'not taller than the max');
  eq(clampAspect(NaN), 4 / 3, 'bad value -> default');
  const a = clampAspect(560 / 460);
  const w = fitSheet(460, 560, a);
  eq(w, 460, 'full width');
  eq(Math.round(w * a) <= 560, true, 'fits the height');
  eq(gridHeight(1.2), 1200, 'grid height for the shape');
  eq(toGridPoint(460, 552, 460, 1.2), { x: 1000, y: 1200 }, 'corner of a 1.2 sheet');
});

test('draw sheet: the stored shape counts only for its own turn', () => {
  const { turnAspect } = require(path.join(ROOT, 'src/components/draw/sheet.js'));
  eq(turnAspect({ turn_start_time: 5, sheet_shape: { turn: 5, aspect: 1.2 } }), 1.2, 'this turn');
  eq(turnAspect({ turn_start_time: 6, sheet_shape: { turn: 5, aspect: 1.2 } }), 4 / 3, 'leftover from another turn');
  eq(turnAspect({ turn_start_time: 6 }), 4 / 3, 'not set (older app)');
});
