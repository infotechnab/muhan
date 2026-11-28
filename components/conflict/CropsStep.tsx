import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import ChoiceChips from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import MultiChips from '@/components/form/MultiChips';
import {
  AREA_UNITS,
  ConflictDraft,
  CROP_AREAS,
  CROP_LOSS_TYPES,
  CROPS,
  DESTROYED_PERCENT,
  LAND_OWNERSHIP,
} from '@/lib/conflict';
import {
  PersonBlock,
  plain,
  StepProps,
  stepStyles,
  useOptions,
} from './shared';

export default function CropsStep({ draft, update, problem }: StepProps) {
  const { t } = useTranslation();
  const options = useOptions();
  const c = draft.crops;
  const set = (patch: Partial<ConflictDraft['crops']>) =>
    update({ crops: { ...c, ...patch } });

  return (
    <View style={stepStyles.body}>
      <MultiChips
        label={t('conflict.crops.crops')}
        options={options(CROPS, 'crops')}
        values={c.crops}
        onChange={(crops) => set({ crops })}
        error={problem('crops.crops')}
      />
      <ChoiceChips
        label={t('conflict.crops.lossType')}
        options={options(CROP_LOSS_TYPES, 'cropLossTypes')}
        value={c.lossType}
        onChange={(lossType) => set({ lossType })}
        error={problem('crops.lossType')}
      />
      <ChoiceChips
        label={t('conflict.crops.area')}
        options={plain(CROP_AREAS)}
        value={c.area}
        onChange={(area) => set({ area })}
        error={problem('crops.area')}
      />
      <ChoiceChips
        label={t('conflict.crops.unit')}
        options={options(AREA_UNITS, 'areaUnits')}
        value={c.areaUnit}
        onChange={(areaUnit) => set({ areaUnit })}
        error={problem('crops.areaUnit')}
      />
      <ChoiceChips
        label={t('conflict.crops.destroyed')}
        options={plain(DESTROYED_PERCENT)}
        value={c.destroyed}
        onChange={(destroyed) => set({ destroyed })}
        error={problem('crops.destroyed')}
      />
      <FormField
        label={t('conflict.crops.value')}
        value={c.value}
        onChangeText={(value) => set({ value })}
        keyboardType="decimal-pad"
        maxLength={12}
        error={problem('crops.value')}
      />
      <ChoiceChips
        label={t('conflict.crops.ownership')}
        hint={t('form.optional')}
        options={options(LAND_OWNERSHIP, 'landOwnership')}
        value={c.ownership}
        onChange={(ownership) => set({ ownership })}
        onClear={() => set({ ownership: null })}
      />
      <View style={styles.gap} />
      <PersonBlock
        title={t('conflict.person.owner')}
        value={c}
        onChange={set}
        problem={problem}
        prefix="crops"
        genderOptional
      />
    </View>
  );
}

const styles = StyleSheet.create({ gap: { height: 4 } });
