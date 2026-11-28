import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import type { Badge, BadgeKey } from '@/lib/achievements';
import { BADGE_ICONS, badgeText } from './labels';
import Meter from './Meter';

/** Every badge, earned or not, and how to earn the rest. */
export function BadgeGrid({ badges }: { badges: Badge[] }) {
  const { t } = useTranslation();
  return (
    <View style={styles.grid}>
      {badges.map((badge) => {
        const { name, how } = badgeText(t, badge.key);
        const progress = !badge.earned ? badge.progress : null;
        const progressText = progress
          ? t('achievements.progress', {
              have: progress.have,
              need: progress.need,
            })
          : '';
        const label = badge.earned
          ? `${name}: ${t('achievements.earned')}`
          : `${name}: ${t('achievements.notYet')}. ${how}${
              progressText ? ` ${progressText}` : ''
            }`;
        return (
          <View
            key={badge.key}
            style={[styles.tile, badge.earned && styles.tileEarned]}
            accessible
            accessibilityLabel={label}
          >
            <View style={[styles.icon, badge.earned && styles.iconEarned]}>
              <Ionicons
                name={BADGE_ICONS[badge.key]}
                size={26}
                color={badge.earned ? Colors.primary : Colors.muted}
              />
            </View>
            <Text style={styles.name}>{name}</Text>
            {badge.earned ? (
              <View style={styles.earnedRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={Colors.success}
                />
                <Text style={styles.earned}>{t('achievements.earned')}</Text>
              </View>
            ) : (
              <Text style={styles.how}>{how}</Text>
            )}
            {progress ? (
              <View style={styles.progress}>
                <Meter have={progress.have} need={progress.need} />
                <Text style={styles.progressText}>{progressText}</Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** The badges someone earned, as small labels on their public profile. */
export function EarnedBadges({ badges }: { badges: BadgeKey[] }) {
  const { t } = useTranslation();
  return (
    <View style={styles.chips}>
      {badges.map((key) => (
        <View key={key} style={styles.chip}>
          <Ionicons name={BADGE_ICONS[key]} size={16} color={Colors.primary} />
          <Text style={styles.chipText}>{badgeText(t, key).name}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
    minWidth: 0,
    padding: 12,
    gap: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
  },
  tileEarned: {
    borderColor: Colors.primaryLine,
    backgroundColor: Colors.primarySoft,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.ground,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  iconEarned: {
    backgroundColor: Colors.primaryTint,
    borderColor: Colors.primaryLine,
  },
  name: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 21,
    color: Colors.ink,
  },
  earnedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  earned: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.success,
  },
  how: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
  progress: { gap: 4, marginTop: 2 },
  progressText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.muted,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSoft,
  },
});
