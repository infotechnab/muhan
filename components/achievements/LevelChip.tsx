import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts } from '@/constants/Colors';
import type { Level } from '@/lib/achievements';
import { LEVEL_ICONS, levelName } from './labels';

/** A level as a small pill, such as on a public profile. */
export default function LevelChip({ level }: { level: Level }) {
  const { t } = useTranslation();
  const name = levelName(t, level);
  return (
    <View
      style={styles.chip}
      accessible
      accessibilityLabel={`${t('achievements.levelTitle')}: ${name}`}
    >
      <Ionicons name={LEVEL_ICONS[level]} size={16} color={Colors.primary} />
      <Text style={styles.text}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
  },
  text: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.primary,
  },
});
