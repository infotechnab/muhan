import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { BadgeGrid } from '@/components/achievements/Badges';
import LevelCard from '@/components/achievements/LevelCard';
import ScreenHeader from '@/components/report/ScreenHeader';
import { dynamicT } from '@/components/conflict/shared';
import { useReporter } from '@/context/ReporterContext';
import { Achievements, fetchAchievements } from '@/lib/achievements';
import { formatDay } from '@/lib/dates';
import { fetchJournal, Journal, JournalSpecies } from '@/lib/journal';
import { ReporterError } from '@/lib/reporter';
import { ANIMALS } from '@/lib/sighting';

const JOURNAL_PATH = '/journal';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  /** The dashboard has no journal yet. */
  | { status: 'missing' }
  | { status: 'ready'; journal: Journal };

/** The animal's name in the language shown, or the name the reporter typed. */
function speciesName(t: TFunction, species: JournalSpecies): string {
  if (species.animal === 'Others') {
    const typed = species.otherAnimal ?? '';
    return typed
      ? typed.charAt(0).toUpperCase() + typed.slice(1)
      : t('animals.other');
  }
  const option = ANIMALS.find((item) => item.value === species.animal);
  return option ? dynamicT(t, `animals.${option.key}`) : species.animal;
}

/**
 * My Journal: this person's level and badges, what their sightings did, and
 * the species seen.
 */
export default function JournalScreen() {
  const { t, i18n } = useTranslation();
  const { reporter, isLoading, headers, expire } = useReporter();
  const [state, setState] = useState<State>({ status: 'loading' });
  /** Null while the dashboard has no levels yet, or they didn't load. */
  const [achievements, setAchievements] = useState<Achievements | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isLoading && !reporter)
      router.replace({ pathname: '/phone', params: { next: JOURNAL_PATH } });
  }, [isLoading, reporter]);

  const reporterId = reporter?.id ?? null;
  const load = useCallback(
    (refresh = false) => {
      if (reporterId === null) return;
      controller.current?.abort();
      const current = new AbortController();
      controller.current = current;
      if (refresh) setRefreshing(true);
      Promise.all([
        fetchJournal(headers(), current.signal),
        // The level is extra: if only it fails, the journal still shows.
        fetchAchievements(headers(), current.signal).catch((error) => {
          if (error instanceof ReporterError && error.code === 'unauthorized')
            throw error;
          if (!current.signal.aborted)
            console.warn('Could not load the level', error);
          return undefined;
        }),
      ])
        .then(([journal, found]) => {
          if (current.signal.aborted) return;
          // Keep the level on screen if only it failed to refresh.
          if (found !== undefined) setAchievements(found);
          setState(
            journal ? { status: 'ready', journal } : { status: 'missing' },
          );
        })
        .catch(async (error) => {
          if (current.signal.aborted) return;
          if (error instanceof ReporterError && error.code === 'unauthorized') {
            await expire();
            return;
          }
          console.warn('Could not load the journal', error);
          // Keep what is on screen if a refresh fails.
          setState((before) =>
            before.status === 'ready' ? before : { status: 'error' },
          );
        })
        .finally(() => {
          if (!current.signal.aborted) setRefreshing(false);
        });
    },
    [reporterId, headers, expire],
  );

  // Loads again whenever the screen is shown, as staff may have checked more.
  useFocusEffect(
    useCallback(() => {
      load();
      return () => controller.current?.abort();
    }, [load]),
  );

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/profile');

  const reportButton = (
    <Button
      label={t('journal.report')}
      icon={<Ionicons name="paw-outline" size={20} color={Colors.onDark} />}
      onPress={() => router.push('/report/sighting')}
    />
  );
  const reportsButton = (
    <Button
      label={t('journal.myReports')}
      variant="secondary"
      icon={
        <Ionicons
          name="document-text-outline"
          size={20}
          color={Colors.primary}
        />
      }
      onPress={() => router.push('/report/mine')}
    />
  );

  let body: React.ReactNode;
  if (!reporter || state.status === 'loading') {
    body = (
      <View style={styles.center} accessibilityLiveRegion="polite">
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.message}>{t('journal.loading')}</Text>
      </View>
    );
  } else if (state.status === 'error' || state.status === 'missing') {
    body = (
      <View style={styles.center} accessibilityLiveRegion="polite">
        <Ionicons
          name={
            state.status === 'error'
              ? 'cloud-offline-outline'
              : 'construct-outline'
          }
          size={36}
          color={Colors.muted}
        />
        <Text style={styles.message}>
          {state.status === 'error'
            ? t('journal.error')
            : t('journal.notReady')}
        </Text>
        {state.status === 'error' ? (
          <Button
            label={t('journal.retry')}
            variant="secondary"
            onPress={() => {
              setState({ status: 'loading' });
              load();
            }}
          />
        ) : (
          reportsButton
        )}
      </View>
    );
  } else {
    const { journal } = state;
    const earned = achievements
      ? achievements.badges.filter((badge) => badge.earned).length
      : 0;
    const levelPart = achievements ? (
      <>
        <LevelCard achievements={achievements} onChanged={() => load()} />
        {achievements.badges.length ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                {t('achievements.badgesTitle')}
              </Text>
              <Text style={styles.count}>
                {t('achievements.progress', {
                  have: earned,
                  need: achievements.badges.length,
                })}
              </Text>
            </View>
            <BadgeGrid badges={achievements.badges} />
          </>
        ) : null}
      </>
    ) : null;
    const refreshControl = (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={() => load(true)}
        tintColor={Colors.primary}
      />
    );

    body =
      journal.sightings === 0 ? (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={refreshControl}
        >
          {levelPart}
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="book-outline" size={34} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle} accessibilityRole="header">
              {t('journal.emptyTitle')}
            </Text>
            <Text style={styles.message}>{t('journal.emptyBody')}</Text>
          </View>
          {reportButton}
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={refreshControl}
        >
          {levelPart}
          <View style={[styles.card, achievements && styles.afterLevel]}>
            <Text style={styles.cardTitle} accessibilityRole="header">
              {t('journal.summaryTitle')}
            </Text>
            <View style={styles.stats}>
              <Stat
                value={journal.verified}
                label={t('journal.verified')}
                highlight
              />
              <Stat value={journal.waiting} label={t('journal.waiting')} />
              <Stat value={journal.rejected} label={t('journal.rejected')} />
            </View>
            <Text style={styles.impact}>
              {journal.verified > 0
                ? t('journal.impact', { count: journal.verified })
                : t('journal.impactWaiting')}
            </Text>
          </View>

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {t('journal.speciesTitle')}
            </Text>
            {journal.species.length ? (
              <Text style={styles.count}>{journal.species.length}</Text>
            ) : null}
          </View>
          {journal.species.length ? (
            <View style={styles.list}>
              {journal.species.map((species, index) => (
                <SpeciesRow
                  key={`${species.animal}-${species.otherAnimal ?? ''}-${index}`}
                  species={species}
                  first={index === 0}
                  t={t}
                  language={i18n.language}
                />
              ))}
            </View>
          ) : (
            <Text style={styles.note}>{t('journal.speciesNone')}</Text>
          )}
          {journal.rejected > 0 ? (
            <Text style={styles.note}>{t('journal.rejectedNote')}</Text>
          ) : null}

          <View style={styles.actions}>
            {reportButton}
            {reportsButton}
          </View>
        </ScrollView>
      );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader title={t('journal.title')} onBack={leave} />
      {body}
    </SafeAreaView>
  );
}

function Stat({
  value,
  label,
  highlight = false,
}: {
  value: number;
  label: string;
  highlight?: boolean;
}) {
  return (
    <View
      style={[styles.stat, highlight && styles.statHighlight]}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={[styles.statValue, highlight && styles.statValueHighlight]}>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function SpeciesRow({
  species,
  first,
  t,
  language,
}: {
  species: JournalSpecies;
  first: boolean;
  t: TFunction;
  language: string;
}) {
  const name = speciesName(t, species);
  const checked = species.verified > 0;
  const counts = [
    t('journal.seen', { count: species.seen }),
    checked ? t('journal.checked', { count: species.verified }) : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const since = species.firstSeen
    ? t('journal.firstSeen', { date: formatDay(species.firstSeen, language) })
    : '';

  return (
    <View
      style={[styles.row, !first && styles.rowDivider]}
      accessible
      accessibilityLabel={[name, counts, since].filter(Boolean).join('. ')}
    >
      <View style={[styles.rowIcon, checked && styles.rowIconChecked]}>
        <Ionicons
          name={checked ? 'shield-checkmark' : 'paw-outline'}
          size={20}
          color={checked ? Colors.success : Colors.primary}
        />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowName} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.rowMeta}>{counts}</Text>
        {since ? <Text style={styles.rowSince}>{since}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.ground },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 12,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 32 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 20,
    lineHeight: 28,
    color: Colors.ink,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    gap: 12,
  },
  cardTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  /** Space between the badges and the journal below them. */
  afterLevel: { marginTop: 8 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: Radius.sm,
    backgroundColor: Colors.ground,
    borderWidth: 1,
    borderColor: Colors.line,
    alignItems: 'center',
  },
  statHighlight: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryLine,
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 26,
    lineHeight: 34,
    color: Colors.ink,
  },
  statValueHighlight: { color: Colors.primary },
  statLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
    textAlign: 'center',
  },
  impact: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  sectionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  count: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.primary,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  list: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: Colors.line },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconChecked: { backgroundColor: Colors.primaryTint },
  rowText: { flex: 1, minWidth: 0 },
  rowName: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  rowMeta: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSoft,
  },
  rowSince: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  actions: { gap: 10, marginTop: 12 },
});
