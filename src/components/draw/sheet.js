/**
 * Drawing sheet geometry, shared by every device (pure, no React).
 *
 * The sheet is a portrait rectangle GRID units wide. Its shape (aspect =
 * height / width) is 3:4 by default; the drawer's sheet takes the shape of the
 * free space on the drawer's screen (between MIN_ASPECT and MAX_ASPECT) and
 * stores it in the room for that turn, so every device shows the same sheet.
 * Strokes are stored in grid units: 0..GRID wide and 0..gridHeight(aspect) tall.
 */
export const GRID = 1000;
export const SHEET_ASPECT = 4 / 3; // default height / width
export const GRID_HEIGHT = Math.round(GRID * SHEET_ASPECT);
export const MIN_ASPECT = 1; // square
export const MAX_ASPECT = 1.6;

/** A valid sheet shape (rounded, kept between MIN_ASPECT and MAX_ASPECT). */
export const clampAspect = (aspect) =>
  (Number.isFinite(aspect) && aspect > 0
    ? Math.min(MAX_ASPECT, Math.max(MIN_ASPECT, Math.round(aspect * 1000) / 1000))
    : SHEET_ASPECT);

/**
 * The sheet shape of the room's current turn: `sheet_shape` = { turn, aspect }
 * written by the drawer, valid only for the turn it was written in (older app
 * versions don't write it, so a leftover from another turn is ignored).
 */
export const turnAspect = (room) => {
  const shape = room && room.sheet_shape;
  if (!shape || !room.turn_start_time || shape.turn !== room.turn_start_time) return SHEET_ASPECT;
  return clampAspect(shape.aspect);
};

/** Sheet height in grid units for a sheet shape. */
export const gridHeight = (aspect = SHEET_ASPECT) => Math.round(GRID * aspect);

/** Sheet height in px for a sheet `width` px wide. */
export const sheetHeight = (width, aspect = SHEET_ASPECT) => Math.round(width * aspect);

/** Widest sheet of this shape that fits in a w x h px space. */
export const fitSheet = (areaWidth, areaHeight, aspect = SHEET_ASPECT) =>
  Math.max(0, Math.floor(Math.min(areaWidth, areaHeight / aspect)));

/** Touch position (px inside a sheet `width` px wide) -> grid units, clamped to the sheet. */
export const toGridPoint = (locationX, locationY, width, aspect = SHEET_ASPECT) => {
  const scale = GRID / (width || 1); // same scale on both axes
  const clamp = (v, max) => Math.max(0, Math.min(max, Math.round(v * scale)));
  return { x: clamp(locationX, GRID), y: clamp(locationY, gridHeight(aspect)) };
};
