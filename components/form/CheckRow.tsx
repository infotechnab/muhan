import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Colors, { Fonts, Radius } from '@/constants/Colors';

interface CheckRowProps {
  label: string;
  /** Small text under the label. */
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string | null;
  disabled?: boolean;
}

/** A yes/no choice as a full-width row with a tick box. */
export default function CheckRow({
  label,
  hint,
  checked,
  onChange,
  error,
  disabled = false,
}: CheckRowProps) {
  return (
    <View style={styles.group}>
      <Pressable
        accessibilityRole="checkbox"
        aria-checked={checked}
        aria-disabled={disabled}
        accessibilityLabel={label}
        accessibilityHint={error || hint}
        disabled={disabled}
        onPress={() => onChange(!checked)}
        style={({ pressed }) => [
          styles.row,
          checked && styles.rowChecked,
          !!error && styles.rowError,
          pressed && styles.rowPressed,
          disabled && styles.rowDisabled,
        ]}
      >
        <Ionicons
          name={checked ? 'checkbox' : 'square-outline'}
          size={24}
          color={checked ? Colors.primary : Colors.muted}
        />
        <View style={styles.text}>
          <Text style={styles.label}>{label}</Text>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </View>
      </Pressable>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    minHeight: 52,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  rowChecked: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  rowError: { borderColor: Colors.error },
  rowPressed: { backgroundColor: Colors.primarySoft },
  rowDisabled: { opacity: 0.6 },
  text: { flex: 1, minWidth: 0 },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.ink,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    marginTop: 2,
  },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.error,
    marginTop: 6,
  },
});
