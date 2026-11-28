import React, { ComponentRef, forwardRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
} from 'react-native';

import Colors, { Fonts, Radius } from '@/constants/Colors';

interface FormFieldProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string | null;
  /** Fixed text shown before the input, such as a country code. */
  prefix?: string;
}

/** A labelled text input with a hint or an error under it. */
const FormField = forwardRef<ComponentRef<typeof TextInput>, FormFieldProps>(function FormField(
  { label, hint, error, prefix, style, onFocus, onBlur, ...input },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const note = error || hint;

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.box,
          focused && styles.boxFocused,
          !!error && styles.boxError,
        ]}
      >
        {prefix ? (
          <Text
            style={styles.prefix}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {prefix}
          </Text>
        ) : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={note || undefined}
          placeholderTextColor={Colors.muted}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, style]}
          {...input}
        />
      </View>
      {note ? (
        <Text
          style={error ? styles.error : styles.hint}
          accessibilityLiveRegion={error ? 'polite' : 'none'}
        >
          {note}
        </Text>
      ) : null}
    </View>
  );
});

export default FormField;

const styles = StyleSheet.create({
  field: {
    marginBottom: 18,
  },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.ink,
    marginBottom: 6,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
  },
  boxFocused: {
    borderColor: Colors.primary,
    borderWidth: 2,
    paddingHorizontal: 13,
  },
  boxError: {
    borderColor: Colors.error,
  },
  prefix: {
    fontFamily: Fonts.medium,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.muted,
    marginRight: 8,
  },
  input: {
    // The box around the input shows focus, so the browser's own outline
    // would be drawn twice.
    // ('none' is valid CSS but missing from React Native's types.)
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none' } as unknown as TextStyle)
      : null),
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    fontFamily: Fonts.regular,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    marginTop: 6,
  },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.error,
    marginTop: 6,
  },
});
