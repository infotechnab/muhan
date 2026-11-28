import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { Photo, preparePhoto } from '@/lib/sighting';

interface PhotoPickerProps {
  label: string;
  hint?: string;
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
  max: number;
  /** Reports "busy" while photos are being made ready. */
  onBusyChange?: (busy: boolean) => void;
}

/**
 * Photos taken with the camera (on phones) or chosen from the gallery.
 * Each is made smaller and saved again as JPEG, which drops its EXIF data.
 */
export default function PhotoPicker({
  label,
  hint,
  photos,
  onChange,
  max,
  onBusyChange,
}: PhotoPickerProps) {
  const { t } = useTranslation();
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setBusy = (busy: boolean) => {
    setPreparing(busy);
    onBusyChange?.(busy);
  };

  const add = async (useCamera: boolean) => {
    if (photos.length >= max || preparing) return;
    setError(null);
    try {
      if (useCamera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setError(t('photos.cameraDenied'));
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
            selectionLimit: max - photos.length,
          });
      if (result.canceled) return;
      setBusy(true);
      const ready: Photo[] = [];
      for (const asset of result.assets.slice(0, max - photos.length)) {
        ready.push(await preparePhoto(asset));
      }
      onChange([...photos, ...ready].slice(0, max));
    } catch (failure) {
      console.warn('Could not add photo', failure);
      setError(t('photos.photoError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <View style={styles.photos}>
        {photos.map((photo, index) => (
          <View key={photo.uri} style={styles.photo}>
            <Image
              source={{ uri: photo.uri }}
              style={styles.photoImage}
              accessibilityLabel={t('photos.photoLabel', { number: index + 1 })}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('photos.removePhoto', {
                number: index + 1,
              })}
              onPress={() => onChange(photos.filter((_, i) => i !== index))}
              hitSlop={6}
              style={styles.remove}
            >
              <Ionicons name="close" size={16} color={Colors.onDark} />
            </Pressable>
          </View>
        ))}
        {preparing ? (
          <View style={[styles.photo, styles.preparing]}>
            <ActivityIndicator
              color={Colors.primary}
              accessibilityLabel={t('photos.preparing')}
            />
          </View>
        ) : null}
      </View>
      {photos.length < max ? (
        <View style={styles.buttons}>
          {Platform.OS !== 'web' ? (
            <Button
              label={t('photos.takePhoto')}
              variant="secondary"
              icon={
                <Ionicons
                  name="camera-outline"
                  size={20}
                  color={Colors.primary}
                />
              }
              onPress={() => add(true)}
              disabled={preparing}
              style={styles.button}
            />
          ) : null}
          <Button
            label={t('photos.choosePhoto')}
            variant="secondary"
            icon={
              <Ionicons
                name="images-outline"
                size={20}
                color={Colors.primary}
              />
            }
            onPress={() => add(false)}
            disabled={preparing}
            style={styles.button}
          />
        </View>
      ) : null}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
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
  preparing: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  remove: {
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
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 8,
  },
  button: { flexGrow: 1, flexBasis: 140 },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
});
