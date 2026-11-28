import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import ChoiceChips from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import {
  ATTACK_PLACES,
  CARCASS_STATES,
  ConflictDraft,
  KEEPING,
} from '@/lib/conflict';
import CountPicker from './CountPicker';
import { PersonBlock, StepProps, stepStyles, useOptions } from './shared';

export default function LivestockStep({ draft, update, problem }: StepProps) {
  const { t } = useTranslation();
  const options = useOptions();
  const l = draft.livestock;
  const set = (patch: Partial<ConflictDraft['livestock']>) =>
    update({ livestock: { ...l, ...patch } });
  const optional = t('form.optional');

  return (
    <View style={stepStyles.body}>
      <CountPicker
        label={t('conflict.livestock.harmed')}
        value={l.harmed}
        onChange={(harmed) => set({ harmed })}
        problem={problem}
        prefix="livestock.harmed"
      />
      <FormField
        label={t('conflict.livestock.value')}
        value={l.value}
        onChangeText={(value) => set({ value })}
        keyboardType="decimal-pad"
        maxLength={12}
        error={problem('livestock.value')}
      />
      <ChoiceChips
        label={t('conflict.livestock.attackedAt')}
        options={options(ATTACK_PLACES, 'attackPlaces')}
        value={l.attackedAt}
        onChange={(attackedAt) => set({ attackedAt })}
        error={problem('livestock.attackedAt')}
      />
      <ChoiceChips
        label={t('conflict.livestock.carcassFound')}
        hint={optional}
        options={[
          { value: 'found', label: t('conflict.livestock.found') },
          { value: 'not_found', label: t('conflict.livestock.notFound') },
        ]}
        value={l.carcassFound}
        onChange={(carcassFound) => set({ carcassFound })}
        onClear={() => set({ carcassFound: null })}
      />
      {l.carcassFound === 'found' ? (
        <>
          <ChoiceChips
            label={t('conflict.livestock.animalNear')}
            hint={optional}
            options={[
              { value: 'yes', label: t('conflict.options.yesNo.yes') },
              { value: 'no', label: t('conflict.options.yesNo.no') },
            ]}
            value={l.animalNearCarcass}
            onChange={(animalNearCarcass) => set({ animalNearCarcass })}
            onClear={() => set({ animalNearCarcass: null })}
          />
          <ChoiceChips
            label={t('conflict.livestock.carcassState')}
            hint={optional}
            options={options(CARCASS_STATES, 'carcassStates')}
            value={l.carcassState}
            onChange={(carcassState) => set({ carcassState })}
            onClear={() => set({ carcassState: null })}
          />
        </>
      ) : null}
      <ChoiceChips
        label={t('conflict.livestock.keeping')}
        hint={optional}
        options={options(KEEPING, 'keeping')}
        value={l.keeping}
        onChange={(keeping) => set({ keeping })}
        onClear={() => set({ keeping: null })}
      />
      <CountPicker
        label={t('conflict.livestock.remaining')}
        hint={optional}
        value={l.remaining}
        onChange={(remaining) => set({ remaining })}
        problem={() => null}
        prefix="livestock.remaining"
      />
      <PersonBlock
        title={t('conflict.person.owner')}
        value={l}
        onChange={set}
        problem={problem}
        prefix="livestock"
        genderOptional
      />
    </View>
  );
}
