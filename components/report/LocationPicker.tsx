import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts } from '@/constants/Colors';
import Button from '@/components/Button';
import LocationMap from '@/components/map/LocationMap';
import type { LocationMapProps } from '@/components/map/types';

/** The middle of Nepal, until the phone's location is known. */
const NEPAL = { lat: 28.3949, lng: 84.124, zoom: 7 };
const LOCATION_TIMEOUT_MS = 20000;

export type PinnedLocation = {
  lat: number;
  lng: number;
  accuracy: number | null;
  source: 'gps' | 'map';
};
type LocationState = 'locating' | 'ready' | 'denied' | 'unavailable';

export interface LocationPickerHandle {
  /** Finds the phone's location again and moves the pin there. */
  relocate(): void;
}

interface LocationPickerProps {
  value: PinnedLocation | null;
  onChange: (value: PinnedLocation) => void;
  /** Look for the phone's location as soon as the map shows. */
  locateOnStart?: boolean;
  error?: string | null;
  /** Spoken name of the pin, e.g. "Sighting location". */
  pinLabel: string;
  /** Spoken description of the map. */
  mapLabel: string;
  /** Texts that say where to put the pin. */
  noneText: string;
  deniedText: string;
  unavailableText: string;
}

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

/**
 * A map with a pin, set from the phone's location or by tapping or
 * dragging. Location is asked for only while this is on screen.
 */
const LocationPicker = forwardRef<LocationPickerHandle, LocationPickerProps>(
  function LocationPicker(
    {
      value,
      onChange,
      locateOnStart = true,
      error,
      pinLabel,
      mapLabel,
      noneText,
      deniedText,
      unavailableText,
    },
    ref,
  ) {
    const { t } = useTranslation();
    const [target, setTarget] = useState<LocationMapProps['target']>(
      value
        ? { lat: value.lat, lng: value.lng, zoom: 16, revision: Date.now() }
        : null,
    );
    const [locationState, setLocationState] = useState<LocationState>(
      value ? 'ready' : 'locating',
    );
    const [canAskAgain, setCanAskAgain] = useState(true);
    const [mapFailed, setMapFailed] = useState(false);
    // A pin placed by hand (or kept from a saved report) isn't moved by a
    // location fix that arrives later.
    const movedByHand = useRef(value !== null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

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
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          }),
          LOCATION_TIMEOUT_MS,
        ).catch(() =>
          Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 }),
        );
        if (!fix) {
          setLocationState('unavailable');
          return;
        }
        setLocationState('ready');
        if (movedByHand.current && !fromButton) return;
        movedByHand.current = false;
        const accuracy =
          typeof fix.coords.accuracy === 'number' ? fix.coords.accuracy : null;
        onChangeRef.current({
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
      } catch (failure) {
        console.warn('Could not get location', failure);
        setLocationState('unavailable');
      }
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        relocate() {
          movedByHand.current = false;
          locate(true);
        },
      }),
      [locate],
    );

    useEffect(() => {
      if (locateOnStart && !value) locate(false);
      else setLocationState('ready');
      // Only when the map first shows.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const onMapMove = useCallback((lat: number, lng: number) => {
      movedByHand.current = true;
      onChangeRef.current({ lat, lng, accuracy: null, source: 'map' });
    }, []);

    const allowLocation = () => {
      if (canAskAgain || Platform.OS === 'web') locate(true);
      else Linking.openSettings().catch(() => undefined);
    };

    let locationText: string;
    if (value?.source === 'map') locationText = t('place.locationMap');
    else if (value?.source === 'gps')
      locationText =
        value.accuracy !== null
          ? t('place.locationGps', {
              meters: Math.max(1, Math.round(value.accuracy)),
            })
          : t('place.locationGpsNoAccuracy');
    else if (locationState === 'locating') locationText = t('place.locating');
    else locationText = noneText;

    return (
      <View>
        <View style={styles.mapCard}>
          <LocationMap
            initial={NEPAL}
            target={target}
            pinLabel={pinLabel}
            label={mapLabel}
            onMove={onMapMove}
            onStatus={(status) => setMapFailed(status === 'error')}
            style={styles.map}
          />
          <View style={styles.mapPill} pointerEvents="none">
            {locationState === 'locating' && !value ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons
                name={value ? 'location' : 'location-outline'}
                size={16}
                color={value ? Colors.primary : Colors.muted}
              />
            )}
            <Text style={styles.mapPillText} accessibilityLiveRegion="polite">
              {locationText}
            </Text>
          </View>
        </View>

        <View style={styles.locationRow}>
          <Text style={styles.coordinates} selectable>
            {value ? `${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}` : ''}
          </Text>
          {locationState === 'denied' ? (
            <Button
              label={t('place.allowLocation')}
              variant="ghost"
              icon={<Ionicons name="locate" size={18} color={Colors.primary} />}
              onPress={allowLocation}
            />
          ) : (
            <Button
              label={t('place.useMyLocation')}
              variant="ghost"
              icon={<Ionicons name="locate" size={18} color={Colors.primary} />}
              onPress={() => locate(true)}
              disabled={locationState === 'locating'}
            />
          )}
        </View>
        {locationState === 'denied' ? (
          <Text style={styles.note}>{deniedText}</Text>
        ) : null}
        {locationState === 'unavailable' && !value ? (
          <Text style={styles.note}>{unavailableText}</Text>
        ) : null}
        {mapFailed ? (
          <Text style={styles.note}>{t('place.mapError')}</Text>
        ) : null}
        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
      </View>
    );
  },
);

export default LocationPicker;

const styles = StyleSheet.create({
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
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
    paddingHorizontal: 20,
  },
});
