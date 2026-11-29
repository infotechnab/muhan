import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { useAuth } from '@/context/AuthContext';
import { useReporter } from '@/context/ReporterContext';
import {
  Achievements,
  linkQuizAccount,
  unlinkQuizAccount,
} from '@/lib/achievements';
import { ReporterError, ReporterErrorCode } from '@/lib/reporter';
import { authHeaders } from '@/lib/session';
import { LEVEL_ICONS, levelName, needLabel } from './labels';
import Meter from './Meter';

type Notice = {
  tone: 'done' | 'error';
  text: string;
  /** The Google sign-in needs doing again. */
  signIn?: boolean;
};

function errorText(
  t: TFunction,
  code: ReporterErrorCode,
  unlinking: boolean,
): string {
  switch (code) {
    case 'exists':
      return t('achievements.errors.taken');
    case 'expired':
      return t('achievements.errors.quizExpired');
    case 'too_many':
      return t('achievements.errors.tooMany');
    case 'network':
      return t('achievements.errors.network');
    default:
      return unlinking
        ? t('achievements.errors.unlinkFailed')
        : t('achievements.errors.linkFailed');
  }
}

/**
 * This person's level, what the next one needs, and whether their quizzes
 * count. Quizzes are played on the Google sign-in and reports on the phone
 * sign-in, so linking the two needs both signed in here.
 */
export default function LevelCard({
  achievements,
  onChanged,
}: {
  achievements: Achievements;
  /** After linking or unlinking, to load the level again. */
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const { user, isLoading: quizLoading, signInWithGoogle } = useAuth();
  const { headers, expire } = useReporter();
  const [busy, setBusy] = useState<'link' | 'unlink' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const { level, next, quiz } = achievements;
  const needs = next ? next.needs.filter((need) => need.need > 0) : [];
  const signedInToQuiz = !!user && !user.isGuest;

  const fail = async (error: unknown, unlinking: boolean) => {
    const code = error instanceof ReporterError ? error.code : 'unknown';
    if (code === 'unauthorized') {
      // The phone sign-in has ended; the screen asks for it again.
      await expire();
      return;
    }
    console.warn('Could not change the quiz link', error);
    setNotice({
      tone: 'error',
      text: errorText(t, code, unlinking),
      signIn: code === 'expired',
    });
  };

  const link = () => {
    setBusy('link');
    setNotice(null);
    linkQuizAccount(authHeaders(), headers())
      .then(() => {
        setNotice({ tone: 'done', text: t('achievements.linkedDone') });
        onChanged();
      })
      .catch((error) => fail(error, false))
      .finally(() => setBusy(null));
  };

  const unlink = () => {
    setBusy('unlink');
    setNotice(null);
    unlinkQuizAccount(headers())
      .then(() => {
        setConfirming(false);
        setNotice({ tone: 'done', text: t('achievements.unlinkedDone') });
        onChanged();
      })
      .catch((error) => fail(error, true))
      .finally(() => setBusy(null));
  };

  const signInButton = (
    <Button
      label={t('achievements.signIn')}
      variant="secondary"
      disabled={quizLoading}
      icon={<Ionicons name="logo-google" size={20} color={Colors.primary} />}
      onPress={() => {
        setNotice(null);
        signInWithGoogle();
      }}
    />
  );

  let quizPart: React.ReactNode;
  if (quiz.linked) {
    quizPart = (
      <>
        <Text style={styles.body}>
          {quiz.name
            ? t('achievements.quizLinked', { name: quiz.name })
            : t('achievements.quizLinkedNoName')}
        </Text>
        {confirming ? (
          <View style={styles.confirm}>
            <Text style={styles.body}>{t('achievements.unlinkConfirm')}</Text>
            <Button
              label={
                busy === 'unlink'
                  ? t('achievements.unlinking')
                  : t('achievements.unlinkYes')
              }
              variant="danger"
              disabled={busy !== null}
              onPress={unlink}
            />
            <Button
              label={t('achievements.unlinkNo')}
              variant="secondary"
              disabled={busy !== null}
              onPress={() => setConfirming(false)}
            />
          </View>
        ) : (
          <Button
            label={t('achievements.unlink')}
            variant="ghost"
            onPress={() => {
              setNotice(null);
              setConfirming(true);
            }}
          />
        )}
      </>
    );
  } else if (signedInToQuiz) {
    quizPart = (
      <>
        <Text style={styles.body}>{t('achievements.quizNotLinked')}</Text>
        <Button
          label={
            busy === 'link' ? t('achievements.linking') : t('achievements.link')
          }
          disabled={busy !== null}
          icon={
            <Ionicons name="link-outline" size={20} color={Colors.onDark} />
          }
          onPress={link}
        />
      </>
    );
  } else {
    quizPart = (
      <>
        <Text style={styles.body}>{t('achievements.quizSignIn')}</Text>
        {signInButton}
      </>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.levelIcon}>
          <Ionicons name={LEVEL_ICONS[level]} size={28} color={Colors.onDark} />
        </View>
        <View style={styles.headText}>
          <Text style={styles.eyebrow}>{t('achievements.levelTitle')}</Text>
          <Text style={styles.level} accessibilityRole="header">
            {levelName(t, level)}
          </Text>
        </View>
      </View>
      <Text style={styles.body}>
        {next ? t('achievements.about') : t('achievements.top')}
      </Text>

      {next && needs.length ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {t('achievements.next', { level: levelName(t, next.level) })}
          </Text>
          {needs.map((need) => {
            const done = need.have >= need.need;
            const label = needLabel(t, need);
            const progress = t('achievements.progress', {
              have: need.have,
              need: need.need,
            });
            return (
              <View
                key={need.key}
                style={styles.need}
                accessible
                accessibilityLabel={`${label}: ${
                  done ? t('achievements.done') : progress
                }`}
              >
                <Ionicons
                  name={done ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={done ? Colors.success : Colors.muted}
                />
                <View style={styles.needText}>
                  <View style={styles.needRow}>
                    <Text style={styles.needLabel}>{label}</Text>
                    <Text style={styles.needCount}>{progress}</Text>
                  </View>
                  <Meter have={need.have} need={need.need} done={done} />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      <View style={[styles.section, styles.quiz]}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('achievements.quizTitle')}
        </Text>
        {quizPart}
        {notice ? (
          <View
            style={[
              styles.notice,
              notice.tone === 'error' ? styles.noticeError : styles.noticeDone,
            ]}
            accessibilityLiveRegion="polite"
            accessibilityRole={notice.tone === 'error' ? 'alert' : undefined}
          >
            <Text
              style={[
                styles.noticeText,
                notice.tone === 'error' && styles.noticeErrorText,
              ]}
            >
              {notice.text}
            </Text>
            {notice.signIn && !quiz.linked ? signInButton : null}
          </View>
        ) : null}
        {quiz.passPercent ? (
          <Text style={styles.note}>
            {t('achievements.passNote', { percent: quiz.passPercent })}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    gap: 12,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  levelIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: { flex: 1, minWidth: 0 },
  eyebrow: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
  level: {
    fontFamily: Fonts.bold,
    fontSize: 24,
    lineHeight: 32,
    color: Colors.ink,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  section: { gap: 10 },
  quiz: {
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    paddingTop: 12,
  },
  sectionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  need: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  needText: { flex: 1, minWidth: 0, gap: 6 },
  needRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  needLabel: {
    flex: 1,
    minWidth: 0,
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.ink,
  },
  needCount: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  confirm: {
    gap: 10,
    padding: 12,
    borderRadius: Radius.sm,
    backgroundColor: Colors.ground,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
  notice: {
    gap: 10,
    padding: 12,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  noticeDone: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryLine,
  },
  noticeError: {
    backgroundColor: Colors.errorBg,
    borderColor: Colors.errorLine,
  },
  noticeText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.primary,
  },
  noticeErrorText: { color: Colors.error },
});
