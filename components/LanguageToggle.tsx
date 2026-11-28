import React from 'react';
import { View, Text, Pressable, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import { LANGUAGES, LANGUAGE_NAMES, setLanguage } from '@/i18n';

interface LanguageToggleProps {
  /** `dark` for use on the green header backgrounds. */
  tone?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
}

export default function LanguageToggle({ tone = 'light', style }: LanguageToggleProps) {
  const { t, i18n } = useTranslation();
  const dark = tone === 'dark';

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('language.label')}
      style={[styles.group, dark ? styles.groupDark : styles.groupLight, style]}
    >
      {LANGUAGES.map((lang) => {
        const selected = i18n.resolvedLanguage === lang;
        return (
          <Pressable
            key={lang}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLanguage={lang}
            onPress={() => setLanguage(lang)}
            style={[
              styles.option,
              selected && (dark ? styles.selectedDark : styles.selectedLight),
            ]}
          >
            <Text
              style={[
                styles.label,
                { color: dark ? Colors.onDark : Colors.inkSoft },
                selected && (dark ? styles.labelSelectedDark : styles.labelSelectedLight),
              ]}
            >
              {LANGUAGE_NAMES[lang]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  groupLight: {
    backgroundColor: Colors.ground,
    borderColor: Colors.lineStrong,
  },
  groupDark: {
    borderColor: Colors.primaryLine,
  },
  option: {
    flex: 1,
    minHeight: 44,
    minWidth: 88,
    paddingHorizontal: 14,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedLight: {
    backgroundColor: Colors.primary,
  },
  selectedDark: {
    backgroundColor: Colors.surface,
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
  },
  labelSelectedLight: {
    fontFamily: Fonts.semibold,
    color: Colors.onDark,
  },
  labelSelectedDark: {
    fontFamily: Fonts.semibold,
    color: Colors.primaryDark,
  },
});
