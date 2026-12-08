import { Alert, Platform } from 'react-native';
import { FieldPath, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { LANGUAGE_NAMES, S, getLanguage } from '../strings';
import { needsLanguageUpdate, roomLanguage } from './roomLanguageCore';

export { findLanguageMismatch, playerLanguage, roomLanguage } from './roomLanguageCore';

/**
 * Record this player's app language in the room (`player_languages.<name>`),
 * only when it isn't stored yet or changed - one small write per player.
 * Field path with FieldPath so names with dots or spaces are safe.
 */
const sent = new Set(); // writes already sent this session (snapshots repeat often)

export async function registerPlayerLanguage(collectionName, roomId, room, name) {
  const lang = getLanguage();
  if (!roomId || !needsLanguageUpdate(room, name, lang)) return;
  const key = `${collectionName}/${roomId}/${name}/${lang}`;
  if (sent.has(key)) return;
  sent.add(key);
  try {
    await updateDoc(doc(db, collectionName, roomId), new FieldPath('player_languages', name), lang);
    console.log(`✅ [LANG] ${name} uses ${lang} in ${collectionName}/${roomId}`);
  } catch (error) {
    sent.delete(key); // try again on the next snapshot
    console.warn('⚠️ [LANG] Could not save the player language:', error?.message || error);
  }
}

const showAlert = (title, message) => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(`${title}

${message}`);
    return;
  }
  Alert.alert(title, message);
};

/**
 * Checked when entering a room: a player can only join a room in their app
 * language. Otherwise shows an error (in the player's language, naming the
 * room's language) and returns false; the caller then leaves the room screen.
 */
export function canEnterRoomLanguage(room) {
  const lang = roomLanguage(room);
  if (lang === getLanguage()) return true;
  console.warn(`⚠️ [LANG] Room is in ${lang}, app is in ${getLanguage()} - not joining`);
  const name = LANGUAGE_NAMES[lang] || lang;
  showAlert(S.language.roomMismatchTitle, S.language.roomMismatch(name));
  return false;
}

/**
 * The host's alert when someone uses a different language (fallback for
 * players on older app versions, who aren't checked when they join). On web,
 * react-native-web's Alert.alert does nothing, so use the browser dialog.
 */
export function alertLanguageMismatch(names) {
  console.warn('⚠️ [LANG] Start blocked, different language:', names.join(', '));
  showAlert(S.language.mismatchTitle, S.language.mismatch(names));
}
