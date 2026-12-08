/**
 * Access user-facing strings via `S`, e.g. S.common.exit.
 *
 * Three languages: Hebrew (he), English (en), Spanish (es). Every file has the
 * same shape (checked by scripts/tests/strings.test.cjs). The language is
 * chosen once at startup, before the first render (see src/setup/language.js),
 * and changing it reloads the app. `S` is one stable object whose contents are
 * swapped by setLanguage, so read S.<area>.<key> at render time and never copy
 * parts of it into module-level constants.
 */
import he from './he';
import en from './en';
import es from './es';

export const LANGUAGES = ['he', 'en', 'es'];
export const DEFAULT_LANGUAGE = 'he';
export const STRINGS_BY_LANGUAGE = { he, en, es };

/** Each language's name, written in that language (shown in the language pickers). */
export const LANGUAGE_NAMES = { he: 'עברית', en: 'English', es: 'Español' };

/** Title of the first-launch picker, in all three languages at once. */
export const LANGUAGE_PICKER_TITLE = ['בחרו שפה', 'Choose your language', 'Elige tu idioma'];

export const isRTLLanguage = (lang) => lang === 'he';
export const isSupportedLanguage = (lang) => LANGUAGES.includes(lang);

let current = DEFAULT_LANGUAGE;

export const S = { ...he };

export function setLanguage(lang) {
  current = isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;
  Object.assign(S, STRINGS_BY_LANGUAGE[current]);
}

export const getLanguage = () => current;

export default S;
