import React, { useCallback, useEffect, useState } from 'react';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/nav/AppNavigator';
import { iconFont } from './src/ui/Icon';
import { RTLRoot } from './src/setup/rtl';
import { loadStartupLanguage, pickFirstLanguage } from './src/setup/language';
import { FirstLaunchLanguagePicker } from './src/components/shared/LanguagePicker';

// Keep the native splash visible until fonts and the language are ready, so
// text never flashes in the system font or the wrong language first.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    'Rubik-Regular': require('./assets/fonts/Rubik-Regular.ttf'),
    'Rubik-Medium': require('./assets/fonts/Rubik-Medium.ttf'),
    'Rubik-Bold': require('./assets/fonts/Rubik-Bold.ttf'),
    ...iconFont,
  });
  // null while loading; then { needsPick, reloading }
  const [language, setLanguageState] = useState(null);

  useEffect(() => {
    let active = true;
    loadStartupLanguage().then((result) => {
      if (active) setLanguageState(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const fontsReady = fontsLoaded || !!fontError; // On a font error, continue with system fonts rather than hang
  const ready = fontsReady && language && !language.reloading;

  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    if (fontError) console.warn('⚠️ Font loading failed, using system font:', fontError);
    if (ready) hideSplash();
  }, [ready, fontError, hideSplash]);

  const handleFirstPick = useCallback(async (lang) => {
    const reloading = await pickFirstLanguage(lang);
    setLanguageState({ needsPick: false, reloading });
  }, []);

  if (!ready) {
    return null; // Splash screen is still showing (or the app is reloading to flip direction)
  }

  if (language.needsPick) {
    return (
      <SafeAreaProvider>
        <FirstLaunchLanguagePicker onPick={handleFirstPick} />
      </SafeAreaProvider>
    );
  }

  return (
    <RTLRoot>
      <AppNavigator />
    </RTLRoot>
  );
}
