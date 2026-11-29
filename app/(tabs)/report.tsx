import React, { useEffect } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Href, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import { EMERGENCY_ARTICLE_ID, HAS_WORDPRESS } from '@/constants/ApiConfig';
import Button from '@/components/Button';
import { useAuth } from '@/context/AuthContext';
import { useOutbox } from '@/context/OutboxContext';
import { useReporter } from '@/context/ReporterContext';

const SIGHTING_PATH = '/report/sighting';
const CONFLICT_PATH = '/report/conflict';
const MINE_PATH = '/report/mine';

/** The Report tab: emergency help first, then the kinds of report. */
export default function ReportScreen() {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  const { reporter } = useReporter();
  const { items: unsent } = useOutbox();

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login');
  }, [user, isLoading]);

  if (!user) return null;

  const suspended = reporter?.status === 'suspended';

  const open = (path: string) => {
    if (!reporter) {
      router.push({ pathname: '/phone', params: { next: path } });
    } else {
      router.push(path as Href);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          {t('report.title')}
        </Text>
        <Text style={styles.intro}>{t('report.intro')}</Text>

        <View style={styles.emergency}>
          <View style={styles.emergencyRow}>
            <Ionicons name="warning-outline" size={24} color={Colors.error} />
            <View style={styles.flex}>
              <Text style={styles.emergencyTitle}>
                {t('report.emergencyTitle')}
              </Text>
              <Text style={styles.emergencyBody}>
                {t('report.emergencyBody')}
              </Text>
            </View>
          </View>
          <View style={styles.emergencyActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => Linking.openURL('tel:100').catch(() => undefined)}
              style={({ pressed }) => [
                styles.callButton,
                pressed && styles.callPressed,
              ]}
            >
              <Ionicons name="call" size={18} color={Colors.onDark} />
              <Text style={styles.callText}>{t('report.callPolice')}</Text>
            </Pressable>
            {/* The numbers are a post on the guides' WordPress site. */}
            {HAS_WORDPRESS && (
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push(`/article/${EMERGENCY_ARTICLE_ID}`)}
                style={({ pressed }) => [
                  styles.numbersButton,
                  pressed && styles.numbersPressed,
                ]}
              >
                <Text style={styles.numbersText}>{t('report.parkNumbers')}</Text>
              </Pressable>
            )}
          </View>
        </View>

        {!reporter ? (
          <View style={styles.signIn}>
            <Text style={styles.signInTitle}>{t('report.signInTitle')}</Text>
            <Text style={styles.signInBody}>{t('report.signInBody')}</Text>
            <Button
              label={t('reporting.signIn')}
              icon={
                <Ionicons
                  name="phone-portrait-outline"
                  size={20}
                  color={Colors.onDark}
                />
              }
              onPress={() =>
                router.push({ pathname: '/phone', params: { next: '/report' } })
              }
            />
          </View>
        ) : suspended ? (
          <View style={styles.suspended} accessibilityLiveRegion="polite">
            <Text style={styles.suspendedText}>{t('report.suspended')}</Text>
          </View>
        ) : null}

        <ReportCard
          icon="paw-outline"
          title={t('report.sightingTitle')}
          body={t('report.sightingBody')}
          disabled={suspended}
          onPress={() => open(SIGHTING_PATH)}
        />
        <ReportCard
          icon="alert-circle-outline"
          title={t('report.conflictTitle')}
          body={t('report.conflictBody')}
          disabled={suspended}
          onPress={() => open(CONFLICT_PATH)}
        />
        {reporter ? (
          <ReportCard
            icon="document-text-outline"
            title={t('report.mineTitle')}
            body={
              unsent.length
                ? t('outbox.waitingCount', { count: unsent.length })
                : t('report.mineBody')
            }
            onPress={() => router.push(MINE_PATH)}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function ReportCard({
  icon,
  title,
  body,
  badge,
  disabled,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  body: string;
  badge?: string;
  disabled?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      aria-disabled={!!disabled}
      accessibilityHint={badge}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        disabled && styles.cardDisabled,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={[styles.cardIcon, disabled && styles.cardIconDisabled]}>
        <Ionicons
          name={icon}
          size={26}
          color={disabled ? Colors.muted : Colors.primary}
        />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.cardTitle, disabled && styles.cardTitleDisabled]}>
          {title}
        </Text>
        <Text style={styles.cardBody}>{body}</Text>
        {badge ? <Text style={styles.badge}>{badge}</Text> : null}
      </View>
      {!disabled ? (
        <Ionicons name="chevron-forward" size={22} color={Colors.muted} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  container: { flex: 1, backgroundColor: Colors.ground },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    lineHeight: 36,
    color: Colors.ink,
  },
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.muted,
    marginBottom: 16,
  },
  emergency: {
    backgroundColor: Colors.errorBg,
    borderWidth: 1,
    borderColor: Colors.errorLine,
    borderRadius: Radius.md,
    padding: 16,
    marginBottom: 20,
    gap: 12,
  },
  emergencyRow: { flexDirection: 'row', gap: 12 },
  emergencyTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  emergencyBody: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  emergencyActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: Radius.md,
    backgroundColor: Colors.error,
  },
  callPressed: { opacity: 0.85 },
  callText: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.onDark,
  },
  numbersButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.errorLine,
    backgroundColor: Colors.surface,
  },
  numbersPressed: { backgroundColor: Colors.errorLine },
  numbersText: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
  signIn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    padding: 16,
    marginBottom: 16,
    gap: 8,
  },
  signInTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  signInBody: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
    marginBottom: 4,
  },
  suspended: {
    backgroundColor: Colors.errorBg,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 16,
  },
  suspendedText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    padding: 16,
    marginBottom: 12,
  },
  cardDisabled: { backgroundColor: Colors.ground },
  cardPressed: { backgroundColor: Colors.primarySoft },
  cardIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconDisabled: { backgroundColor: Colors.line },
  cardTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  cardTitleDisabled: { color: Colors.inkSoft },
  cardBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  badge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: Colors.accentBg,
    overflow: 'hidden',
    fontFamily: Fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: Colors.accentInk,
  },
});
