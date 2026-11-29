import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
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
import OutboxList from '@/components/report/OutboxList';
import ScreenHeader from '@/components/report/ScreenHeader';
import { dynamicT } from '@/components/conflict/shared';
import { useOutbox } from '@/context/OutboxContext';
import { useReporter } from '@/context/ReporterContext';
import { CONFLICT_ANIMALS } from '@/lib/conflict';
import { formatDateTime } from '@/lib/dates';
import { fetchMyReports, MyReport, ReviewStatus } from '@/lib/myReports';
import { ReporterError } from '@/lib/reporter';
import { ANIMALS, CONDITIONS, SITES } from '@/lib/sighting';

const MINE_PATH = '/report/mine';

type Filter = 'all' | MyReport['kind'];

/** How each step of a sighting's check looks. */
const REVIEW_STYLE: Record<
  ReviewStatus,
  {
    icon: React.ComponentProps<typeof Ionicons>['name'];
    color: string;
    background: string;
  }
> = {
  submitted: {
    icon: 'time-outline',
    color: Colors.muted,
    background: Colors.ground,
  },
  agreed: {
    icon: 'people-outline',
    color: Colors.primary,
    background: Colors.primarySoft,
  },
  verified: {
    icon: 'shield-checkmark',
    color: Colors.success,
    background: Colors.primarySoft,
  },
  rejected: {
    icon: 'close-circle-outline',
    color: Colors.error,
    background: Colors.errorBg,
  },
};
type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; reports: MyReport[]; sightingsListed: boolean };

/** A label from one of the option lists, or the stored value itself. */
function optionLabel(
  t: TFunction,
  list: readonly { value: string; key: string }[],
  prefix: string,
  value: string,
): string {
  const option = list.find((item) => item.value === value);
  return option ? dynamicT(t, `${prefix}.${option.key}`) : value;
}

/** The reports this person has sent, newest first. */
export default function MyReportsScreen() {
  const { t, i18n } = useTranslation();
  const { reporter, isLoading, headers, expire } = useReporter();
  const { sentCount } = useOutbox();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isLoading && !reporter)
      router.replace({ pathname: '/phone', params: { next: MINE_PATH } });
  }, [isLoading, reporter]);

  const reporterId = reporter?.id ?? null;
  const load = useCallback(
    async (refresh = false) => {
      if (reporterId === null) return;
      controller.current?.abort();
      const current = new AbortController();
      controller.current = current;
      if (refresh) setRefreshing(true);
      try {
        const result = await fetchMyReports(
          reporterId,
          headers(),
          current.signal,
        );
        if (!current.signal.aborted) setState({ status: 'ready', ...result });
      } catch (error) {
        if (current.signal.aborted) return;
        if (error instanceof ReporterError && error.code === 'unauthorized') {
          await expire();
          return;
        }
        console.warn('Could not load my reports', error);
        // Keep what is on screen if a refresh fails.
        setState((before) =>
          before.status === 'ready' ? before : { status: 'error' },
        );
      } finally {
        if (!current.signal.aborted) setRefreshing(false);
      }
    },
    [reporterId, headers, expire],
  );

  // Loads again whenever the screen is shown, e.g. after sending a report.
  useFocusEffect(
    useCallback(() => {
      load();
      return () => controller.current?.abort();
    }, [load]),
  );

  // A report from the outbox was just sent: show it in the list.
  const lastSent = useRef(sentCount);
  useEffect(() => {
    if (sentCount === lastSent.current) return;
    lastSent.current = sentCount;
    load();
  }, [sentCount, load]);

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/report');

  const language = i18n.language;
  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: t('myReports.all') },
    { value: 'conflict', label: t('myReports.conflicts') },
    { value: 'sighting', label: t('myReports.sightings') },
  ];

  let body: React.ReactNode;
  if (!reporter || state.status === 'loading') {
    body = (
      <View style={styles.flex}>
        <View style={styles.list}>
          <OutboxList />
        </View>
        <View style={styles.center} accessibilityLiveRegion="polite">
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.message}>{t('myReports.loading')}</Text>
        </View>
      </View>
    );
  } else if (state.status === 'error') {
    body = (
      <ScrollView contentContainerStyle={styles.list}>
        <OutboxList />
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <Ionicons
            name="cloud-offline-outline"
            size={36}
            color={Colors.muted}
          />
          <Text style={styles.message}>{t('myReports.error')}</Text>
          <Button
            label={t('myReports.retry')}
            variant="secondary"
            onPress={() => {
              setState({ status: 'loading' });
              load();
            }}
          />
        </View>
      </ScrollView>
    );
  } else {
    const shown = state.reports.filter(
      (report) => filter === 'all' || report.kind === filter,
    );
    // Only a dashboard with sighting checks says where each one is.
    const checked = state.reports.some(
      (report) => report.kind === 'sighting' && report.review !== null,
    );
    body = (
      <FlatList
        data={shown}
        keyExtractor={(report) => report.key}
        renderItem={({ item }) => (
          <ReportRow report={item} t={t} language={language} />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <OutboxList />
            <View
              style={styles.filters}
              accessibilityRole="radiogroup"
              accessibilityLabel={t('myReports.filter')}
            >
              {filters.map((option) => {
                const selected = option.value === filter;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    aria-checked={selected}
                    accessibilityLabel={option.label}
                    onPress={() => setFilter(option.value)}
                    style={({ pressed }) => [
                      styles.filter,
                      selected && styles.filterSelected,
                      pressed && !selected && styles.filterPressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        selected && styles.filterTextSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {!state.sightingsListed && filter !== 'conflict' ? (
              <View style={styles.note}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={Colors.inkSoft}
                />
                <Text style={styles.noteText}>
                  {t('myReports.sightingsNotListed')}
                </Text>
              </View>
            ) : null}
            {checked && filter !== 'conflict' ? (
              <View style={styles.note}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color={Colors.inkSoft}
                />
                <Text style={styles.noteText}>{t('myReports.checksNote')}</Text>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.message}>
              {state.reports.length
                ? t('myReports.emptyKind')
                : t('myReports.empty')}
            </Text>
            {!state.reports.length ? (
              <View style={styles.emptyActions}>
                <Button
                  label={t('report.conflictTitle')}
                  onPress={() => router.push('/report/conflict')}
                />
                <Button
                  label={t('report.sightingTitle')}
                  variant="secondary"
                  onPress={() => router.push('/report/sighting')}
                />
              </View>
            ) : null}
          </View>
        }
      />
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader title={t('myReports.title')} onBack={leave} />
      {body}
    </SafeAreaView>
  );
}

function ReportRow({
  report,
  t,
  language,
}: {
  report: MyReport;
  t: TFunction;
  language: string;
}) {
  const conflict = report.kind === 'conflict';
  const animal = conflict
    ? optionLabel(t, CONFLICT_ANIMALS, 'animals', report.animal)
    : report.animal === 'Others' && report.otherAnimal
      ? report.otherAnimal
      : optionLabel(t, ANIMALS, 'animals', report.animal);
  const kind = conflict ? t('myReports.conflict') : t('myReports.sighting');
  const date = report.date ? formatDateTime(report.date, language) : '';
  const lines = conflict
    ? [
        report.damage.map((d) => t(`conflict.steps.${d}`)).join(', '),
        report.address,
        report.number ? t('myReports.number', { number: report.number }) : '',
      ]
    : [
        [
          optionLabel(t, CONDITIONS, 'conditions', report.condition),
          optionLabel(t, SITES, 'sites', report.site),
        ]
          .filter(Boolean)
          .join(' · '),
      ];
  const details = lines.filter(Boolean);
  const review = conflict ? null : report.review;
  const reviewText = review ? t(`myReports.review.${review}`) : '';
  const reviewNote =
    !conflict && report.reviewNote
      ? t('myReports.reviewNote', { note: report.reviewNote })
      : '';

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={[
        animal,
        kind,
        date,
        ...details,
        reviewText,
        reviewNote,
      ]
        .filter(Boolean)
        .join('. ')}
    >
      <View style={styles.thumb}>
        {report.imageUrl ? (
          <Image
            source={{ uri: report.imageUrl }}
            style={styles.thumbImage}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <Ionicons
            name={conflict ? 'alert-circle-outline' : 'paw-outline'}
            size={26}
            color={Colors.primary}
          />
        )}
      </View>
      <View style={styles.rowText}>
        <View style={styles.rowTop}>
          <Text style={styles.animal} numberOfLines={1}>
            {animal}
          </Text>
          <Text
            style={[styles.kind, conflict ? styles.kindConflict : null]}
            numberOfLines={1}
          >
            {kind}
          </Text>
        </View>
        {date ? <Text style={styles.date}>{date}</Text> : null}
        {details.map((line, index) => (
          <Text
            key={index}
            style={index === 0 ? styles.detail : styles.detailSoft}
            numberOfLines={2}
          >
            {line}
          </Text>
        ))}
        {review ? (
          <View
            style={[
              styles.review,
              { backgroundColor: REVIEW_STYLE[review].background },
            ]}
          >
            <Ionicons
              name={REVIEW_STYLE[review].icon}
              size={15}
              color={REVIEW_STYLE[review].color}
            />
            <Text
              style={[styles.reviewText, { color: REVIEW_STYLE[review].color }]}
            >
              {reviewText}
            </Text>
          </View>
        ) : null}
        {reviewNote ? (
          <Text style={styles.reviewNote}>{reviewNote}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.ground },
  flex: { flex: 1 },
  errorBox: { alignItems: 'center', gap: 14, paddingVertical: 32 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
  list: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filter: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
  },
  filterSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterPressed: { backgroundColor: Colors.primarySoft },
  filterText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.ink,
  },
  filterTextSelected: { color: Colors.onDark },
  note: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    padding: 12,
    marginBottom: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
  },
  noteText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSoft,
  },
  empty: { paddingVertical: 32, gap: 16 },
  emptyActions: { gap: 10 },
  row: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  thumbImage: { width: '100%', height: '100%' },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  animal: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  kind: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.primary,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  kindConflict: {
    color: Colors.accentInk,
    backgroundColor: Colors.accentBg,
  },
  date: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSoft,
  },
  detail: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink,
  },
  detailSoft: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
  review: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  reviewText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
  },
  reviewNote: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.error,
  },
});
