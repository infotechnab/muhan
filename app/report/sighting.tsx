import React, { useEffect, useRef, useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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
import ChoiceChips, { chipStyles } from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import LocationPicker, {
  PinnedLocation,
} from '@/components/report/LocationPicker';
import PhotoPicker from '@/components/report/PhotoPicker';
import ScreenHeader from '@/components/report/ScreenHeader';
import { useReporter } from '@/context/ReporterContext';
import { keepSighting, waitReason } from '@/lib/outbox';
import { ReporterError } from '@/lib/reporter';
import { reporterErrorMessage } from '@/lib/reporterMessages';
import {
  ALERT_ANIMALS,
  ANIMALS,
  AnimalValue,
  COMMON_ANIMALS,
  CONDITIONS,
  ConditionValue,
  MAX_PHOTOS,
  newSightingId,
  Photo,
  Sighting,
  sendSighting,
  SiteValue,
  SITES,
} from '@/lib/sighting';

const SIGHTING_PATH = '/report/sighting';
type Errors = Partial<
  Record<'animal' | 'condition' | 'site' | 'location', string>
>;

export default function SightingScreen() {
  const { t } = useTranslation();
  const { reporter, isLoading, headers, expire } = useReporter();

  const [animal, setAnimal] = useState<AnimalValue | null>(null);
  const [otherAnimal, setOtherAnimal] = useState('');
  const [showAllAnimals, setShowAllAnimals] = useState(false);
  const [condition, setCondition] = useState<ConditionValue | null>(null);
  const [site, setSite] = useState<SiteValue | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [preparing, setPreparing] = useState(false);

  const [position, setPosition] = useState<PinnedLocation | null>(null);

  const [errors, setErrors] = useState<Errors>({});
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<{
    text: string;
    signIn?: boolean;
  } | null>(null);
  const [sent, setSent] = useState<{
    alert: boolean;
    /** Kept on the phone, to send once there is a connection. */
    later: boolean;
  } | null>(null);
  // The same id and time for every try of this sighting.
  const pending = useRef<{ clientId: string; seenAt: string } | null>(null);

  // Reporting needs the phone sign-in.
  useEffect(() => {
    if (!isLoading && !reporter)
      router.replace({ pathname: '/phone', params: { next: SIGHTING_PATH } });
  }, [isLoading, reporter]);

  const review = () => {
    const next: Errors = {};
    if (!animal) next.animal = t('sighting.required.animal');
    if (!condition) next.condition = t('sighting.required.condition');
    if (!site) next.site = t('sighting.required.site');
    if (!position) next.location = t('sighting.required.location');
    setErrors(next);
    setSendError(null);
    if (Object.keys(next).length === 0) setConfirming(true);
  };

  const send = async () => {
    if (!reporter || !animal || !condition || !site || !position || sending)
      return;
    setSending(true);
    setSendError(null);
    pending.current ??= {
      clientId: newSightingId(reporter.id),
      seenAt: new Date().toISOString(),
    };
    const sighting: Sighting = {
      ...pending.current,
      animal,
      otherAnimal,
      condition,
      site,
      lat: position.lat,
      lng: position.lng,
      photos,
    };
    const alert = ALERT_ANIMALS.includes(animal);
    try {
      await sendSighting(sighting, headers());
      setConfirming(false);
      pending.current = null;
      setSent({ alert, later: false });
    } catch (error) {
      setConfirming(false);
      const code = error instanceof ReporterError ? error.code : 'unknown';
      const wait = waitReason(error);
      if (wait) {
        try {
          // No connection, or the server is busy: send it later.
          await keepSighting(reporter.id, sighting, wait);
          pending.current = null;
          setSent({ alert, later: true });
          // Kept for when they sign in again.
          if (code === 'unauthorized') await expire();
          return;
        } catch (keepError) {
          console.warn('Could not keep the sighting', keepError);
        }
      }
      if (code === 'unauthorized') {
        await expire();
        setSendError({ text: t('sighting.errors.signedOut'), signIn: true });
      } else if (code === 'network') {
        setSendError({ text: t('sighting.errors.network') });
      } else if (code === 'too_many') {
        setSendError({ text: t('sighting.errors.tooMany') });
      } else if (code === 'invalid') {
        setSendError({ text: t('sighting.errors.invalid') });
      } else {
        setSendError({ text: reporterErrorMessage(t, error) });
      }
    } finally {
      setSending(false);
    }
  };

  const startOver = () => {
    setAnimal(null);
    setOtherAnimal('');
    setCondition(null);
    setSite(null);
    setPhotos([]);
    setErrors({});
    setSendError(null);
    setSent(null);
    pending.current = null;
    // The map shows again and finds the phone's location on its own.
    setPosition(null);
  };

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/report');

  const animalOptions = ANIMALS.map((option) => ({
    value: option.value,
    label: t(`animals.${option.key}`),
  }));
  const shownAnimals =
    showAllAnimals ||
    (animal && ANIMALS.findIndex((a) => a.value === animal) >= COMMON_ANIMALS)
      ? animalOptions
      : animalOptions.slice(0, COMMON_ANIMALS);
  const conditionOptions = CONDITIONS.map((option) => ({
    value: option.value,
    label: t(`conditions.${option.key}`),
  }));
  const siteOptions = SITES.map((option) => ({
    value: option.value,
    label: t(`sites.${option.key}`),
  }));
  const isAlert = !!animal && ALERT_ANIMALS.includes(animal);

  const header = <ScreenHeader title={t('sighting.title')} onBack={goBack} />;

  if (!reporter) return null;

  if (reporter.status === 'suspended') {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        {header}
        <View style={styles.center}>
          <Text style={styles.errorText}>{t('report.suspended')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (sent) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        {header}
        <View style={styles.center} accessibilityLiveRegion="polite">
          <View style={[styles.doneIcon, sent.later && styles.keptIcon]}>
            <Ionicons
              name={sent.later ? 'time-outline' : 'checkmark'}
              size={40}
              color={Colors.onDark}
            />
          </View>
          <Text style={styles.doneTitle} accessibilityRole="header">
            {sent.later ? t('outbox.keptTitle') : t('sighting.sentTitle')}
          </Text>
          <Text style={styles.doneBody}>
            {sent.later
              ? Platform.OS === 'web'
                ? t('outbox.keptBodyWeb')
                : t('outbox.keptBody')
              : sent.alert
                ? t('sighting.sentAlertBody')
                : t('sighting.sentBody')}
          </Text>
          {sent.later && sent.alert ? (
            <View style={styles.urgent}>
              <View style={styles.urgentRow}>
                <Ionicons
                  name="warning-outline"
                  size={20}
                  color={Colors.error}
                />
                <Text style={styles.urgentText}>
                  {t('outbox.keptAlertBody')}
                </Text>
              </View>
              <Button
                label={t('report.callPolice')}
                variant="danger"
                icon={<Ionicons name="call" size={18} color={Colors.onDark} />}
                onPress={() =>
                  Linking.openURL('tel:100').catch(() => undefined)
                }
              />
            </View>
          ) : null}
          {sent.later ? (
            <Button
              label={t('outbox.seeWaiting')}
              variant="secondary"
              onPress={() => router.replace('/report/mine')}
              style={styles.doneButton}
            />
          ) : null}
          <Button
            label={t('sighting.another')}
            variant="secondary"
            onPress={startOver}
            style={styles.doneButton}
          />
          <Button
            label={t('sighting.done')}
            onPress={() => router.replace('/report')}
            style={styles.doneButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {header}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <LocationPicker
          value={position}
          onChange={(next) => {
            setPosition(next);
            setErrors((current) => ({ ...current, location: undefined }));
          }}
          error={errors.location}
          pinLabel={t('sighting.pinLabel')}
          mapLabel={t('sighting.mapLabel')}
          noneText={t('sighting.locationNone')}
          deniedText={t('sighting.locationDenied')}
          unavailableText={t('sighting.locationUnavailable')}
        />

        <View style={styles.form}>
          <ChoiceChips
            label={t('sighting.animal')}
            options={shownAnimals}
            value={animal}
            onChange={(value) => {
              setAnimal(value);
              setErrors((current) => ({ ...current, animal: undefined }));
            }}
            error={errors.animal}
          >
            {shownAnimals.length < animalOptions.length || showAllAnimals ? (
              <Pressable
                accessibilityRole="button"
                aria-expanded={showAllAnimals}
                onPress={() => setShowAllAnimals((value) => !value)}
                style={({ pressed }) => [
                  chipStyles.chip,
                  styles.moreChip,
                  pressed && styles.morePressed,
                ]}
              >
                <Text style={[chipStyles.chipText, styles.moreText]}>
                  {showAllAnimals ? t('sighting.fewer') : t('sighting.more')}
                </Text>
                <Ionicons
                  name={showAllAnimals ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={Colors.primary}
                />
              </Pressable>
            ) : null}
          </ChoiceChips>

          {animal === 'Others' ? (
            <FormField
              label={t('sighting.otherAnimal')}
              hint={t('sighting.otherAnimalHint')}
              value={otherAnimal}
              onChangeText={setOtherAnimal}
              maxLength={100}
              autoCapitalize="sentences"
            />
          ) : null}

          <ChoiceChips
            label={t('sighting.condition')}
            options={conditionOptions}
            value={condition}
            onChange={(value) => {
              setCondition(value);
              setErrors((current) => ({ ...current, condition: undefined }));
            }}
            error={errors.condition}
          />

          <ChoiceChips
            label={t('sighting.site')}
            options={siteOptions}
            value={site}
            onChange={(value) => {
              setSite(value);
              setErrors((current) => ({ ...current, site: undefined }));
            }}
            error={errors.site}
          />

          <PhotoPicker
            label={t('sighting.photos')}
            hint={t('sighting.photosHint')}
            photos={photos}
            onChange={setPhotos}
            max={MAX_PHOTOS}
            onBusyChange={setPreparing}
          />

          <View style={styles.privacy}>
            <Ionicons
              name="shield-checkmark-outline"
              size={18}
              color={Colors.primary}
            />
            <Text style={styles.privacyText}>{t('sighting.privacy')}</Text>
          </View>
          {isAlert ? (
            <View style={styles.alertNote}>
              <Ionicons
                name="notifications-outline"
                size={18}
                color={Colors.accentInk}
              />
              <Text style={styles.alertText}>{t('sighting.alertNote')}</Text>
            </View>
          ) : null}

          {sendError ? (
            <View style={styles.sendError} accessibilityLiveRegion="polite">
              <Text style={styles.errorText}>{sendError.text}</Text>
              {sendError.signIn ? (
                <Button
                  label={t('sighting.errors.signIn')}
                  onPress={() =>
                    router.push({
                      pathname: '/phone',
                      params: { next: SIGHTING_PATH },
                    })
                  }
                />
              ) : null}
            </View>
          ) : null}

          <Button
            label={t('sighting.send')}
            onPress={review}
            disabled={sending || preparing}
          />
        </View>
      </ScrollView>

      <Modal
        visible={confirming}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirming(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet} accessibilityViewIsModal>
            <Text style={styles.sheetTitle} accessibilityRole="header">
              {t('sighting.confirmTitle')}
            </Text>
            <Summary
              rows={[
                [
                  t('sighting.summaryAnimal'),
                  animal === 'Others' && otherAnimal.trim()
                    ? `${t('animals.other')}: ${otherAnimal.trim()}`
                    : (animalOptions.find((o) => o.value === animal)?.label ??
                      ''),
                ],
                [
                  t('sighting.summaryCondition'),
                  conditionOptions.find((o) => o.value === condition)?.label ??
                    '',
                ],
                [
                  t('sighting.summarySite'),
                  siteOptions.find((o) => o.value === site)?.label ?? '',
                ],
                [
                  t('sighting.summaryLocation'),
                  position
                    ? `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`
                    : '',
                ],
                [t('sighting.summaryPhotos'), String(photos.length)],
              ]}
            />
            {isAlert ? (
              <Text style={styles.sheetNote}>{t('sighting.alertNote')}</Text>
            ) : null}
            <Button
              label={
                sending ? t('sighting.sending') : t('sighting.confirmSend')
              }
              onPress={send}
              disabled={sending}
            />
            <Button
              label={t('sighting.confirmEdit')}
              variant="ghost"
              onPress={() => setConfirming(false)}
              disabled={sending}
              style={styles.sheetEdit}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Summary({ rows }: { rows: [string, string][] }) {
  return (
    <View style={styles.summary}>
      {rows.map(([label, value], index) => (
        <View
          key={label}
          style={[
            styles.summaryRow,
            index === rows.length - 1 && styles.summaryLast,
          ]}
        >
          <Text style={styles.summaryLabel}>{label}</Text>
          <Text style={styles.summaryValue}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.ground },
  content: {
    paddingBottom: 40,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  form: { paddingHorizontal: 20, paddingTop: 16 },
  moreChip: { borderStyle: 'dashed', borderColor: Colors.primary, gap: 4 },
  morePressed: { backgroundColor: Colors.primarySoft },
  moreText: { color: Colors.primary },
  privacy: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
  },
  privacyText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSoft,
  },
  alertNote: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentBg,
    borderWidth: 1,
    borderColor: Colors.accentLine,
  },
  alertText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.accentInk,
  },
  sendError: { marginTop: 16, gap: 10 },
  errorText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
    paddingHorizontal: 0,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 8,
  },
  doneIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  doneTitle: {
    fontFamily: Fonts.bold,
    fontSize: 24,
    lineHeight: 32,
    color: Colors.ink,
    textAlign: 'center',
  },
  doneBody: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
  doneButton: { alignSelf: 'stretch', marginTop: 8 },
  keptIcon: { backgroundColor: Colors.accentInk },
  urgent: {
    gap: 12,
    alignSelf: 'stretch',
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.errorLine,
    backgroundColor: Colors.errorBg,
  },
  urgentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  urgentText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,59,36,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: 20,
    paddingBottom: 32,
    gap: 12,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  sheetTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    lineHeight: 30,
    color: Colors.ink,
  },
  sheetNote: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.accentInk,
  },
  sheetEdit: { marginTop: -4 },
  summary: {
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  summaryLast: { borderBottomWidth: 0 },
  summaryLabel: {
    width: 96,
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.muted,
  },
  summaryValue: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.ink,
  },
});
