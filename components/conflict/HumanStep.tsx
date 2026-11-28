import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import ChoiceChips from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import {
  ConflictDraft,
  EDUCATION,
  ETHNICITIES,
  HEALTH,
  INJURIES,
  OCCUPATIONS,
} from '@/lib/conflict';
import {
  AddressBlock,
  PersonBlock,
  SectionTitle,
  StepProps,
  stepStyles,
  useOptions,
} from './shared';

export default function HumanStep({ draft, update, problem }: StepProps) {
  const { t } = useTranslation();
  const options = useOptions();
  const h = draft.human;
  const set = (patch: Partial<ConflictDraft['human']>) =>
    update({ human: { ...h, ...patch } });
  const optional = t('form.optional');

  return (
    <View style={stepStyles.body}>
      <PersonBlock value={h} onChange={set} problem={problem} prefix="human" />
      <FormField
        label={t('conflict.person.age')}
        value={h.age}
        onChangeText={(age) => set({ age: age.replace(/\D/g, '') })}
        keyboardType="number-pad"
        maxLength={3}
        error={problem('human.age')}
      />
      <ChoiceChips
        label={t('conflict.human.injury')}
        options={options(INJURIES, 'injuries')}
        value={h.injury}
        onChange={(injury) => set({ injury })}
        error={problem('human.injury')}
      />
      {h.injury && h.injury !== 'Dead' ? (
        <>
          <FormField
            label={t('conflict.human.treatmentPlace')}
            hint={optional}
            value={h.treatmentPlace}
            onChangeText={(treatmentPlace) => set({ treatmentPlace })}
            maxLength={255}
          />
          <FormField
            label={t('conflict.human.treatmentCost')}
            hint={optional}
            value={h.treatmentCost}
            onChangeText={(treatmentCost) => set({ treatmentCost })}
            keyboardType="decimal-pad"
            maxLength={12}
            error={problem('human.treatmentCost')}
          />
          <FormField
            label={t('conflict.human.treatmentSupport')}
            hint={optional}
            value={h.treatmentSupport}
            onChangeText={(treatmentSupport) => set({ treatmentSupport })}
            keyboardType="decimal-pad"
            maxLength={12}
            error={problem('human.treatmentSupport')}
          />
          <ChoiceChips
            label={t('conflict.human.health')}
            hint={optional}
            options={options(HEALTH, 'health')}
            value={h.health}
            onChange={(health) => set({ health })}
            onClear={() => set({ health: null })}
          />
        </>
      ) : null}

      <ChoiceChips
        label={t('conflict.human.nationality')}
        options={[
          { value: 'nepali', label: t('conflict.human.nepali') },
          { value: 'foreign', label: t('conflict.human.foreign') },
        ]}
        value={h.nationality}
        onChange={(nationality) => set({ nationality })}
        error={problem('human.nationality')}
      />
      {h.nationality === 'foreign' ? (
        <FormField
          label={t('conflict.human.country')}
          value={h.country}
          onChangeText={(country) => set({ country })}
          maxLength={100}
          autoCapitalize="words"
          error={problem('human.country')}
        />
      ) : null}
      {h.nationality === 'nepali' ? (
        <>
          <SectionTitle>{t('conflict.human.address')}</SectionTitle>
          <AddressBlock
            value={h.address}
            onChange={(address) => set({ address })}
            problem={problem}
            prefix="human.address"
          />
          <ChoiceChips
            label={t('conflict.human.ethnicity')}
            options={options(ETHNICITIES, 'ethnicities')}
            value={h.ethnicity}
            onChange={(ethnicity) => set({ ethnicity })}
            error={problem('human.ethnicity')}
          />
        </>
      ) : null}

      <ChoiceChips
        label={t('conflict.human.occupation')}
        hint={optional}
        options={options(OCCUPATIONS, 'occupations')}
        value={h.occupation}
        onChange={(occupation) => set({ occupation })}
        onClear={() => set({ occupation: null })}
      />
      <ChoiceChips
        label={t('conflict.human.education')}
        hint={optional}
        options={options(EDUCATION, 'education')}
        value={h.education}
        onChange={(education) => set({ education })}
        onClear={() => set({ education: null })}
      />
      <ChoiceChips
        label={t('conflict.human.mainEarner')}
        hint={optional}
        options={[
          { value: 'yes', label: t('conflict.options.yesNo.yes') },
          { value: 'no', label: t('conflict.options.yesNo.no') },
        ]}
        value={h.mainEarner}
        onChange={(mainEarner) => set({ mainEarner })}
        onClear={() => set({ mainEarner: null })}
      />
    </View>
  );
}
