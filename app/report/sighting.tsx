import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import ChoiceChips, { chipStyles } from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import LocationMap from '@/components/map/LocationMap';
import type { LocationMapProps } from '@/components/map/types';
import { useReporter } from '@/context/ReporterContext';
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
  Photo,
  preparePhoto,
  sendSighting,
  SiteValue,
  SITES,
} from '@/lib/sighting';

const SIGHTING_PATH = '/report/sighting';
/** The middle of Nepal, until the phone's location is known. */
const NEPAL = { lat: 28.3949, lng: 84.124, zoom: 7 };
const LOCATION_TIMEOUT_MS = 20000;

type Position = {
  lat: number;
  lng: number;
  accuracy: number | null;
  source: 'gps' | 'map';
};
type LocationState = 'locating' | 'ready' | 'denied' | 'unavailable';
type Errors = Partial<
  Record<'animal' | 'condition' | 'site' | 'location', string>
>;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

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
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [position, setPosition] = useState<Position | null>(null);
  const [target, setTarget] = useState<LocationMapProps['target']>(null);
  const [locationState, setLocationState] = useState<LocationState>('locating');
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [mapFailed, setMapFailed] = useState(false);
  const movedByHand = useRef(false);

  const [errors, setErrors] = useState<Errors>({});
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<{
    text: string;
    signIn?: boolean;
  } | null>(null);
  const [sent, setSent] = useState<{ alert: boolean } | null>(null);

  // Reporting needs the phone sign-in.
  useEffect(() => {
    if (!isLoading && !reporter)
      router.replace({ pathname: '/phone', params: { next: SIGHTING_PATH } });
  }, [isLoading, reporter]);

  const locate = useCallback(async (fromButton: boolean) => {
    setLocationState('locating');
    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) {
        permission = await Location.requestForegroundPermissionsAsync();
      }
      if (!permission.granted) {
        setCanAskAgain(permission.canAskAgain);
        setLocationState('denied');
        return;
      }
      const fix = await withTimeout(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        LOCATION_TIMEOUT_MS,
      ).catch(() =>
        Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 }),
      );
      if (!fix) {
        setLocationState('unavailable');
        return;
      }
      setLocationState('ready');
      // A late fix must not move a pin the person already placed.
      if (movedByHand.current && !fromButton) return;
      movedByHand.current = false;
      const accuracy =
        typeof fix.coords.accuracy === 'number' ? fix.coords.accuracy : null;
      setPosition({
        lat: fix.coords.latitude,
        lng: fix.coords.longitude,
        accuracy,
        source: 'gps',
      });
      setTarget({
        lat: fix.coords.latitude,
        lng: fix.coords.longitude,
        accuracy: accuracy ?? undefined,
        zoom: 16,
        revision: Date.now(),
      });
      setErrors((current) => ({ ...current, location: undefined }));
    } catch (error) {
      console.warn('Could not get location', error);
      setLocationState('unavailable');
    }
  }, []);

  useEffect(() => {
    if (reporter) locate(false);
    // Only when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reporter?.id]);

  const onMapMove = useCallback((lat: number, lng: number) => {
    movedByHand.current = true;
    setPosition({ lat, lng, accuracy: null, source: 'map' });
    setErrors((current) => ({ ...current, location: undefined }));
  }, []);

  const allowLocation = () => {
    if (canAskAgain || Platform.OS === 'web') locate(true);
    else Linking.openSettings().catch(() => undefined);
  };

  const addPhotos = async (useCamera: boolean) => {
    if (photos.length >= MAX_PHOTOS || preparing) return;
    setPhotoError(null);
    try {
      if (useCamera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setPhotoError(t('sighting.cameraDenied'));
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 1,
        exif: false,
      };
      const result = useCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync({
            ...options,
            allowsMultipleSelection: true,
            selectionLimit: MAX_PHOTOS - photos.length,
          });
      if (result.canceled) return;
      setPreparing(true);
      const ready: Photo[] = [];
      for (const asset of result.assets.slice(0, MAX_PHOTOS - photos.length)) {
        ready.push(await preparePhoto(asset));
      }
      setPhotos((current) => [...current, ...ready].slice(0, MAX_PHOTOS));
    } catch (error) {
      console.warn('Could not add photo', error);
      setPhotoError(t('sighting.photoError'));
    } finally {
      setPreparing(false);
    }
  };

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
    if (!animal || !condition || !site || !position || sending) return;
    setSending(true);
    setSendError(null);
    try {
      await sendSighting(
        {
          animal,
          otherAnimal,
          condition,
          site,
          lat: position.lat,
          lng: position.lng,
          photos,
        },
        headers(),
      );
      setConfirming(false);
      setSent({ alert: ALERT_ANIMALS.includes(animal) });
    } catch (error) {
      setConfirming(false);
      const code = error instanceof ReporterError ? error.code : 'unknown';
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
    movedByHand.current = false;
    locate(true);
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

  let locationText: string;
  if (position?.source === 'map') locationText = t('sighting.locationMap');
  else if (position?.source === 'gps')
    locationText =
      position.accuracy !== null
        ? t('sighting.locationGps', {
            meters: Math.max(1, Math.round(position.accuracy)),
          })
        : t('sighting.locationGpsNoAccuracy');
  else if (locationState === 'locating') locationText = t('sighting.locating');
  else locationText = t('sighting.locationNone');

  const header = (
    <View style={styles.header}>
      <Pressable
        onPress={goBack}
        accessibilityRole="button"
        accessibilityLabel={t('phone.back')}
        hitSlop={8}
        style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
      >
        <Ionicons name="chevron-back" size={24} color={Colors.inkSoft} />
      </Pressable>
      <Text
        style={styles.headerTitle}
        accessibilityRole="header"
        numberOfLines={1}
      >
        {t('sighting.title')}
      </Text>
    </View>
  );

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
          <View style={styles.doneIcon}>
            <Ionicons name="checkmark" size={40} color={Colors.onDark} />
          </View>
          <Text style={styles.doneTitle} accessibilityRole="header">
            {t('sighting.sentTitle')}
          </Text>
          <Text style={styles.doneBody}>
            {sent.alert ? t('sighting.sentAlertBody') : t('sighting.sentBody')}
          </Text>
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
        <View style={styles.mapCard}>
          <LocationMap
            initial={NEPAL}
            target={target}
            pinLabel={t('sighting.pinLabel')}
            label={t('sighting.mapLabel')}
            onMove={onMapMove}
            onStatus={(status) => setMapFailed(status === 'error')}
            style={styles.map}
          />
          <View style={styles.mapPill} pointerEvents="none">
            {locationState === 'locating' && !position ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons
                name={position ? 'location' : 'location-outline'}
                size={16}
                color={position ? Colors.primary : Colors.muted}
              />
            )}
            <Text style={styles.mapPillText} accessibilityLiveRegion="polite">
              {locationText}
            </Text>
          </View>
        </View>

        <View style={styles.locationRow}>
          <Text style={styles.coordinates} selectable>
            {position
              ? `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`
              : ''}
          </Text>
          {locationState === 'denied' ? (
            <Button
              label={t('sighting.allowLocation')}
              variant="ghost"
              icon={<Ionicons name="locate" size={18} color={Colors.primary} />}
              onPress={allowLocation}
            />
          ) : (
            <Button
              label={t('sighting.useMyLocation')}
              variant="ghost"
              icon={<Ionicons name="locate" size={18} color={Colors.primary} />}
              onPress={() => locate(true)}
              disabled={locationState === 'locating'}
            />
          )}
        </View>
        {locationState === 'denied' ? (
          <Text style={styles.note}>{t('sighting.locationDenied')}</Text>
        ) : null}
        {locationState === 'unavailable' && !position ? (
          <Text style={styles.note}>{t('sighting.locationUnavailable')}</Text>
        ) : null}
        {mapFailed ? (
          <Text style={styles.note}>{t('sighting.mapError')}</Text>
        ) : null}
        {errors.location ? (
          <Text style={styles.errorText} accessibilityLiveRegion="polite">
            {errors.location}
          </Text>
        ) : null}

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
                accessibilityState={{ expanded: showAllAnimals }}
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

          <Text style={styles.sectionLabel}>{t('sighting.photos')}</Text>
          <Text style={styles.hint}>{t('sighting.photosHint')}</Text>
          <View style={styles.photos}>
            {photos.map((photo, index) => (
              <View key={photo.uri} style={styles.photo}>
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.photoImage}
                  accessibilityLabel={t('sighting.photoLabel', {
                    number: index + 1,
                  })}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('sighting.removePhoto', {
                    number: index + 1,
                  })}
                  onPress={() =>
                    setPhotos((current) =>
                      current.filter((_, i) => i !== index),
                    )
                  }
                  hitSlop={6}
                  style={styles.removePhoto}
                >
                  <Ionicons name="close" size={16} color={Colors.onDark} />
                </Pressable>
              </View>
            ))}
            {preparing ? (
              <View style={[styles.photo, styles.photoPreparing]}>
                <ActivityIndicator
                  color={Colors.primary}
                  accessibilityLabel={t('sighting.preparing')}
                />
              </View>
            ) : null}
          </View>
          {photos.length < MAX_PHOTOS ? (
            <View style={styles.photoButtons}>
              {Platform.OS !== 'web' ? (
                <Button
                  label={t('sighting.takePhoto')}
                  variant="secondary"
                  icon={
                    <Ionicons
                      name="camera-outline"
                      size={20}
                      color={Colors.primary}
                    />
                  }
                  onPress={() => addPhotos(true)}
                  disabled={preparing}
                  style={styles.photoButton}
                />
              ) : null}
              <Button
                label={t('sighting.choosePhoto')}
                variant="secondary"
                icon={
                  <Ionicons
                    name="images-outline"
                    size={20}
                    color={Colors.primary}
                  />
                }
                onPress={() => addPhotos(false)}
                disabled={preparing}
                style={styles.photoButton}
              />
            </View>
          ) : null}
          {photoError ? (
            <Text style={styles.errorText} accessibilityLiveRegion="polite">
              {photoError}
            </Text>
          ) : null}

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
  header: {
    height: 56,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPressed: { backgroundColor: Colors.primarySoft },
  headerTitle: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.ink,
  },
  content: {
    paddingBottom: 40,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  mapCard: { height: 260, backgroundColor: Colors.primaryTint },
  map: { flex: 1 },
  mapPill: {
    position: 'absolute',
    left: 12,
    right: 60,
    bottom: 26,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  mapPillText: {
    flexShrink: 1,
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 8,
    paddingTop: 4,
  },
  coordinates: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.accentInk,
    paddingHorizontal: 20,
  },
  form: { paddingHorizontal: 20, paddingTop: 16 },
  moreChip: { borderStyle: 'dashed', borderColor: Colors.primary, gap: 4 },
  morePressed: { backgroundColor: Colors.primarySoft },
  moreText: { color: Colors.primary },
  sectionLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    marginBottom: 10,
  },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photo: {
    width: 96,
    height: 96,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginBottom: 10,
  },
  photoImage: { width: '100%', height: '100%' },
  photoPreparing: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  removePhoto: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(23,32,26,0.75)',
  },
  photoButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 8,
  },
  photoButton: { flexGrow: 1, flexBasis: 140 },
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
