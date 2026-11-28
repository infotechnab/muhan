import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import ChoiceChips from '@/components/ChoiceChips';
import MultiChips from '@/components/form/MultiChips';
import { LIVESTOCK, LIVESTOCK_COUNTS } from '@/lib/conflict';
import { plain, useOptions } from './shared';

/** Which kinds of livestock, and how many of each. */
export default function CountPicker({
  label,
  hint,
  value,
  onChange,
  problem,
  prefix,
}: {
  label: string;
  hint?: string;
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
  problem: (key: string) => string | null;
  prefix: string;
}) {
  const { t } = useTranslation();
  const options = useOptions();
  const animals = options(LIVESTOCK, 'livestock');
  const chosen = LIVESTOCK.map((a) => a.value).filter((v) => v in value);

  return (
    <View>
      <MultiChips
        label={label}
        hint={hint}
        options={animals}
        values={chosen}
        onChange={(values) => {
          const next: Record<string, string> = {};
          for (const animal of values) next[animal] = value[animal] ?? '';
          onChange(next);
        }}
        error={problem(prefix)}
      />
      {chosen.map((animal) => (
        <ChoiceChips
          key={animal}
          label={t('conflict.livestock.count', {
            animal: animals.find((a) => a.value === animal)?.label ?? animal,
          })}
          options={plain(LIVESTOCK_COUNTS)}
          value={value[animal] || null}
          onChange={(count) => onChange({ ...value, [animal]: count })}
          error={problem(`${prefix}.${animal}`)}
        />
      ))}
    </View>
  );
}
