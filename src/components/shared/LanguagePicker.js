import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LANGUAGE_NAMES, LANGUAGE_PICKER_TITLE, LANGUAGES, S, getLanguage } from '../../strings';
import { colors, spacing } from '../../theme';
import { AppText, Button, Dialog, Icon, Screen } from '../../ui';
import { changeLanguage, detectDeviceLanguage } from '../../setup/language';

/** One big button per language, each name written in its own language. */
function LanguageButtons({ highlighted, onSelect, busy }) {
  return (
    <View style={styles.buttons}>
      {LANGUAGES.map((lang) => (
        <Button
          key={lang}
          title={LANGUAGE_NAMES[lang]}
          variant={lang === highlighted ? 'primary' : 'secondary'}
          icon={lang === highlighted ? 'check' : undefined}
          fullWidth
          disabled={busy}
          onPress={() => onSelect(lang)}
        />
      ))}
    </View>
  );
}

/**
 * First launch: full-screen picker shown before the app. The title is in all
 * three languages, and the phone's language is highlighted.
 */
export function FirstLaunchLanguagePicker({ onPick }) {
  const [busy, setBusy] = useState(false);
  const device = detectDeviceLanguage();

  const handleSelect = async (lang) => {
    setBusy(true);
    try {
      await onPick(lang);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen contentStyle={styles.firstLaunch}>
      <Icon name="language" size={48} color={colors.ink} />
      <View style={styles.titles}>
        {LANGUAGE_PICKER_TITLE.map((title) => (
          <AppText key={title} variant="title" align="center">
            {title}
          </AppText>
        ))}
      </View>
      <LanguageButtons highlighted={device} onSelect={handleSelect} busy={busy} />
    </Screen>
  );
}

/** Dialog used by the home-screen button and the settings screen. */
export function LanguageDialog({ visible, onClose }) {
  const [busy, setBusy] = useState(false);
  const current = getLanguage();

  const handleSelect = async (lang) => {
    if (lang === current) {
      onClose();
      return;
    }
    setBusy(true);
    await changeLanguage(lang); // the app restarts
  };

  return (
    <Dialog
      visible={visible}
      title={S.language.title}
      icon="language"
      onRequestClose={onClose}
      dismissOnScrim
      actions={<Button title={S.common.cancel} variant="ghost" onPress={onClose} disabled={busy} fullWidth />}
    >
      <LanguageButtons highlighted={current} onSelect={handleSelect} busy={busy} />
      <AppText variant="caption" align="center" color={colors.inkSoft} style={styles.hint}>
        {S.language.hint}
      </AppText>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  firstLaunch: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  titles: {
    gap: spacing.xs,
  },
  buttons: {
    alignSelf: 'stretch',
    gap: spacing.md,
  },
  hint: {
    marginTop: spacing.md,
  },
});
