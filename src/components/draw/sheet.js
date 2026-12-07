/**
 * Drawing sheet geometry, shared by every device (pure, no React).
 *
 * The sheet is a 3:4 portrait rectangle. Strokes are stored in grid units:
 * 0..GRID wide and 0..GRID_HEIGHT tall, the same on every screen size.
 */
export const GRID = 1000;
export const SHEET_ASPECT = 4 / 3; // height / width
export const GRID_HEIGHT = Math.round(GRID * SHEET_ASPECT);

/** Sheet height in px for a sheet `width` px wide. */
export const sheetHeight = (width) => Math.round(width * SHEET_ASPECT);

/** Touch position (px inside a sheet `width` px wide) -> grid units, clamped to the sheet. */
export const toGridPoint = (locationX, locationY, width) => {
  const scale = GRID / (width || 1); // same scale on both axes
  const clamp = (v, max) => Math.max(0, Math.min(max, Math.round(v * scale)));
  return { x: clamp(locationX, GRID), y: clamp(locationY, GRID_HEIGHT) };
};
