import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Colors, { Fonts } from '@/constants/Colors';

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
}

interface ChoiceChipsProps<T extends string> {
  label: string;
  /** Small text under the label, such as "Optional". */
  hint?: string;
  options: readonly ChoiceOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string | null;
  /** When given, tapping the chosen chip again clears the choice. */
  onClear?: () => void;
  /** Extra content after the chips, such as a "More" chip. */
  children?: React.ReactNode;
}

/** A labelled group of chips where one can be chosen. */
export default function ChoiceChips<T extends string>({
  label,
  hint,
  options,
  value,
  onChange,
  error,
  onClear,
  children,
}: ChoiceChipsProps<T>) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <View
        style={styles.chips}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityLabel={option.label}
              onPress={() =>
                selected && onClear ? onClear() : onChange(option.value)
              }
              style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                pressed && !selected && styles.chipPressed,
              ]}
            >
              {selected ? (
                <Ionicons
                  name="checkmark"
                  size={16}
                  color={Colors.onDark}
                  style={styles.check}
                />
              ) : null}
              <Text
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
        {children}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export const chipStyles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.surface,
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.ink,
  },
});

const styles = StyleSheet.create({
  group: {
    marginBottom: 22,
  },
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: chipStyles.chip,
  chipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipPressed: {
    backgroundColor: Colors.primarySoft,
  },
  check: {
    marginRight: 4,
  },
  chipText: chipStyles.chipText,
  chipTextSelected: {
    color: Colors.onDark,
  },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.error,
    marginTop: 8,
  },
});
