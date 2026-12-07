/**
 * Room language rule (pure, no Firestore - unit tested).
 *
 * A room's language is its host's app language, stored as `language` when the
 * room is created. Each player's app language is kept in
 * `player_languages.<name>`. A game starts only when every participant uses
 * the room's language. Rooms and players from app versions before languages
 * existed have no entry: they count as Hebrew.
 */
export const LEGACY_LANGUAGE = 'he';

export const roomLanguage = (room) => room?.language || LEGACY_LANGUAGE;

export const playerLanguage = (room, name) => room?.player_languages?.[name] || LEGACY_LANGUAGE;

/** Names (in order, no duplicates) whose language differs from the room's. */
export function findLanguageMismatch(room, names) {
  const lang = roomLanguage(room);
  const seen = new Set();
  return (names || []).filter((name) => {
    if (!name || seen.has(name)) return false;
    seen.add(name);
    return playerLanguage(room, name) !== lang;
  });
}

/** Does this player's stored language need to be written? */
export const needsLanguageUpdate = (room, name, lang) => !!room && !!name && room.player_languages?.[name] !== lang;
