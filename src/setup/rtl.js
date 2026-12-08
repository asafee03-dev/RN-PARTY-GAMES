import React from 'react';
import { I18nManager, Platform } from 'react-native';
import { reloadAppAsync } from 'expo';
import { getLanguage, isRTLLanguage } from '../strings';

/**
 * Layout direction follows the app language: Hebrew is right-to-left,
 * English and Spanish are left-to-right.
 *
 * Native: I18nManager.forceRTL is persisted by the OS but only applies to a
 * fresh JS instance, so when the stored direction is wrong we reload once.
 * Web: set dir/lang on <html> (flex rows, text, inputs follow it) - see also
 * <RTLRoot> below for styles.
 *
 * Returns true when a reload was started (render nothing until it happens).
 */
export function applyDirection(lang) {
  const rtl = isRTLLanguage(lang);

  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = lang;
    }
    return false;
  }

  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  if (I18nManager.isRTL === rtl) return false;
  reloadApp(rtl ? 'Enable RTL layout' : 'Enable LTR layout');
  return true;
}

/** Restart the JS app (native) or reload the page (web). */
export function reloadApp(reason) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.location.reload();
    return;
  }
  reloadAppAsync(reason).catch((error) => {
    // If reload isn't available, the change takes effect on the next app start
    console.warn('⚠️ Could not reload the app:', error?.message || error);
  });
}

/**
 * Web only: react-native-web resolves start/end (and swaps left/right, like
 * native RN does in RTL) in StyleSheet styles from its own locale context,
 * which defaults to LTR regardless of <html dir>. Its provider is internal,
 * so it's loaded defensively; if a future version moves it, we fall back to
 * rendering children unchanged.
 */
let WebLocaleProvider = null;
if (Platform.OS === 'web') {
  try {
    WebLocaleProvider = require('react-native-web/dist/modules/useLocale').LocaleProvider;
  } catch {
    console.warn('⚠️ react-native-web LocaleProvider not found; RTL styles on web may be off');
  }
}

export function RTLRoot({ children }) {
  if (WebLocaleProvider) {
    const lang = getLanguage();
    return (
      <WebLocaleProvider direction={isRTLLanguage(lang) ? 'rtl' : 'ltr'} locale={lang}>
        {children}
      </WebLocaleProvider>
    );
  }
  return children;
}
