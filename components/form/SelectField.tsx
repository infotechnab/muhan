import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface SelectFieldProps<T extends string | number> {
  label: string;
  hint?: string;
  placeholder: string;
  options: SelectOption<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  error?: string | null;
  /** Shown instead of the list while there is nothing to choose from. */
  disabledText?: string;
  /** Allows going back to no choice. */
  clearable?: boolean;
  /** The text for going back to no choice, such as "All parks". */
  clearLabel?: string;
}

/** Normalises text for searching: lower case, no accents or extra spaces. */
const searchable = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * A field that opens a list to choose from, with a search box for long
 * lists (districts, municipalities, parks).
 */
export default function SelectField<T extends string | number>({
  label,
  hint,
  placeholder,
  options,
  value,
  onChange,
  error,
  disabledText,
  clearable = false,
  clearLabel,
}: SelectFieldProps<T>) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const disabled = options.length === 0;
  const selected = options.find((option) => option.value === value);

  const shown = useMemo(() => {
    const words = searchable(query).split(' ').filter(Boolean);
    if (!words.length) return options;
    return options.filter((option) => {
      const text = searchable(option.label);
      return words.every((word) => text.includes(word));
    });
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };
  const choose = (next: T | null) => {
    onChange(next);
    close();
  };

  const note = error || (disabled ? disabledText : hint);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityHint={note || undefined}
        aria-disabled={disabled}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.box,
          !!error && styles.boxError,
          disabled && styles.boxDisabled,
          pressed && styles.boxPressed,
        ]}
      >
        <Text
          style={[styles.value, !selected && styles.placeholder]}
          numberOfLines={1}
        >
          {selected?.label ?? placeholder}
        </Text>
        <Ionicons
          name="chevron-down"
          size={20}
          color={disabled ? Colors.disabled : Colors.muted}
        />
      </Pressable>
      {note ? (
        <Text
          style={[styles.note, !!error && styles.noteError]}
          accessibilityLiveRegion={error ? 'polite' : 'none'}
        >
          {note}
        </Text>
      ) : null}

      <Modal
        visible={open}
        animationType="slide"
        onRequestClose={close}
        presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : undefined}
      >
        <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
          <View style={styles.sheetHeader}>
            <Text
              style={styles.sheetTitle}
              accessibilityRole="header"
              numberOfLines={1}
            >
              {label}
            </Text>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel={t('form.close')}
              hitSlop={8}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.boxPressed,
              ]}
            >
              <Ionicons name="close" size={24} color={Colors.inkSoft} />
            </Pressable>
          </View>
          {options.length > 8 ? (
            <View style={styles.search}>
              <Ionicons name="search" size={18} color={Colors.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('form.search')}
                placeholderTextColor={Colors.muted}
                accessibilityLabel={t('form.search')}
                autoCorrect={false}
                autoFocus={Platform.OS === 'web'}
                style={styles.searchInput}
              />
            </View>
          ) : null}
          <FlatList
            data={shown}
            keyExtractor={(option) => String(option.value)}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              clearable && value !== null ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => choose(null)}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && styles.boxPressed,
                  ]}
                >
                  <Text style={[styles.rowText, styles.clearText]}>
                    {clearLabel ?? t('form.clear')}
                  </Text>
                </Pressable>
              ) : undefined
            }
            ListEmptyComponent={
              <Text style={styles.empty}>{t('form.noMatches')}</Text>
            }
            renderItem={({ item }) => {
              const isSelected = item.value === value;
              return (
                <Pressable
                  accessibilityRole="radio"
                  aria-checked={isSelected}
                  onPress={() => choose(item.value)}
                  style={({ pressed }) => [
                    styles.row,
                    isSelected && styles.rowSelected,
                    pressed && styles.boxPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.rowText,
                      isSelected && styles.rowTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {isSelected ? (
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color={Colors.primary}
                    />
                  ) : null}
                </Pressable>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 18 },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
    marginBottom: 6,
  },
  box: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  boxError: { borderColor: Colors.error, borderWidth: 2 },
  boxDisabled: { backgroundColor: Colors.ground, borderColor: Colors.line },
  boxPressed: { backgroundColor: Colors.primarySoft },
  value: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  placeholder: { color: Colors.muted },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    marginTop: 6,
  },
  noteError: { fontFamily: Fonts.medium, color: Colors.error },
  sheet: { flex: 1, backgroundColor: Colors.surface },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 8,
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  sheetTitle: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.ink,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 12,
    paddingHorizontal: 12,
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.ground,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.ink,
    paddingVertical: 10,
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none' } as unknown as TextStyle)
      : null),
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  rowSelected: { backgroundColor: Colors.primarySoft },
  rowText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  rowTextSelected: { fontFamily: Fonts.semibold, color: Colors.primary },
  clearText: { color: Colors.primary, fontFamily: Fonts.medium },
  empty: {
    padding: 20,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.muted,
  },
});
