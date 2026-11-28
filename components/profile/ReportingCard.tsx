import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { useOutbox } from '@/context/OutboxContext';
import { useReporter } from '@/context/ReporterContext';
import { MembershipStatus } from '@/lib/reporter';

const STATUS_STYLE: Record<
  MembershipStatus,
  { background: string; border: string; color: string }
> = {
  registered: {
    background: Colors.primarySoft,
    border: Colors.primaryLine,
    color: Colors.primary,
  },
  applied: {
    background: Colors.accentBg,
    border: Colors.accentLine,
    color: Colors.accentInk,
  },
  member: {
    background: Colors.primary,
    border: Colors.primary,
    color: Colors.onDark,
  },
  suspended: {
    background: Colors.errorBg,
    border: Colors.errorLine,
    color: Colors.error,
  },
};

/** The phone sign-in used for reporting, on the Profile tab. */
export default function ReportingCard() {
  const { t } = useTranslation();
  const { reporter, isLoading, signOut, refresh } = useReporter();
  const { items: unsent } = useOutbox();
  const [signingOut, setSigningOut] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  // Check the membership status again whenever Profile is opened.
  const refreshRef = useRef(refresh);
  useLayoutEffect(() => {
    refreshRef.current = refresh;
  });
  useFocusEffect(
    useCallback(() => {
      refreshRef.current();
    }, []),
  );

  if (isLoading) return null;

  if (!reporter) {
    return (
      <View style={styles.card}>
        <View style={styles.titleRow}>
          <View style={styles.icon}>
            <Ionicons
              name="megaphone-outline"
              size={22}
              color={Colors.primary}
            />
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {t('reporting.title')}
          </Text>
        </View>
        <Text style={styles.body}>{t('reporting.signedOutBody')}</Text>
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
            router.push({ pathname: '/phone', params: { next: '/profile' } })
          }
        />
      </View>
    );
  }

  const status = STATUS_STYLE[reporter.status];
  const name = `${reporter.firstName} ${reporter.lastName}`.trim();

  const handleSignOut = async () => {
    // Signing out deletes reports not sent yet, so ask first.
    if (unsent.length > 0 && !confirmSignOut) {
      setConfirmSignOut(true);
      return;
    }
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
      setConfirmSignOut(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>{t('reporting.title')}</Text>
      <View style={styles.titleRow}>
        <View style={styles.icon}>
          <Ionicons name="person-outline" size={22} color={Colors.primary} />
        </View>
        <View style={styles.who}>
          {name ? <Text style={styles.title}>{name}</Text> : null}
          <Text style={styles.phone}>+977 {reporter.phone}</Text>
        </View>
        <View
          style={[
            styles.chip,
            { backgroundColor: status.background, borderColor: status.border },
          ]}
          accessibilityLabel={t('reporting.statusLabel', {
            status: t(`reporting.status.${reporter.status}`),
          })}
        >
          <Text style={[styles.chipText, { color: status.color }]}>
            {t(`reporting.status.${reporter.status}`)}
          </Text>
        </View>
      </View>
      {reporter.status === 'suspended' ? (
        <Text style={styles.warning}>{t('phone.errors.suspended')}</Text>
      ) : null}
      {reporter.status === 'applied' ? (
        <Text style={styles.note}>{t('reporting.membershipApplied')}</Text>
      ) : null}
      <Button
        label={t('reporting.myReports')}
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
      <Button
        label={t('reporting.journal')}
        variant="secondary"
        icon={<Ionicons name="book-outline" size={20} color={Colors.primary} />}
        onPress={() => router.push('/journal')}
      />
      {reporter.status === 'registered' ? (
        <Button
          label={t('reporting.requestMembership')}
          variant="secondary"
          icon={
            <Ionicons name="ribbon-outline" size={20} color={Colors.primary} />
          }
          onPress={() => router.push('/membership')}
        />
      ) : null}
      {unsent.length > 0 && !confirmSignOut ? (
        <Text style={styles.note}>
          {t('outbox.waitingCount', { count: unsent.length })}
        </Text>
      ) : null}
      {confirmSignOut ? (
        <View style={styles.confirm} accessibilityLiveRegion="polite">
          <Text style={styles.confirmText}>
            {t('outbox.signOutWarning', { count: unsent.length })}
          </Text>
          <Button
            label={signingOut ? t('common.loading') : t('outbox.signOutAnyway')}
            variant="danger"
            onPress={handleSignOut}
            disabled={signingOut}
          />
          <Button
            label={t('outbox.keepSignedIn')}
            variant="secondary"
            onPress={() => setConfirmSignOut(false)}
            disabled={signingOut}
          />
        </View>
      ) : (
        <Button
          label={signingOut ? t('common.loading') : t('reporting.signOut')}
          variant="secondary"
          onPress={handleSignOut}
          disabled={signingOut}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  confirm: {
    gap: 10,
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.errorLine,
    backgroundColor: Colors.errorBg,
  },
  confirmText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    marginBottom: 20,
    gap: 12,
  },
  eyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: Colors.muted,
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
  who: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    flexShrink: 1,
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  phone: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.muted,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  chipText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
  },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSoft,
  },
  warning: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
});
