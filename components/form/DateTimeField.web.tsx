import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { toLocalInput } from '@/lib/dates';
import {
  dateFieldStyles as styles,
  DateTimeFieldProps,
} from './dateFieldShared';

/** A date and time, picked with the browser's own date and time input. */
export default function DateTimeField({
  label,
  value,
  onChange,
  maximumDate,
  error,
}: DateTimeFieldProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <View style={[styles.box, !!error && styles.boxError]}>
          {React.createElement('input', {
            type: 'datetime-local',
            'aria-label': label,
            'aria-invalid': !!error,
            value: value ? toLocalInput(value) : '',
            max: maximumDate ? toLocalInput(maximumDate) : undefined,
            onChange: (event: { target: { value: string } }) => {
              const picked = event.target.value
                ? new Date(event.target.value)
                : null;
              if (picked && !Number.isNaN(picked.getTime())) onChange(picked);
            },
            style: {
              flex: 1,
              minWidth: 0,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontFamily: Fonts.regular,
              fontSize: 16,
              color: Colors.ink,
              borderRadius: Radius.md,
              padding: 0,
            },
          })}
        </View>
        <Button
          label={t('form.now')}
          variant="secondary"
          onPress={() => onChange(new Date())}
          style={styles.now}
        />
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
