import React, { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { dynamicT } from '@/components/conflict/shared';
import { useOutbox } from '@/context/OutboxContext';
import { CONFLICT_ANIMALS } from '@/lib/conflict';
import { formatDateTime } from '@/lib/dates';
import { fileUri, OutboxItem, OutboxProblem, OutboxWait } from '@/lib/outbox';
import { ANIMALS } from '@/lib/sighting';

const WAIT_TEXT: Record<OutboxWait, string> = {
  offline: 'outbox.status.waiting',
  busy: 'outbox.status.busy',
  server: 'outbox.status.retrying',
  signed_out: 'outbox.status.signedOut',
};

const PROBLEM_TEXT: Record<OutboxProblem, string> = {
  invalid: 'outbox.status.invalid',
  too_large: 'outbox.status.tooLarge',
  suspended: 'outbox.status.suspended',
  server: 'outbox.status.server',
};

function animalName(t: TFunction, item: OutboxItem): string {
  const [list, value, other] =
    item.kind === 'conflict'
      ? [CONFLICT_ANIMALS, item.draft.animal ?? '', item.draft.otherAnimal]
      : [ANIMALS, item.sighting.animal, item.sighting.otherAnimal];
  if (value === 'Others' && other.trim()) return other.trim();
  const option = list.find((entry) => entry.value === value);
  return option ? dynamicT(t, `animals.${option.key}`) : value;
}

/** Reports kept on this phone that are waiting to be sent. */
export default function OutboxList() {
  const { t } = useTranslation();
  const { items, waiting, sendingId, sendNow } = useOutbox();
  const [pressed, setPressed] = useState(false);

  if (!items.length) return null;

  const sending = !!sendingId || pressed;
  const send = async () => {
    setPressed(true);
    try {
      await sendNow();
    } finally {
      setPressed(false);
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Ionicons
          name="cloud-upload-outline"
          size={22}
          color={Colors.accentInk}
        />
        <Text style={styles.title} accessibilityRole="header">
          {t('outbox.title', { count: items.length })}
        </Text>
      </View>
      <Text style={styles.hint}>
        {Platform.OS === 'web' ? t('outbox.hintWeb') : t('outbox.hint')}
      </Text>
      {items.map((item) => (
        <OutboxRow key={item.id} item={item} sending={sendingId === item.id} />
      ))}
      {waiting > 0 ? (
        <Button
          label={sending ? t('outbox.sending') : t('outbox.sendNow')}
          onPress={send}
          disabled={sending}
        />
      ) : null}
    </View>
  );
}

function OutboxRow({ item, sending }: { item: OutboxItem; sending: boolean }) {
  const { t, i18n } = useTranslation();
  const { remove, retry } = useOutbox();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const conflict = item.kind === 'conflict';
  const animal = animalName(t, item);
  const kind = conflict ? t('myReports.conflict') : t('myReports.sighting');
  const saved = t('outbox.savedAt', {
    date: formatDateTime(new Date(item.savedAt), i18n.language),
  });
  const status = sending
    ? t('outbox.status.sending')
    : item.problem
      ? dynamicT(t, PROBLEM_TEXT[item.problem])
      : dynamicT(t, WAIT_TEXT[item.wait] ?? WAIT_TEXT.offline);
  const number = conflict
    ? t('myReports.number', { number: item.draft.eventId })
    : '';
  const photo =
    item.kind === 'conflict'
      ? item.files.photos[0]?.uri
      : item.sighting.photos[0]?.uri;

  const act = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.row}>
      <View
        style={styles.summary}
        accessible
        accessibilityLabel={[animal, kind, saved, number, status]
          .filter(Boolean)
          .join('. ')}
      >
        <View style={styles.thumb}>
          {photo ? (
            <Image
              source={{ uri: fileUri(photo) }}
              style={styles.thumbImage}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <Ionicons
              name={conflict ? 'alert-circle-outline' : 'paw-outline'}
              size={24}
              color={Colors.primary}
            />
          )}
        </View>
        <View style={styles.text}>
          <View style={styles.top}>
            <Text style={styles.animal} numberOfLines={1}>
              {animal}
            </Text>
            <Text style={[styles.kind, conflict && styles.kindConflict]}>
              {kind}
            </Text>
          </View>
          <Text style={styles.detail}>{saved}</Text>
          {number ? <Text style={styles.detail}>{number}</Text> : null}
          <Text
            style={[styles.status, item.problem && styles.statusProblem]}
            accessibilityLiveRegion="polite"
          >
            {status}
          </Text>
        </View>
      </View>

      {confirmDelete ? (
        <View style={styles.confirm}>
          <Text style={styles.confirmText}>{t('outbox.deleteQuestion')}</Text>
          <View style={styles.actions}>
            <Button
              label={t('outbox.delete')}
              variant="danger"
              onPress={() => act(() => remove(item.id))}
              disabled={busy || sending}
              style={styles.action}
            />
            <Button
              label={t('outbox.keep')}
              variant="secondary"
              onPress={() => setConfirmDelete(false)}
              disabled={busy}
              style={styles.action}
            />
          </View>
        </View>
      ) : (
        <View style={styles.actions}>
          {item.problem === 'server' ? (
            <Button
              label={t('outbox.tryAgain')}
              variant="secondary"
              onPress={() => act(() => retry(item.id))}
              disabled={busy || sending}
              style={styles.action}
            />
          ) : null}
          <Button
            label={t('outbox.delete')}
            variant="ghost"
            onPress={() => setConfirmDelete(true)}
            disabled={busy || sending}
            style={styles.action}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: 12,
    padding: 14,
    marginBottom: 16,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.accentLine,
    backgroundColor: Colors.accentBg,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.accentInk,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  row: {
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
  },
  summary: { flexDirection: 'row', gap: 12 },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: { width: '100%', height: '100%' },
  text: { flex: 1, minWidth: 0 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  animal: {
    flexShrink: 1,
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  kind: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.primaryDark,
    backgroundColor: Colors.primarySoft,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    overflow: 'hidden',
  },
  kindConflict: { color: Colors.accentInk, backgroundColor: Colors.accentBg },
  detail: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  status: {
    marginTop: 2,
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSoft,
  },
  statusProblem: { color: Colors.error },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: { flexGrow: 1, minHeight: 44 },
  confirm: { gap: 8 },
  confirmText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
});
