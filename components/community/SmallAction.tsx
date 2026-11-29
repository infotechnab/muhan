import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Colors, { Fonts, Radius } from '@/constants/Colors';

/** A small outlined action under a post or an answer. */
export default function SmallAction({
  icon,
  label,
  onPress,
  selected,
  disabled,
  tone,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  tone?: 'danger';
}) {
  const color = tone === 'danger' ? Colors.error : Colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      // The label alone: the icon beside it is decoration.
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [
        styles.small,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={icon} size={17} color={color} />
      <Text style={[styles.text, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  small: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
  },
  selected: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryLine,
  },
  pressed: { opacity: 0.7 },
  text: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20 },
});
