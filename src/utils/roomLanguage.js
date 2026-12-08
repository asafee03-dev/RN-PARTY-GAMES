import { Alert, Platform } from 'react-native';
import { FieldPath, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { S, getLanguage } from '../strings';
import { needsLanguageUpdate } from './roomLanguageCore';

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

/**
 * The host's alert when someone uses a different language. On web,
 * react-native-web's Alert.alert does nothing, so use the browser dialog.
 */
export function alertLanguageMismatch(names) {
  console.warn('⚠️ [LANG] Start blocked, different language:', names.join(', '));
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(`${S.language.mismatchTitle}

${S.language.mismatch(names)}`);
    return;
  }
  Alert.alert(S.language.mismatchTitle, S.language.mismatch(names));
}
