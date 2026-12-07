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
