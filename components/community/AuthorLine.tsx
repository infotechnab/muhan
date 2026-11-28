import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts } from '@/constants/Colors';
import type { Author } from '@/lib/community';

/**
 * Who wrote a post or answer, by their public profile: the name, the role,
 * and a mark when park staff checked them. Opens the profile.
 */
export default function AuthorLine({
  author,
  date,
  link = true,
}: {
  author: Author | null;
  /** Already formatted. */
  date?: string | null;
  link?: boolean;
}) {
  const { t } = useTranslation();
  if (!author) return null;
  const role = author.role ? t(`roles.${author.role}`) : null;
  const label = [
    author.displayName,
    role,
    author.verified ? t('community.checked') : null,
    date,
  ]
    .filter(Boolean)
    .join(', ');

  const content = (
    <>
      <View style={styles.avatar}>
        <Text style={styles.initial}>
          {author.displayName.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.text}>
        <View style={styles.row}>
          <Text style={styles.name} numberOfLines={1}>
            {author.displayName}
          </Text>
          {author.verified ? (
            <Ionicons
              name="shield-checkmark"
              size={15}
              color={Colors.success}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
          ) : null}
        </View>
        <Text style={styles.detail} numberOfLines={1}>
          {[role, author.verified ? t('community.checked') : null, date]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
    </>
  );

  if (!link) {
    return (
      <View style={styles.line} accessible accessibilityLabel={label}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => router.push(`/people/${author.id}`)}
      style={({ pressed }) => [styles.line, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingVertical: 2,
  },
  pressed: { opacity: 0.7 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.onDark,
  },
  text: { flexShrink: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: {
    flexShrink: 1,
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.ink,
  },
  detail: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
});
