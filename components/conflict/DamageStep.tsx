import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import { DAMAGE_TYPES, DamageType } from '@/lib/conflict';
import { StepProps, stepStyles } from './shared';

const ICONS: Record<DamageType, keyof typeof Ionicons.glyphMap> = {
  human: 'medkit-outline',
  livestock: 'paw-outline',
  crops: 'leaf-outline',
  property: 'home-outline',
  other: 'ellipsis-horizontal-circle-outline',
};

export default function DamageStep({ draft, update, problem }: StepProps) {
  const { t } = useTranslation();
  const error = problem('damage');

  const toggle = (type: DamageType) =>
    update({
      damage: draft.damage.includes(type)
        ? draft.damage.filter((d) => d !== type)
        : DAMAGE_TYPES.filter((d) => d === type || draft.damage.includes(d)),
    });

  return (
    <View style={stepStyles.body}>
      <Text style={styles.title}>{t('conflict.damage.title')}</Text>
      <View
        style={styles.cards}
        accessibilityLabel={t('conflict.damage.title')}
      >
        {DAMAGE_TYPES.map((type) => {
          const checked = draft.damage.includes(type);
          return (
            <Pressable
              key={type}
              accessibilityRole="checkbox"
              accessibilityLabel={t(`conflict.damage.${type}`)}
              aria-checked={checked}
              onPress={() => toggle(type)}
              style={({ pressed }) => [
                styles.card,
                checked && styles.cardChecked,
                pressed && !checked && styles.cardPressed,
              ]}
            >
              <View style={[styles.icon, checked && styles.iconChecked]}>
                <Ionicons
                  name={ICONS[type]}
                  size={22}
                  color={checked ? Colors.onDark : Colors.primary}
                />
              </View>
              <Text style={styles.cardText}>
                {t(`conflict.damage.${type}`)}
              </Text>
              <Ionicons
                name={checked ? 'checkbox' : 'square-outline'}
                size={24}
                color={checked ? Colors.primary : Colors.muted}
              />
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
    marginBottom: 12,
  },
  cards: { gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.surface,
  },
  cardChecked: {
    borderColor: Colors.primary,
    borderWidth: 2,
    backgroundColor: Colors.primarySoft,
  },
  cardPressed: { backgroundColor: Colors.primarySoft },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  iconChecked: { backgroundColor: Colors.primary },
  cardText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.error,
    marginTop: 10,
  },
});
