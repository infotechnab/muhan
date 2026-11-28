import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Colors, { Fonts } from '@/constants/Colors';
import { chipStyles } from '@/components/ChoiceChips';

interface MultiChipsProps<T extends string> {
  label: string;
  hint?: string;
  options: readonly { value: T; label: string }[];
  values: readonly T[];
  onChange: (values: T[]) => void;
  error?: string | null;
}

/** A labelled group of chips where several can be chosen. */
export default function MultiChips<T extends string>({
  label,
  hint,
  options,
  values,
  onChange,
  error,
}: MultiChipsProps<T>) {
  const toggle = (value: T) =>
    onChange(
      values.includes(value)
        ? values.filter((v) => v !== value)
        : options
            .map((o) => o.value)
            .filter((v) => v === value || values.includes(v)),
    );

  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <View style={styles.chips} accessibilityLabel={label}>
        {options.map((option) => {
          const selected = values.includes(option.value);
          return (
            <Pressable
              key={option.value}
              accessibilityRole="checkbox"
              aria-checked={selected}
              accessibilityLabel={option.label}
              onPress={() => toggle(option.value)}
              style={({ pressed }) => [
                chipStyles.chip,
                selected && styles.chipSelected,
                pressed && !selected && styles.chipPressed,
              ]}
            >
              <Ionicons
                name={selected ? 'checkbox' : 'square-outline'}
                size={18}
                color={selected ? Colors.onDark : Colors.muted}
                style={styles.box}
              />
              <Text
                style={[chipStyles.chipText, selected && styles.textSelected]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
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
    marginBottom: 10,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    marginTop: -6,
    marginBottom: 10,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipPressed: { backgroundColor: Colors.primarySoft },
  box: { marginRight: 6 },
  textSelected: { color: Colors.onDark },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.error,
    marginTop: 8,
  },
});
