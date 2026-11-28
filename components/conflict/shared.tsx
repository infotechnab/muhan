import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import Colors, { Fonts } from '@/constants/Colors';
import ChoiceChips from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import SelectField from '@/components/form/SelectField';
import { GENDERS } from '@/lib/conflict';
import type { AddressFields, ConflictDraft } from '@/lib/conflict';
import {
  childrenOf,
  DISTRICTS,
  MUNICIPALITIES,
  Place,
  placeName,
  PROVINCES,
} from '@/lib/places';

export interface StepProps {
  draft: ConflictDraft;
  update: (patch: Partial<ConflictDraft>) => void;
  /** The message to show under a field, or null. */
  problem: (key: string) => string | null;
}

/** A translation looked up by a key built at run time. */
export const dynamicT = (t: TFunction, key: string): string =>
  (t as unknown as (key: string) => string)(key);

/** An option list with its labels in the app's language. */
export function useOptions() {
  const { t } = useTranslation();
  return <V extends string>(
    list: readonly { value: V; key: string }[],
    group: string,
  ) =>
    list.map((option) => ({
      value: option.value,
      label: dynamicT(t, `conflict.options.${group}.${option.key}`),
    }));
}

/** Plain values shown as they are, such as counts. */
export const plain = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }));

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text style={styles.section} accessibilityRole="header">
      {children}
    </Text>
  );
}

/** Province, district, municipality, ward, tole and house number. */
export function AddressBlock({
  value,
  onChange,
  problem,
  prefix,
}: {
  value: AddressFields;
  onChange: (value: AddressFields) => void;
  problem: (key: string) => string | null;
  prefix: string;
}) {
  const { t, i18n } = useTranslation();
  const name = (place: Place) => placeName(place, i18n.language);
  const provinces = PROVINCES.map((p) => ({
    value: String(p.id),
    label: name(p),
  }));
  const districts = childrenOf(DISTRICTS, value.provinceId)
    .map((d) => ({ value: d.id, label: name(d) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const municipalities = childrenOf(MUNICIPALITIES, value.districtId)
    .map((m) => ({ value: m.id, label: name(m) }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <View>
      <ChoiceChips
        label={t('conflict.address.province')}
        options={provinces}
        value={value.provinceId === null ? null : String(value.provinceId)}
        onChange={(id) =>
          onChange({
            ...value,
            provinceId: Number(id),
            districtId: null,
            municipalityId: null,
          })
        }
        error={problem(`${prefix}.provinceId`)}
      />
      <SelectField
        label={t('conflict.address.district')}
        placeholder={t('conflict.address.districtPick')}
        disabledText={t('conflict.address.districtFirst')}
        options={districts}
        value={value.districtId}
        onChange={(id) =>
          onChange({ ...value, districtId: id, municipalityId: null })
        }
        error={problem(`${prefix}.districtId`)}
      />
      <SelectField
        label={t('conflict.address.municipality')}
        placeholder={t('conflict.address.municipalityPick')}
        disabledText={t('conflict.address.municipalityFirst')}
        options={municipalities}
        value={value.municipalityId}
        onChange={(id) => onChange({ ...value, municipalityId: id })}
        error={problem(`${prefix}.municipalityId`)}
      />
      <View style={styles.row}>
        <View style={styles.ward}>
          <FormField
            label={t('conflict.address.ward')}
            value={value.ward}
            onChangeText={(ward) =>
              onChange({ ...value, ward: ward.replace(/\D/g, '') })
            }
            keyboardType="number-pad"
            maxLength={2}
            error={problem(`${prefix}.ward`)}
          />
        </View>
        <View style={styles.house}>
          <FormField
            label={t('conflict.address.house')}
            hint={t('form.optional')}
            value={value.house}
            onChangeText={(house) => onChange({ ...value, house })}
            maxLength={50}
          />
        </View>
      </View>
      <FormField
        label={t('conflict.address.tole')}
        hint={t('form.optional')}
        value={value.tole}
        onChangeText={(tole) => onChange({ ...value, tole })}
        maxLength={100}
        autoCapitalize="words"
      />
    </View>
  );
}

/** First name, surname and (when asked) gender. */
export function PersonBlock({
  value,
  onChange,
  problem,
  prefix,
  title,
  withGender = true,
  genderOptional = false,
}: {
  value: { firstName: string; lastName: string; gender: string | null };
  onChange: (
    patch: Partial<{
      firstName: string;
      lastName: string;
      gender: string | null;
    }>,
  ) => void;
  problem: (key: string) => string | null;
  prefix: string;
  title?: string;
  withGender?: boolean;
  genderOptional?: boolean;
}) {
  const { t } = useTranslation();
  const options = useOptions();
  return (
    <View>
      {title ? <SectionTitle>{title}</SectionTitle> : null}
      <View style={styles.row}>
        <View style={styles.half}>
          <FormField
            label={t('conflict.person.firstName')}
            value={value.firstName}
            onChangeText={(firstName) => onChange({ firstName })}
            maxLength={100}
            autoCapitalize="words"
            autoComplete="off"
            error={problem(`${prefix}.firstName`)}
          />
        </View>
        <View style={styles.half}>
          <FormField
            label={t('conflict.person.lastName')}
            value={value.lastName}
            onChangeText={(lastName) => onChange({ lastName })}
            maxLength={100}
            autoCapitalize="words"
            autoComplete="off"
            error={problem(`${prefix}.lastName`)}
          />
        </View>
      </View>
      {withGender ? (
        <ChoiceChips
          label={t('conflict.person.gender')}
          hint={genderOptional ? t('form.optional') : undefined}
          options={options(GENDERS, 'genders')}
          value={value.gender}
          onChange={(gender) => onChange({ gender })}
          onClear={
            genderOptional ? () => onChange({ gender: null }) : undefined
          }
          error={problem(`${prefix}.gender`)}
        />
      ) : null}
    </View>
  );
}

export const stepStyles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingTop: 16 },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    marginBottom: 12,
  },
});

const styles = StyleSheet.create({
  section: {
    fontFamily: Fonts.bold,
    fontSize: 19,
    lineHeight: 26,
    color: Colors.primaryDark,
    marginTop: 8,
    marginBottom: 14,
  },
  row: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  half: { flexGrow: 1, flexBasis: 140 },
  ward: { flexBasis: 120, flexGrow: 0 },
  house: { flexGrow: 1, flexBasis: 140 },
});
