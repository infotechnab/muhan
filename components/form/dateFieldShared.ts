import { StyleSheet } from 'react-native';

import Colors, { Fonts, Radius } from '@/constants/Colors';

export interface DateTimeFieldProps {
  label: string;
  value: Date | null;
  onChange: (value: Date) => void;
  maximumDate?: Date;
  error?: string | null;
}

export const dateFieldStyles = StyleSheet.create({
  field: { marginBottom: 18 },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
    marginBottom: 8,
  },
  row: { flexDirection: 'row', gap: 10, alignItems: 'stretch' },
  box: {
    flex: 1,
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
  boxPressed: { backgroundColor: Colors.primarySoft },
  value: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  placeholder: { color: Colors.muted },
  now: { minWidth: 88 },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.error,
    marginTop: 6,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,59,36,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: 20,
    paddingBottom: 32,
    gap: 12,
  },
  sheetTitle: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    lineHeight: 28,
    color: Colors.ink,
  },
});
