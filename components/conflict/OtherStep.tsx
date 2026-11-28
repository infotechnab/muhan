import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import FormField from '@/components/FormField';
import type { ConflictDraft } from '@/lib/conflict';
import {
  AddressBlock,
  PersonBlock,
  SectionTitle,
  StepProps,
  stepStyles,
} from './shared';

export default function OtherStep({ draft, update, problem }: StepProps) {
  const { t } = useTranslation();
  const o = draft.other;
  const set = (patch: Partial<ConflictDraft['other']>) =>
    update({ other: { ...o, ...patch } });

  return (
    <View style={stepStyles.body}>
      <FormField
        label={t('conflict.other.description')}
        value={o.description}
        onChangeText={(description) => set({ description })}
        multiline
        maxLength={255}
        error={problem('other.description')}
      />
      <FormField
        label={t('conflict.other.value')}
        value={o.value}
        onChangeText={(value) => set({ value })}
        keyboardType="decimal-pad"
        maxLength={12}
        error={problem('other.value')}
      />
      <PersonBlock
        title={t('conflict.other.person')}
        value={o}
        onChange={set}
        problem={problem}
        prefix="other"
        genderOptional
      />
      <FormField
        label={t('conflict.person.age')}
        value={o.age}
        onChangeText={(age) => set({ age: age.replace(/\D/g, '') })}
        keyboardType="number-pad"
        maxLength={3}
        error={problem('other.age')}
      />
      <SectionTitle>{t('conflict.other.address')}</SectionTitle>
      <AddressBlock
        value={o.address}
        onChange={(address) => set({ address })}
        problem={problem}
        prefix="other.address"
      />
    </View>
  );
}
