import React from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { dynamicT } from '@/components/conflict/shared';
import { useAlerts } from '@/context/AlertsContext';
import { useReporter } from '@/context/ReporterContext';
import { alertsEnabled } from '@/lib/alerts';

/** Nearby wildlife alerts, on the Profile tab, for signed-in reporters. */
export default function AlertsCard() {
  const { t } = useTranslation();
  const { reporter } = useReporter();
  const { supported, settings, busy, error, turnOn, turnOff } = useAlerts();

  if (!alertsEnabled || !reporter) return null;

  const header = (
    <View style={styles.titleRow}>
      <View style={styles.icon}>
        <Ionicons
          name="notifications-outline"
          size={22}
          color={Colors.accentInk}
        />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {t('alerts.title')}
      </Text>
    </View>
  );

  if (!supported) {
    // The web app, or a build without push set up.
    if (Platform.OS !== 'web') return null;
    return (
      <View style={styles.card}>
        {header}
        <Text style={styles.body}>{t('alerts.body')}</Text>
        <Text style={styles.note}>{t('alerts.webOnly')}</Text>
      </View>
    );
  }

  const on = settings !== null;
  const needsSettings =
    error === 'notifications_denied' || error === 'location_denied';

  return (
    <View style={styles.card}>
      {header}
      <Text style={styles.body}>{t('alerts.body')}</Text>
      <Text style={styles.note}>{t('alerts.privacy')}</Text>
      {on ? (
        <View style={styles.onRow}>
          <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
          <Text style={styles.onText}>{t('alerts.on')}</Text>
        </View>
      ) : null}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {dynamicT(t, `alerts.errors.${error}`)}
        </Text>
      ) : null}
      {needsSettings ? (
        <Button
          label={t('alerts.openSettings')}
          variant="secondary"
          onPress={() => Linking.openSettings().catch(() => undefined)}
        />
      ) : null}
      <Button
        label={
          busy
            ? t('alerts.working')
            : on
              ? t('alerts.turnOff')
              : t('alerts.turnOn')
        }
        variant={on ? 'secondary' : 'primary'}
        onPress={on ? turnOff : turnOn}
        disabled={busy}
      />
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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.accentBg,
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
  note: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  onRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  onText: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.success,
  },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
});
