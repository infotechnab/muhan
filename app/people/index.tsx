import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import ChoiceChips from '@/components/ChoiceChips';
import CheckRow from '@/components/form/CheckRow';
import SelectField from '@/components/form/SelectField';
import ScreenHeader from '@/components/report/ScreenHeader';
import { currentLanguage, Language } from '@/i18n';
import {
  listParks,
  listProfiles,
  Park,
  parkName,
  PROFILE_ROLES,
  ProfileFilters,
  ProfileRole,
  PublicProfile,
} from '@/lib/profile';

type RoleChoice = ProfileRole | 'all';

/** Public profiles of guides, researchers and local people. */
export default function PeopleScreen() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const [filters, setFilters] = useState<ProfileFilters>({
    role: null,
    park: null,
    verifiedOnly: false,
  });
  const [parks, setParks] = useState<Park[]>([]);
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading');
  // Only the answer to the latest request is shown.
  const latest = useRef(0);

  useEffect(() => {
    listParks()
      .then(setParks)
      .catch(() => undefined);
  }, []);

  // The caller shows "loading" first.
  const load = useCallback((next: ProfileFilters, nextPage: number) => {
    const id = ++latest.current;
    listProfiles(next, nextPage)
      .then((result) => {
        if (id !== latest.current) return;
        setProfiles((shown) =>
          nextPage === 1 ? result.profiles : [...shown, ...result.profiles],
        );
        setPage(nextPage);
        setHasMore(result.hasMore);
        setState('ready');
      })
      .catch(() => {
        if (id === latest.current) setState('failed');
      });
  }, []);

  useEffect(() => {
    load(filters, 1);
  }, [filters, load]);

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/');

  const choose = (next: Partial<ProfileFilters>) => {
    setFilters({ ...filters, ...next });
    // The old list doesn't match the new choices.
    setProfiles([]);
    setHasMore(false);
    setState('loading');
  };
  const loadPage = (nextPage: number) => {
    setState('loading');
    load(filters, nextPage);
  };

  const roleOptions: { value: RoleChoice; label: string }[] = [
    { value: 'all', label: t('people.all') },
    ...PROFILE_ROLES.map((role) => ({
      value: role,
      label: t(`roles.${role}`),
    })),
  ];

  const header = (
    <View>
      <Text style={styles.intro}>{t('people.intro')}</Text>
      <View style={styles.safety}>
        <Ionicons
          name="information-circle-outline"
          size={20}
          color={Colors.accentInk}
        />
        <Text style={styles.safetyText}>{t('people.safety')}</Text>
      </View>
      <ChoiceChips<RoleChoice>
        label={t('people.show')}
        options={roleOptions}
        value={filters.role ?? 'all'}
        onChange={(role) => choose({ role: role === 'all' ? null : role })}
      />
      <SelectField<number>
        label={t('people.park')}
        placeholder={t('people.allParks')}
        options={parks.map((park) => ({
          value: park.id,
          label: parkName(park, language),
        }))}
        value={filters.park}
        onChange={(park) => choose({ park })}
        clearable
        clearLabel={t('people.allParks')}
      />
      <CheckRow
        label={t('people.checkedOnly')}
        checked={filters.verifiedOnly}
        onChange={(verifiedOnly) => choose({ verifiedOnly })}
      />
    </View>
  );

  let footer: React.ReactElement | undefined;
  if (state === 'loading') {
    footer = (
      <ActivityIndicator
        style={styles.footer}
        color={Colors.primary}
        accessibilityLabel={t('common.loading')}
      />
    );
  } else if (state === 'failed') {
    footer = (
      <View style={styles.footer}>
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {t('people.loadError')}
        </Text>
        <Button
          label={t('common.retry')}
          variant="secondary"
          onPress={() => loadPage(profiles.length ? page + 1 : 1)}
        />
      </View>
    );
  } else if (hasMore) {
    footer = (
      <View style={styles.footer}>
        <Button
          label={t('people.more')}
          variant="secondary"
          onPress={() => loadPage(page + 1)}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader title={t('people.title')} onBack={leave} />
      <FlatList
        data={profiles}
        keyExtractor={(profile) => String(profile.id)}
        renderItem={({ item }) => (
          <PersonCard profile={item} language={language} />
        )}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={
          state === 'ready' ? (
            <Text style={styles.empty}>{t('people.empty')}</Text>
          ) : undefined
        }
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      />
    </SafeAreaView>
  );
}

function PersonCard({
  profile,
  language,
}: {
  profile: PublicProfile;
  language: Language;
}) {
  const { t } = useTranslation();
  const role = t(`roles.${profile.role}`);
  const parks = profile.parks.map((park) => parkName(park, language));
  const languages = profile.languages.map((code) =>
    t(`spokenLanguages.${code}`),
  );
  const label = [
    profile.displayName,
    role,
    profile.verified ? t('people.checked') : null,
    parks.join(', '),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => router.push(`/people/${profile.id}`)}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.avatar}>
        <Text style={styles.initial}>
          {profile.displayName.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.cardText}>
        <Text style={styles.name} numberOfLines={1}>
          {profile.displayName}
        </Text>
        <View style={styles.tags}>
          <Text style={styles.role}>{role}</Text>
          {profile.verified ? (
            <View style={styles.checked}>
              <Ionicons
                name="shield-checkmark"
                size={14}
                color={Colors.success}
              />
              <Text style={styles.checkedText}>{t('people.checked')}</Text>
            </View>
          ) : null}
        </View>
        {parks.length ? (
          <Text style={styles.detail} numberOfLines={2}>
            {parks.join(', ')}
          </Text>
        ) : null}
        {languages.length ? (
          <Text style={styles.detail} numberOfLines={1}>
            {languages.join(', ')}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.ground },
  content: {
    padding: 20,
    paddingBottom: 40,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    marginBottom: 14,
  },
  safety: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.accentBg,
    borderWidth: 1,
    borderColor: Colors.accentLine,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 20,
  },
  safetyText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.accentInk,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginBottom: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
  },
  cardPressed: { backgroundColor: Colors.primarySoft },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontFamily: Fonts.semibold,
    fontSize: 20,
    lineHeight: 26,
    color: Colors.onDark,
  },
  cardText: { flex: 1, minWidth: 0, gap: 2 },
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
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.primary,
  },
  checked: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  checkedText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.success,
  },
  detail: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  footer: { paddingVertical: 16, gap: 10 },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
  empty: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    textAlign: 'center',
    paddingVertical: 24,
  },
});
