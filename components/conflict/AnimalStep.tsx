import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors from '@/constants/Colors';
import ChoiceChips, { chipStyles } from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import {
  ANIMAL_COUNTS,
  AREAS,
  COMMON_CONFLICT_ANIMALS,
  CONFLICT_ANIMALS,
  DIRECTIONS,
  GROUP_COUNTS,
  IDENTIFICATION,
  RESPONSES,
} from '@/lib/conflict';
import {
  dynamicT,
  plain,
  SectionTitle,
  StepProps,
  stepStyles,
  useOptions,
} from './shared';

export default function AnimalStep({ draft, update, problem }: StepProps) {
  const { t } = useTranslation();
  const options = useOptions();
  const [showAll, setShowAll] = useState(false);

  const animals = CONFLICT_ANIMALS.map((a) => ({
    value: a.value as string,
    label: dynamicT(t, `animals.${a.key}`),
  }));
  const chosenIsRare =
    !!draft.animal &&
    CONFLICT_ANIMALS.findIndex((a) => a.value === draft.animal) >=
      COMMON_CONFLICT_ANIMALS;
  const shown =
    showAll || chosenIsRare
      ? animals
      : animals.slice(0, COMMON_CONFLICT_ANIMALS);
  const directions = options(DIRECTIONS, 'directions');
  const areas = options(AREAS, 'areas');

  return (
    <View style={stepStyles.body}>
      <ChoiceChips
        label={t('conflict.animal.animal')}
        options={shown}
        value={draft.animal}
        onChange={(animal) => update({ animal })}
        error={problem('animal')}
      >
        <Pressable
          accessibilityRole="button"
          aria-expanded={showAll || chosenIsRare}
          onPress={() => setShowAll((value) => !value)}
          style={({ pressed }) => [
            chipStyles.chip,
            styles.moreChip,
            pressed && styles.morePressed,
          ]}
        >
          <Text style={[chipStyles.chipText, styles.moreText]}>
            {showAll || chosenIsRare
              ? t('conflict.animal.fewer')
              : t('conflict.animal.more')}
          </Text>
          <Ionicons
            name={showAll || chosenIsRare ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={Colors.primary}
          />
        </Pressable>
      </ChoiceChips>
      {draft.animal === 'Others' ? (
        <FormField
          label={t('conflict.animal.other')}
          hint={t('form.optional')}
          value={draft.otherAnimal}
          onChangeText={(otherAnimal) => update({ otherAnimal })}
          maxLength={100}
        />
      ) : null}

      <ChoiceChips
        label={t('conflict.animal.count')}
        options={plain(ANIMAL_COUNTS)}
        value={draft.count}
        onChange={(count) => update({ count })}
        error={problem('count')}
      />

      <ChoiceChips
        label={t('conflict.animal.identification')}
        options={options(IDENTIFICATION, 'identification')}
        value={draft.identification}
        onChange={(identification) => update({ identification })}
        error={problem('identification')}
      />

      <SectionTitle>{t('conflict.animal.groups')}</SectionTitle>
      {(
        [
          ['males', 'conflict.animal.males'],
          ['females', 'conflict.animal.females'],
          ['young', 'conflict.animal.young'],
        ] as const
      ).map(([field, label]) => (
        <ChoiceChips
          key={field}
          label={t(label)}
          hint={t('form.optional')}
          options={plain(GROUP_COUNTS)}
          value={draft[field]}
          onChange={(value) => update({ [field]: value })}
          onClear={() => update({ [field]: null })}
        />
      ))}

      <SectionTitle>{t('conflict.animal.cameFrom')}</SectionTitle>
      <ChoiceChips
        label={t('conflict.animal.direction')}
        hint={t('form.optional')}
        options={directions}
        value={draft.cameFromDirection}
        onChange={(cameFromDirection) => update({ cameFromDirection })}
        onClear={() => update({ cameFromDirection: null })}
      />
      <ChoiceChips
        label={t('conflict.animal.area')}
        hint={t('form.optional')}
        options={areas}
        value={draft.cameFromArea}
        onChange={(cameFromArea) => update({ cameFromArea })}
        onClear={() => update({ cameFromArea: null })}
      />

      <SectionTitle>{t('conflict.animal.wentTo')}</SectionTitle>
      <ChoiceChips
        label={t('conflict.animal.direction')}
        hint={t('form.optional')}
        options={directions}
        value={draft.wentToDirection}
        onChange={(wentToDirection) => update({ wentToDirection })}
        onClear={() => update({ wentToDirection: null })}
      />
      <ChoiceChips
        label={t('conflict.animal.area')}
        hint={t('form.optional')}
        options={areas}
        value={draft.wentToArea}
        onChange={(wentToArea) => update({ wentToArea })}
        onClear={() => update({ wentToArea: null })}
      />

      <ChoiceChips
        label={t('conflict.animal.response')}
        hint={t('form.optional')}
        options={options(RESPONSES, 'responses')}
        value={draft.response}
        onChange={(response) => update({ response })}
        onClear={() => update({ response: null })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  moreChip: { borderStyle: 'dashed', borderColor: Colors.primary, gap: 4 },
  morePressed: { backgroundColor: Colors.primarySoft },
  moreText: { color: Colors.primary },
});
