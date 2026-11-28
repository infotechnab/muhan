import React, { useState } from 'react';
import { Modal, Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors from '@/constants/Colors';
import Button from '@/components/Button';
import { formatDateTime } from '@/lib/dates';
import {
  dateFieldStyles as styles,
  DateTimeFieldProps,
} from './dateFieldShared';

/** A date and time, picked with the phone's own date and time pickers. */
export default function DateTimeField({
  label,
  value,
  onChange,
  maximumDate,
  error,
}: DateTimeFieldProps) {
  const { t, i18n } = useTranslation();
  const [iosOpen, setIosOpen] = useState(false);
  const [iosValue, setIosValue] = useState<Date>(value ?? new Date());

  const open = () => {
    const start = value ?? new Date();
    if (Platform.OS === 'android') {
      // Android shows the date, then the time.
      DateTimePickerAndroid.open({
        value: start,
        mode: 'date',
        maximumDate,
        onChange: (event, date) => {
          if (event.type !== 'set' || !date) return;
          DateTimePickerAndroid.open({
            value: date,
            mode: 'time',
            onChange: (timeEvent, time) => {
              if (timeEvent.type !== 'set' || !time) return;
              const picked = new Date(date);
              picked.setHours(time.getHours(), time.getMinutes(), 0, 0);
              onChange(picked);
            },
          });
        },
      });
    } else {
      setIosValue(start);
      setIosOpen(true);
    }
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ? formatDateTime(value, i18n.language) : t('form.chooseDate')}`}
          onPress={open}
          style={({ pressed }) => [
            styles.box,
            !!error && styles.boxError,
            pressed && styles.boxPressed,
          ]}
        >
          <Ionicons name="calendar-outline" size={20} color={Colors.muted} />
          <Text style={[styles.value, !value && styles.placeholder]}>
            {value
              ? formatDateTime(value, i18n.language)
              : t('form.chooseDate')}
          </Text>
        </Pressable>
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

      {Platform.OS === 'ios' ? (
        <Modal
          visible={iosOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setIosOpen(false)}
        >
          <View style={styles.backdrop}>
            <View style={styles.sheet} accessibilityViewIsModal>
              <Text style={styles.sheetTitle} accessibilityRole="header">
                {label}
              </Text>
              <DateTimePicker
                value={iosValue}
                mode="datetime"
                display="inline"
                maximumDate={maximumDate}
                onChange={(_, date) => date && setIosValue(date)}
              />
              <Button
                label={t('form.done')}
                onPress={() => {
                  onChange(iosValue);
                  setIosOpen(false);
                }}
              />
              <Button
                label={t('form.cancel')}
                variant="ghost"
                onPress={() => setIosOpen(false)}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
