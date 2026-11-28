import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import {
  CONFLICT_ANIMALS,
  ConflictDraft,
  ConflictFiles,
  documentCount,
  StepId,
} from '@/lib/conflict';
import { formatDateTime } from '@/lib/dates';
import { DISTRICTS, findPlace, MUNICIPALITIES, placeName } from '@/lib/places';
import { dynamicT, stepStyles } from './shared';

export default function ReviewStep({
  draft,
  files,
  goTo,
}: {
  draft: ConflictDraft;
  files: ConflictFiles;
  goTo: (step: StepId) => void;
}) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  const animal = CONFLICT_ANIMALS.find((a) => a.value === draft.animal);
  const animalText =
    draft.animal === 'Others' && draft.otherAnimal.trim()
      ? `${t('animals.other')}: ${draft.otherAnimal.trim()}`
      : animal
        ? dynamicT(t, `animals.${animal.key}`)
        : '';
  // Written the Nepali way: tole, municipality-ward, district.
  const municipality = placeName(
    findPlace(MUNICIPALITIES, draft.place.municipalityId),
    language,
  );
  const ward = draft.place.ward.trim();
  const where = [
    draft.place.tole.trim(),
    municipality && ward ? `${municipality}-${ward}` : municipality,
    placeName(findPlace(DISTRICTS, draft.place.districtId), language),
  ]
    .filter(Boolean)
    .join(', ');

  const rows: { label: string; value: string; step: StepId }[] = [
    {
      label: t('conflict.review.when'),
      value: draft.occurredAt
        ? formatDateTime(new Date(draft.occurredAt), language)
        : '',
      step: 'when',
    },
    { label: t('conflict.review.where'), value: where, step: 'when' },
    {
      label: t('conflict.review.animal'),
      value: draft.count ? `${animalText} (${draft.count})` : animalText,
      step: 'animal',
    },
    {
      label: t('conflict.review.harmed'),
      value: draft.damage.map((d) => t(`conflict.steps.${d}`)).join(', '),
      step: 'damage',
    },
    {
      label: t('conflict.review.files'),
      value: [
        t('conflict.review.photos', { count: files.photos.length }),
        t('conflict.review.documents', {
          count: documentCount(draft, files),
        }),
      ].join(', '),
      step: 'more',
    },
    {
      label: t('conflict.review.reporter'),
      value: `${draft.informer.firstName} ${draft.informer.lastName}, ${draft.informer.phone}`,
      step: 'more',
    },
  ];

  return (
    <View style={stepStyles.body}>
      <Text style={styles.intro}>{t('conflict.review.intro')}</Text>
      <View style={styles.summary}>
        {rows.map((row, index) => (
          <View
            key={row.label}
            style={[styles.row, index === rows.length - 1 && styles.rowLast]}
          >
            <View style={styles.rowText}>
              <Text style={styles.label}>{row.label}</Text>
              <Text style={styles.value}>{row.value}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('conflict.review.edit')}: ${row.label}`}
              onPress={() => goTo(row.step)}
              hitSlop={6}
              style={({ pressed }) => [
                styles.edit,
                pressed && styles.editPressed,
              ]}
            >
              <Text style={styles.editText}>{t('conflict.review.edit')}</Text>
            </Pressable>
          </View>
        ))}
      </View>
      <View style={styles.privacy}>
        <Ionicons
          name="shield-checkmark-outline"
          size={18}
          color={Colors.primary}
        />
        <Text style={styles.privacyText}>{t('conflict.review.privacy')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    marginBottom: 12,
  },
  summary: {
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  rowLast: { borderBottomWidth: 0 },
  rowText: { flex: 1 },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  value: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  edit: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPressed: { backgroundColor: Colors.primarySoft },
  editText: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.primary },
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
});
