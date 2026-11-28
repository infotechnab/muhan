import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import ChoiceChips from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import { CONSTRUCTION, ConflictDraft, PROPERTY_TYPES } from '@/lib/conflict';
import { PersonBlock, StepProps, stepStyles, useOptions } from './shared';

export default function PropertyStep({ draft, update, problem }: StepProps) {
  const { t } = useTranslation();
  const options = useOptions();
  const p = draft.property;
  const set = (patch: Partial<ConflictDraft['property']>) =>
    update({ property: { ...p, ...patch } });

  return (
    <View style={stepStyles.body}>
      <ChoiceChips
        label={t('conflict.property.type')}
        options={options(PROPERTY_TYPES, 'propertyTypes')}
        value={p.type}
        onChange={(type) => set({ type })}
        error={problem('property.type')}
      />
      {p.type === 'others' ? (
        <FormField
          label={t('conflict.property.otherType')}
          value={p.otherType}
          onChangeText={(otherType) => set({ otherType })}
          maxLength={100}
          error={problem('property.otherType')}
        />
      ) : null}
      <ChoiceChips
        label={t('conflict.property.construction')}
        options={options(CONSTRUCTION, 'construction')}
        value={p.construction}
        onChange={(construction) => set({ construction })}
        error={problem('property.construction')}
      />
      <FormField
        label={t('conflict.property.value')}
        value={p.value}
        onChangeText={(value) => set({ value })}
        keyboardType="decimal-pad"
        maxLength={12}
        error={problem('property.value')}
      />
      <PersonBlock
        title={t('conflict.person.owner')}
        value={p}
        onChange={set}
        problem={problem}
        prefix="property"
        genderOptional
      />
    </View>
  );
}
