import { DEFAULT_LANGUAGE, LANGUAGES, isSupportedLanguage, setLanguage } from '../strings';
import storage from '../utils/storage';
import { applyDirection, reloadApp } from './rtl';

export const LANGUAGE_KEY = 'appLanguage';

/** The phone's / browser's preferred language if we support it, else null. */
export function detectDeviceLanguage() {
  const candidates = [];
  try {
    if (typeof navigator !== 'undefined') {
      if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages);
      if (navigator.language) candidates.push(navigator.language);
    }
  } catch {}
  try {
    candidates.push(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {}
  for (const tag of candidates) {
    let code = String(tag || '').toLowerCase().split(/[-_]/)[0];
    if (code === 'iw') code = 'he'; // old Java code for Hebrew
    if (LANGUAGES.includes(code)) return code;
  }
  return null;
}

/**
 * Called once at startup, before the first render.
 * - Saved language: use it.
 * - No saved language but a saved nickname: an existing user from before
 *   languages existed - keep Hebrew without asking.
 * - Otherwise: the first-launch picker is needed.
 * Returns { needsPick, reloading }.
 */
export async function loadStartupLanguage() {
  let lang = null;
  try {
    lang = await storage.getItem(LANGUAGE_KEY);
    if (!isSupportedLanguage(lang)) {
      lang = null;
      if (await storage.getItem('playerName')) {
        lang = DEFAULT_LANGUAGE;
        await storage.setItem(LANGUAGE_KEY, lang);
      }
    }
  } catch (e) {
    console.warn('⚠️ Could not read the saved language:', e?.message || e);
    lang = DEFAULT_LANGUAGE;
  }

  if (!lang) return { needsPick: true, reloading: false };
  setLanguage(lang);
  return { needsPick: false, reloading: applyDirection(lang) };
}

/**
 * First-launch choice: save and apply. Returns true if the app is reloading
 * (native, when the direction has to flip); otherwise the caller can render
 * the app right away, which keeps a deep link the user arrived with.
 */
export async function pickFirstLanguage(lang) {
  await storage.setItem(LANGUAGE_KEY, lang);
  setLanguage(lang);
  console.log('✅ Language chosen:', lang);
  return applyDirection(lang);
}

/** Later change (home button / settings): save and restart in the new language. */
export async function changeLanguage(lang) {
  if (!isSupportedLanguage(lang)) return;
  await storage.setItem(LANGUAGE_KEY, lang);
  console.log('🔄 Switching language to', lang);
  setLanguage(lang);
  if (!applyDirection(lang)) reloadApp('Change language');
}
