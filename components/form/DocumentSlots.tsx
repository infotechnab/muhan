import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { Attachment, MAX_PDF_BYTES } from '@/lib/conflict';
import { preparePhoto } from '@/lib/sighting';

interface DocumentSlotsProps<K extends string> {
  label: string;
  hint?: string;
  slots: readonly { key: K; label: string }[];
  files: Partial<Record<K, Attachment>>;
  onChange: (files: Partial<Record<K, Attachment>>) => void;
}

type Source = 'camera' | 'gallery' | 'pdf';

/**
 * Supporting documents, one per kind (a hospital bill, a police report…):
 * a photo of the paper, or a PDF.
 */
export default function DocumentSlots<K extends string>({
  label,
  hint,
  slots,
  files,
  onChange,
}: DocumentSlotsProps<K>) {
  const { t } = useTranslation();
  const [choosingFor, setChoosingFor] = useState<K | null>(null);
  const [busy, setBusy] = useState<K | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = async (slot: K, source: Source) => {
    setChoosingFor(null);
    setError(null);
    try {
      let file: Attachment | null = null;
      if (source === 'pdf') {
        const result = await DocumentPicker.getDocumentAsync({
          type: 'application/pdf',
          copyToCacheDirectory: true,
          multiple: false,
        });
        if (result.canceled || !result.assets[0]) return;
        const asset = result.assets[0];
        if (asset.mimeType && asset.mimeType !== 'application/pdf') {
          setError(t('form.documents.notPdf'));
          return;
        }
        if (asset.size && asset.size > MAX_PDF_BYTES) {
          setError(
            t('form.documents.tooBig', { mb: MAX_PDF_BYTES / 1024 / 1024 }),
          );
          return;
        }
        file = {
          uri: asset.uri,
          name: asset.name,
          type: 'application/pdf',
          size: asset.size ?? null,
        };
      } else {
        if (source === 'camera') {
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
        const result =
          source === 'camera'
            ? await ImagePicker.launchCameraAsync(options)
            : await ImagePicker.launchImageLibraryAsync(options);
        if (result.canceled || !result.assets[0]) return;
        setBusy(slot);
        const photo = await preparePhoto(result.assets[0]);
        file = {
          uri: photo.uri,
          name: `${slot}.jpg`,
          type: 'image/jpeg',
          size: null,
          width: photo.width,
          height: photo.height,
        };
      }
      onChange({ ...files, [slot]: file });
    } catch (failure) {
      console.warn('Could not add document', failure);
      setError(t('form.documents.error'));
    } finally {
      setBusy(null);
    }
  };

  const remove = (slot: K) => {
    const next = { ...files };
    delete next[slot];
    onChange(next);
  };

  const choosing = slots.find((slot) => slot.key === choosingFor);

  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <View style={styles.list}>
        {slots.map((slot, index) => {
          const file = files[slot.key];
          return (
            <View
              key={slot.key}
              style={[styles.row, index === slots.length - 1 && styles.rowLast]}
            >
              <View style={styles.preview}>
                {busy === slot.key ? (
                  <ActivityIndicator
                    color={Colors.primary}
                    accessibilityLabel={t('photos.preparing')}
                  />
                ) : file?.type === 'image/jpeg' ? (
                  <Image
                    source={{ uri: file.uri }}
                    style={styles.thumb}
                    accessibilityLabel={slot.label}
                  />
                ) : (
                  <Ionicons
                    name={file ? 'document-text' : 'document-outline'}
                    size={24}
                    color={file ? Colors.primary : Colors.muted}
                  />
                )}
              </View>
              <View style={styles.text}>
                <Text style={styles.slotLabel}>{slot.label}</Text>
                <Text style={styles.slotState} numberOfLines={1}>
                  {file
                    ? file.type === 'application/pdf'
                      ? file.name
                      : t('form.documents.photoAdded')
                    : t('form.documents.none')}
                </Text>
              </View>
              {file ? (
                <Button
                  label={t('form.documents.remove')}
                  variant="ghost"
                  onPress={() => remove(slot.key)}
                />
              ) : (
                <Button
                  label={t('form.documents.add')}
                  variant="ghost"
                  icon={
                    <Ionicons name="add" size={18} color={Colors.primary} />
                  }
                  onPress={() => setChoosingFor(slot.key)}
                  disabled={busy !== null}
                />
              )}
            </View>
          );
        })}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <Modal
        visible={choosing !== undefined}
        transparent
        animationType="fade"
        onRequestClose={() => setChoosingFor(null)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setChoosingFor(null)}
          accessibilityLabel={t('form.cancel')}
        >
          <Pressable
            style={styles.sheet}
            accessibilityViewIsModal
            onPress={() => undefined}
          >
            <Text style={styles.sheetTitle} accessibilityRole="header">
              {choosing?.label}
            </Text>
            {choosing ? (
              <>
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
                    onPress={() => pick(choosing.key, 'camera')}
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
                  onPress={() => pick(choosing.key, 'gallery')}
                />
                <Button
                  label={t('form.documents.choosePdf')}
                  variant="secondary"
                  icon={
                    <Ionicons
                      name="document-outline"
                      size={20}
                      color={Colors.primary}
                    />
                  }
                  onPress={() => pick(choosing.key, 'pdf')}
                />
                <Button
                  label={t('form.cancel')}
                  variant="ghost"
                  onPress={() => setChoosingFor(null)}
                />
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 22 },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
    marginBottom: 4,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    marginBottom: 10,
  },
  list: {
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  rowLast: { borderBottomWidth: 0 },
  preview: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
    overflow: 'hidden',
  },
  thumb: { width: '100%', height: '100%' },
  text: { flex: 1 },
  slotLabel: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.ink,
  },
  slotState: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.error,
    marginTop: 8,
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
    gap: 10,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  sheetTitle: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    lineHeight: 28,
    color: Colors.ink,
    marginBottom: 4,
  },
});
