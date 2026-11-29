import React from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native';
import Colors, { Fonts, Radius } from '@/constants/Colors';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** danger: for a step that deletes something. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  icon,
  style,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      // The label alone: an icon beside it is decoration.
      accessibilityLabel={label}
      aria-disabled={disabled}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && !disabled && styles[`${variant}Pressed` as const],
        disabled &&
          (variant === 'ghost' ? styles.ghostDisabled : styles.disabled),
        style,
      ]}
    >
      <View style={styles.row}>
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        <Text
          style={[
            styles.label,
            styles[`${variant}Label` as const],
            disabled &&
              (variant === 'ghost'
                ? styles.ghostDisabledLabel
                : styles.disabledLabel),
          ]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: Radius.md,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 10,
  },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
  },
  primary: {
    backgroundColor: Colors.primary,
  },
  primaryPressed: {
    backgroundColor: Colors.primaryDark,
  },
  primaryLabel: {
    color: Colors.onDark,
  },
  secondary: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
  },
  secondaryPressed: {
    backgroundColor: Colors.primarySoft,
  },
  secondaryLabel: {
    color: Colors.primary,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  ghostPressed: {
    backgroundColor: Colors.primarySoft,
  },
  ghostLabel: {
    color: Colors.primary,
  },
  danger: {
    backgroundColor: Colors.error,
  },
  dangerPressed: {
    backgroundColor: '#8A1B12',
  },
  dangerLabel: {
    color: Colors.onDark,
  },
  disabled: {
    backgroundColor: Colors.disabled,
    borderColor: Colors.disabled,
  },
  disabledLabel: {
    color: Colors.surface,
  },
  ghostDisabled: {
    backgroundColor: 'transparent',
  },
  ghostDisabledLabel: {
    color: Colors.muted,
  },
});
