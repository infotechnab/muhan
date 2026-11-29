import React, { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { EarnedBadges } from '@/components/achievements/Badges';
import LevelChip from '@/components/achievements/LevelChip';
import ReportPanel from '@/components/community/ReportPanel';
import SmallAction from '@/components/community/SmallAction';
import ScreenHeader from '@/components/report/ScreenHeader';
import { useReporter } from '@/context/ReporterContext';
import { currentLanguage } from '@/i18n';
import { formatDate, formatMonth } from '@/lib/format';
import {
  CHECKED_ROLES,
  getProfile,
  parkName,
  PROFILE_REPORT_REASONS,
  ProfileReportReason,
  ProfileViewer,
  PublicProfileDetail,
  reportProfile,
  whatsappNumber,
} from '@/lib/profile';
import { ReporterError } from '@/lib/reporter';

/** "+977 98XXXXXXXX" for +97798XXXXXXXX. */
const showNumber = (phone: string) =>
  phone.replace(/^\+977(9\d{9})$/, '+977 $1');

/** A public profile: what the person chose to show, and how to reach a guide. */
export default function PersonScreen() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const profileId = Number(id);
  const validId = Number.isInteger(profileId) && profileId > 0;
  const [loaded, setLoaded] = useState<
    'loading' | 'failed' | 'missing' | 'ready'
  >('loading');
  const [profile, setProfile] = useState<PublicProfileDetail | null>(null);
  const state = validId ? loaded : 'missing';
  const { reporter, headers, expire } = useReporter();
  /** Only with the reporting sign-in. */
  const [viewer, setViewer] = useState<ProfileViewer | null>(null);
  const [reporting, setReporting] = useState(false);
  const [sending, setSending] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSent, setReportSent] = useState(false);

  // The caller shows "loading" first. Signed in, the answer also says
  // whether this is the reporter's own profile and whether they reported it.
  const reporterId = reporter?.id ?? null;
  const load = useCallback(() => {
    getProfile(profileId, reporterId !== null ? headers() : undefined)
      .then((found) => {
        setProfile(found?.profile ?? null);
        setViewer(found?.viewer ?? null);
        setLoaded(found ? 'ready' : 'missing');
      })
      .catch(() => setLoaded('failed'));
  }, [profileId, reporterId, headers]);

  useEffect(() => {
    if (validId) load();
  }, [validId, load]);

  const retry = () => {
    setLoaded('loading');
    load();
  };

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/people');

  const sendReport = async (reason: ProfileReportReason, note: string) => {
    setSending(true);
    setReportError(null);
    try {
      await reportProfile(profileId, reason, note, headers());
      setReporting(false);
      setReportSent(true);
      setViewer((current) =>
        current ? { ...current, reported: true } : current,
      );
    } catch (failure) {
      if (failure instanceof ReporterError && failure.code === 'unauthorized') {
        expire();
        router.push({
          pathname: '/phone',
          params: { next: `/people/${profileId}` },
        });
        return;
      }
      if (failure instanceof ReporterError && failure.code === 'not_found') {
        setReportError(t('people.notFound'));
        return;
      }
      const code = failure instanceof ReporterError ? failure.code : 'unknown';
      const key =
        failure instanceof ReporterError && failure.serverCode === 'daily_limit'
          ? 'daily_limit'
          : code === 'suspended' || code === 'too_many' || code === 'network'
            ? code
            : 'unknown';
      setReportError(t(`community.errors.${key}`));
    } finally {
      setSending(false);
    }
  };

  let body: React.ReactNode;
  if (state !== 'ready' || !profile) {
    body = (
      <View style={styles.center}>
        <Text style={styles.message} accessibilityLiveRegion="polite">
          {state === 'loading'
            ? t('common.loading')
            : state === 'missing'
              ? t('people.notFound')
              : t('people.loadError')}
        </Text>
        {state === 'failed' ? (
          <Button label={t('common.retry')} onPress={retry} />
        ) : null}
        {state === 'missing' ? (
          <Button
            label={t('people.back')}
            variant="secondary"
            onPress={() => router.replace('/people')}
          />
        ) : null}
      </View>
    );
  } else {
    const checkable = CHECKED_ROLES.includes(profile.role);
    const parks = profile.parks.map((park) => parkName(park, language));
    const languages = profile.languages.map((code) =>
      t(`spokenLanguages.${code}`),
    );
    const contact = profile.contact;
    const contributions = profile.contributions;

    body = (
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.top}>
          <View style={styles.avatar}>
            <Text style={styles.initial}>
              {profile.displayName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.name} accessibilityRole="header">
            {profile.displayName}
          </Text>
          <Text style={styles.role}>{t(`roles.${profile.role}`)}</Text>
          {profile.level ? <LevelChip level={profile.level} /> : null}
          {profile.verified && profile.verifiedUntil ? (
            <View style={styles.checked}>
              <Ionicons
                name="shield-checkmark"
                size={18}
                color={Colors.success}
              />
              <Text style={styles.checkedText}>
                {t('people.checkedUntil', {
                  date: formatDate(profile.verifiedUntil, language),
                })}
              </Text>
            </View>
          ) : checkable ? (
            <Text style={styles.notChecked}>{t('people.notChecked')}</Text>
          ) : null}
          {profile.memberSince ? (
            <Text style={styles.since}>
              {t('people.memberSince', {
                date: formatMonth(profile.memberSince, language),
              })}
            </Text>
          ) : null}
        </View>

        {contributions && contributions.verifiedSightings > 0 ? (
          <View style={styles.stats}>
            <Stat
              value={contributions.verifiedSightings}
              label={t('people.contributions')}
            />
            <Stat value={contributions.species} label={t('people.species')} />
          </View>
        ) : null}

        {contact ? (
          <View style={styles.actions}>
            <Button
              label={t('people.call', { phone: showNumber(contact.phone) })}
              icon={
                <Ionicons name="call-outline" size={20} color={Colors.onDark} />
              }
              onPress={() => Linking.openURL(`tel:${contact.phone}`)}
            />
            {contact.whatsapp ? (
              <Button
                label={t('people.whatsapp')}
                variant="secondary"
                icon={
                  <Ionicons
                    name="logo-whatsapp"
                    size={20}
                    color={Colors.primary}
                  />
                }
                onPress={() =>
                  Linking.openURL(
                    `https://wa.me/${whatsappNumber(contact.phone)}`,
                  )
                }
              />
            ) : null}
            <Text style={styles.safety}>{t('people.safety')}</Text>
          </View>
        ) : null}

        {profile.badges.length ? (
          <Section title={t('achievements.badgesTitle')}>
            <EarnedBadges badges={profile.badges} />
          </Section>
        ) : null}
        {profile.bio ? (
          <Section title={t('people.about')}>
            <Text style={styles.bio}>{profile.bio}</Text>
          </Section>
        ) : null}
        {parks.length ? (
          <Section title={t('people.parks')}>
            <Text style={styles.bio}>{parks.join(', ')}</Text>
          </Section>
        ) : null}
        {languages.length ? (
          <Section title={t('people.speaks')}>
            <Text style={styles.bio}>{languages.join(', ')}</Text>
          </Section>
        ) : null}

        {viewer && !viewer.isSelf ? (
          <View style={styles.report}>
            {viewer.reported ? (
              <Text style={styles.reported} accessibilityLiveRegion="polite">
                {reportSent
                  ? t('people.report.sent')
                  : t('people.report.already')}
              </Text>
            ) : (
              <>
                <View style={styles.reportRow}>
                  <SmallAction
                    icon="flag-outline"
                    label={t('people.report.button')}
                    onPress={() => {
                      setReportError(null);
                      setReporting(!reporting);
                    }}
                  />
                </View>
                {reporting ? (
                  <ReportPanel
                    title={t('people.report.title')}
                    reasons={PROFILE_REPORT_REASONS}
                    reasonLabel={(reason) =>
                      t(`people.report.reasons.${reason}`)
                    }
                    sending={sending}
                    error={reportError}
                    onCancel={() => setReporting(false)}
                    onSend={sendReport}
                  />
                ) : null}
              </>
            )}
          </View>
        ) : null}
      </ScrollView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader title={t('people.profileTitle')} onBack={leave} />
      {body}
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View
      style={styles.stat}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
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
  center: {
    flex: 1,
    padding: 24,
    gap: 10,
    justifyContent: 'center',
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
    marginBottom: 8,
  },
  top: { alignItems: 'center', gap: 4, marginBottom: 20 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  initial: {
    fontFamily: Fonts.semibold,
    fontSize: 34,
    lineHeight: 42,
    color: Colors.onDark,
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 24,
    lineHeight: 32,
    color: Colors.ink,
    textAlign: 'center',
  },
  role: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.primary,
  },
  checked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Colors.primarySoft,
  },
  checkedText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.success,
  },
  notChecked: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  since: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  stats: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  stat: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    backgroundColor: Colors.primarySoft,
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 26,
    lineHeight: 34,
    color: Colors.primary,
  },
  statLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
  actions: { gap: 10, marginBottom: 20 },
  safety: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSoft,
  },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: Colors.muted,
    marginBottom: 6,
  },
  bio: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.ink,
  },
  report: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  reportRow: { flexDirection: 'row' },
  reported: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
});
