import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import ChoiceChips from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import { MAX_NOTE } from '@/lib/community';

/**
 * Asks why a post, an answer or a profile is reported, then sends it to
 * park staff.
 */
export default function ReportPanel<R extends string>({
  title,
  reasons,
  reasonLabel,
  onSend,
  onCancel,
  sending,
  error,
}: {
  title: string;
  reasons: readonly R[];
  reasonLabel: (reason: R) => string;
  onSend: (reason: R, note: string) => void;
  onCancel: () => void;
  sending: boolean;
  error: string | null;
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState<R | null>(null);
  const [note, setNote] = useState('');

  return (
    <View style={styles.panel}>
      <ChoiceChips<R>
        label={title}
        options={reasons.map((value) => ({
          value,
          label: reasonLabel(value),
        }))}
        value={reason}
        onChange={setReason}
      />
      <FormField
        label={t('community.report.note')}
        value={note}
        onChangeText={setNote}
        maxLength={MAX_NOTE}
        multiline
      />
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <Button
          label={t('community.report.send')}
          variant="danger"
          disabled={!reason || sending}
          onPress={() => reason && onSend(reason, note)}
        />
        <Button
          label={t('community.report.cancel')}
          variant="secondary"
          onPress={onCancel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginTop: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    backgroundColor: Colors.ground,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
    marginBottom: 10,
  },
});
