import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { useReporter } from '@/context/ReporterContext';
import { getMyProfile, OwnProfile } from '@/lib/profile';
import { ReporterError } from '@/lib/reporter';

type Loaded =
  | { state: 'loading' }
  | { state: 'failed' }
  | { state: 'done'; profile: OwnProfile | null };

/** The reporter's public profile, on the Profile tab. */
export default function PublicProfileCard() {
  const { t } = useTranslation();
  const { reporter, headers, expire } = useReporter();
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });
  const reporterId = reporter?.id ?? null;

  // Loaded each time Profile is opened, as staff may have checked or hidden it.
  useFocusEffect(
    useCallback(() => {
      if (reporterId === null) return;
      let active = true;
      getMyProfile(headers())
        .then((profile) => {
          if (active) setLoaded({ state: 'done', profile });
        })
        .catch(async (error) => {
          if (!active) return;
          if (error instanceof ReporterError && error.code === 'unauthorized')
            await expire();
          else setLoaded({ state: 'failed' });
        });
      return () => {
        active = false;
      };
    }, [reporterId, headers, expire]),
  );

  if (!reporter) return null;

  const findPeople = (
    <Button
      label={t('publicProfile.findPeople')}
      variant="secondary"
      icon={<Ionicons name="people-outline" size={20} color={Colors.primary} />}
      onPress={() => router.push('/people')}
    />
  );

  const header = (
    <View style={styles.titleRow}>
      <View style={styles.icon}>
        <Ionicons name="id-card-outline" size={22} color={Colors.primary} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {t('publicProfile.title')}
      </Text>
    </View>
  );

  if (loaded.state !== 'done') {
    return (
      <View style={styles.card}>
        {header}
        <Text style={styles.body}>
          {loaded.state === 'loading'
            ? t('common.loading')
            : t('publicProfile.loadError')}
        </Text>
        {findPeople}
      </View>
    );
  }

  const { profile } = loaded;
  if (!profile) {
    return (
      <View style={styles.card}>
        {header}
        <Text style={styles.body}>{t('publicProfile.noneBody')}</Text>
        <Button
          label={t('publicProfile.make')}
          icon={<Ionicons name="add" size={20} color={Colors.onDark} />}
          onPress={() => router.push('/profile/edit')}
        />
        {findPeople}
      </View>
    );
  }

  const state = profile.hidden
    ? 'hidden'
    : profile.isPublic
      ? 'public'
      : 'private';

  return (
    <View style={styles.card}>
      {header}
      <View style={styles.who}>
        <Text style={styles.name}>{profile.displayName}</Text>
        <View style={styles.tags}>
          <Text style={styles.role}>{t(`roles.${profile.role}`)}</Text>
          {profile.verified ? (
            <View style={styles.checked}>
              <Ionicons
                name="shield-checkmark"
                size={14}
                color={Colors.success}
              />
              <Text style={styles.checkedText}>
                {t('publicProfile.checked')}
              </Text>
            </View>
          ) : null}
          <View
            style={[
              styles.chip,
              state === 'hidden'
                ? styles.chipHidden
                : state === 'public'
                  ? styles.chipPublic
                  : styles.chipPrivate,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                state === 'hidden'
                  ? styles.chipTextHidden
                  : state === 'public'
                    ? styles.chipTextPublic
                    : styles.chipTextPrivate,
              ]}
            >
              {t(`publicProfile.state.${state}`)}
            </Text>
          </View>
        </View>
      </View>
      <Button
        label={t('publicProfile.edit')}
        variant="secondary"
        icon={
          <Ionicons name="create-outline" size={20} color={Colors.primary} />
        }
        onPress={() => router.push('/profile/edit')}
      />
      {findPeople}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    marginBottom: 20,
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  who: { gap: 4 },
  name: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  role: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.muted,
  },
  checked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  checkedText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.success,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  chipPublic: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipPrivate: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryLine,
  },
  chipHidden: {
    backgroundColor: Colors.errorBg,
    borderColor: Colors.errorLine,
  },
  chipText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
  },
  chipTextPublic: { color: Colors.onDark },
  chipTextPrivate: { color: Colors.primary },
  chipTextHidden: { color: Colors.error },
});
