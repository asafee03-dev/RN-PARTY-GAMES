// Pure part of resetAd.js (no ads import), so it can be tested in Node.

/**
 * True when this room snapshot carries a "New game" reset this player hasn't
 * seen yet. The first snapshot only records the current value, so joining or
 * rejoining a room that was reset earlier doesn't show an ad.
 * `ref` must start as useRef(undefined).
 */
export const isNewReset = (ref, resetTriggeredAt) => {
  if (ref.current === undefined) {
    ref.current = resetTriggeredAt || null;
    return false;
  }
  if (!resetTriggeredAt || resetTriggeredAt === ref.current) return false;
  ref.current = resetTriggeredAt;
  return true;
};
