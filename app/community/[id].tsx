import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import FormField from '@/components/FormField';
import AuthorLine from '@/components/community/AuthorLine';
import ReportPanel from '@/components/community/ReportPanel';
import SmallAction from '@/components/community/SmallAction';
import {
  answerCount,
  errorText,
  KIND_ICONS,
  kindName,
  problemText,
  reasonName,
  waitText,
} from '@/components/community/labels';
import ScreenHeader from '@/components/report/ScreenHeader';
import { useReporter } from '@/context/ReporterContext';
import { currentLanguage } from '@/i18n';
import {
  Answer,
  checkAnswer,
  CommunityError,
  deleteItem,
  getPost,
  MAX_ANSWER,
  Post,
  REPORT_REASONS,
  reportItem,
  ReportReason,
  sendAnswer,
  setAccepted,
  setHelpful,
  Viewer,
} from '@/lib/community';
import { formatDay } from '@/lib/dates';
import { parkName } from '@/lib/profile';

type Loaded = { post: Post; answers: Answer[]; viewer: Viewer | null };

/** A note under the answer box: sent, waiting for staff, or an error. */
type Notice = { kind: 'done' | 'wait' | 'error'; text: string } | null;

/** A post with its answers: answer, mark helpful, choose, report or delete. */
export default function PostScreen() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const postId = Number(id);
  const validId = Number.isInteger(postId) && postId > 0;
  const path = `/community/${postId}`;
  const { reporter, headers, expire } = useReporter();
  const [state, setState] = useState<
    'loading' | 'failed' | 'missing' | 'ready'
  >(validId ? 'loading' : 'missing');
  const [data, setData] = useState<Loaded | null>(null);
  const [answer, setAnswer] = useState('');
  const [answerProblem, setAnswerProblem] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  /** The post or answer being reported, or confirmed for deleting. */
  const [reporting, setReporting] = useState<number | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reported, setReported] = useState<number[]>([]);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<{
    id: number;
    text: string;
  } | null>(null);
  const latest = useRef(0);
  const signedIn = reporter !== null;

  const load = useCallback(() => {
    const call = ++latest.current;
    return getPost(postId, signedIn ? headers() : undefined)
      .then((found) => {
        if (call !== latest.current) return;
        setData(found);
        setState(found ? 'ready' : 'missing');
        if (found?.viewer) setReported(found.viewer.reported);
      })
      .catch(() => {
        if (call === latest.current) setState('failed');
      });
  }, [postId, signedIn, headers]);

  useEffect(() => {
    if (validId) load();
  }, [validId, load]);

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/community');

  /** The phone sign-in ran out: sign in again, then come back here. */
  const signInAgain = async () => {
    await expire();
    router.push({ pathname: '/phone', params: { next: path } });
  };

  /** What to say after a failed step, or null after signing in again. */
  const failure = (error: unknown): string | null => {
    const code = error instanceof CommunityError ? error.code : 'unknown';
    if (code === 'unauthorized') {
      signInAgain();
      return null;
    }
    if (code === 'not_found') load();
    return errorText(t, code);
  };

  const send = async () => {
    const problem = checkAnswer(answer);
    if (problem) {
      setAnswerProblem(problemText(t, problem));
      return;
    }
    setAnswerProblem(null);
    setNotice(null);
    setSending(true);
    try {
      const saved = await sendAnswer(postId, answer, headers());
      setAnswer('');
      setNotice(
        saved.status === 'published'
          ? { kind: 'done', text: t('community.post.sent') }
          : {
              kind: 'wait',
              text: waitText(t, saved.heldFor ?? 'new_member'),
            },
      );
      load();
    } catch (error) {
      if (error instanceof CommunityError && error.code === 'invalid') {
        setAnswerProblem(problemText(t, 'invalid'));
      } else {
        const text = failure(error);
        if (text) setNotice({ kind: 'error', text });
      }
    } finally {
      setSending(false);
    }
  };

  const sendReport = async (
    itemId: number,
    reason: ReportReason,
    note: string,
  ) => {
    setBusy(itemId);
    setReportError(null);
    try {
      await reportItem(itemId, reason, note, headers());
      setReported((items) => [...items, itemId]);
      setReporting(null);
    } catch (error) {
      const text = failure(error);
      if (text) setReportError(text);
    } finally {
      setBusy(null);
    }
  };

  const remove = async (itemId: number) => {
    setBusy(itemId);
    setActionError(null);
    try {
      await deleteItem(itemId, headers());
      setDeleting(null);
      if (itemId === postId) leave();
      else load();
    } catch (error) {
      const text = failure(error);
      if (text) setActionError({ id: itemId, text });
    } finally {
      setBusy(null);
    }
  };

  const toggleHelpful = async (item: Answer, marked: boolean) => {
    if (!data?.viewer) return;
    setBusy(item.id);
    setActionError(null);
    try {
      const helpful = await setHelpful(item.id, !marked, headers());
      setData({
        ...data,
        answers: data.answers.map((each) =>
          each.id === item.id ? { ...each, helpful } : each,
        ),
        viewer: {
          ...data.viewer,
          markedHelpful: marked
            ? data.viewer.markedHelpful.filter((each) => each !== item.id)
            : [...data.viewer.markedHelpful, item.id],
        },
      });
    } catch (error) {
      const text = failure(error);
      if (text) setActionError({ id: item.id, text });
    } finally {
      setBusy(null);
    }
  };

  const toggleChosen = async (item: Answer) => {
    setBusy(item.id);
    setActionError(null);
    try {
      await setAccepted(item.id, !item.accepted, headers());
      await load();
    } catch (error) {
      const text = failure(error);
      if (text) setActionError({ id: item.id, text });
    } finally {
      setBusy(null);
    }
  };

  if (state !== 'ready' || !data) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={t('community.post.title')} onBack={leave} />
        <View style={styles.center}>
          {state === 'loading' ? (
            <ActivityIndicator
              color={Colors.primary}
              accessibilityLabel={t('common.loading')}
            />
          ) : (
            <>
              <Text style={styles.message} accessibilityLiveRegion="polite">
                {state === 'missing'
                  ? t('community.post.notFound')
                  : t('community.loadError')}
              </Text>
              {state === 'failed' ? (
                <Button
                  label={t('common.retry')}
                  variant="secondary"
                  onPress={() => {
                    setState('loading');
                    load();
                  }}
                />
              ) : null}
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const { post, answers, viewer } = data;
  const isTip = post.kind === 'tip';
  const date = post.publishedAt
    ? formatDay(new Date(post.publishedAt), language)
    : null;

  /**
   * Report, or delete one's own, for the post or an answer, after any
   * other actions for it in the same row.
   */
  const itemActions = (
    itemId: number,
    own: boolean,
    before: React.ReactNode = null,
  ) => (
    <>
      <View style={styles.actions}>
        {before}
        {own ? (
          <SmallAction
            icon="trash-outline"
            label={t('community.post.delete')}
            onPress={() => setDeleting(deleting === itemId ? null : itemId)}
            tone="danger"
          />
        ) : signedIn && reported.includes(itemId) ? (
          <Text style={styles.reported}>{t('community.post.reported')}</Text>
        ) : signedIn ? (
          <SmallAction
            icon="flag-outline"
            label={t('community.post.report')}
            onPress={() => {
              setReportError(null);
              setReporting(reporting === itemId ? null : itemId);
            }}
          />
        ) : null}
      </View>
      {reporting === itemId ? (
        <ReportPanel
          title={t('community.report.title')}
          reasons={REPORT_REASONS}
          reasonLabel={(reason) => reasonName(t, reason)}
          sending={busy === itemId}
          error={reportError}
          onCancel={() => setReporting(null)}
          onSend={(reason, note) => sendReport(itemId, reason, note)}
        />
      ) : null}
      {deleting === itemId ? (
        <View style={styles.confirm}>
          <Text style={styles.confirmText}>
            {itemId === postId
              ? t('community.post.deletePostConfirm')
              : t('community.post.deleteAnswerConfirm')}
          </Text>
          <View style={styles.buttons}>
            <Button
              label={t('community.post.deleteYes')}
              variant="danger"
              disabled={busy === itemId}
              onPress={() => remove(itemId)}
            />
            <Button
              label={t('community.post.deleteNo')}
              variant="secondary"
              onPress={() => setDeleting(null)}
            />
          </View>
        </View>
      ) : null}
      {actionError?.id === itemId ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {actionError.text}
        </Text>
      ) : null}
    </>
  );

  let composer: React.ReactElement;
  if (!signedIn) {
    composer = (
      <View style={styles.prompt}>
        <Text style={styles.promptText}>{t('community.post.signIn')}</Text>
        <Button
          label={t('community.post.signInButton')}
          variant="secondary"
          onPress={() =>
            router.push({ pathname: '/phone', params: { next: path } })
          }
        />
      </View>
    );
  } else if (viewer && !viewer.canAnswer) {
    composer = (
      <View style={styles.prompt}>
        <Text style={styles.promptText}>{t('community.post.needProfile')}</Text>
        <Button
          label={t('community.post.editProfile')}
          variant="secondary"
          onPress={() => router.push('/profile/edit')}
        />
      </View>
    );
  } else {
    composer = (
      <View style={styles.composer}>
        <FormField
          label={
            isTip
              ? t('community.post.replyLabel')
              : t('community.post.answerLabel')
          }
          hint={t('community.post.answerHint')}
          value={answer}
          onChangeText={(value) => {
            setAnswer(value);
            setAnswerProblem(null);
          }}
          error={answerProblem}
          maxLength={MAX_ANSWER}
          multiline
        />
        <Button
          label={
            sending ? t('community.post.sending') : t('community.post.send')
          }
          onPress={send}
          disabled={sending}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader title={t('community.post.title')} onBack={leave} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.kind}>
          <Ionicons
            name={KIND_ICONS[post.kind]}
            size={18}
            color={Colors.accentInk}
          />
          <Text style={styles.kindText}>{kindName(t, post.kind)}</Text>
          {post.park ? (
            <Text style={styles.park}>· {parkName(post.park, language)}</Text>
          ) : null}
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {post.title}
        </Text>
        <AuthorLine author={post.author} date={date} />
        {post.photoUrl ? (
          <Image
            source={{ uri: post.photoUrl }}
            style={styles.photo}
            resizeMode="contain"
            accessibilityLabel={t('community.photo')}
          />
        ) : null}
        {post.body ? <Text style={styles.body}>{post.body}</Text> : null}
        {itemActions(post.id, viewer?.isAuthor === true)}

        <Text style={styles.section} accessibilityRole="header">
          {isTip ? t('community.post.replies') : t('community.post.answers')}
          {answers.length
            ? ` · ${answerCount(t, post.kind, answers.length)}`
            : ''}
        </Text>
        {answers.length === 0 ? (
          <Text style={styles.none}>
            {isTip
              ? t('community.post.noReplies')
              : t('community.post.noAnswers')}
          </Text>
        ) : null}
        {answers.map((item) => {
          const own = viewer?.ownAnswers.includes(item.id) === true;
          const marked = viewer?.markedHelpful.includes(item.id) === true;
          const answerDate = item.publishedAt
            ? formatDay(new Date(item.publishedAt), language)
            : null;
          return (
            <View
              key={item.id}
              style={[styles.answer, item.accepted && styles.chosenAnswer]}
            >
              {item.accepted ? (
                <View style={styles.chosen}>
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={Colors.success}
                  />
                  <Text style={styles.chosenText}>
                    {t('community.post.chosen')}
                  </Text>
                </View>
              ) : null}
              <AuthorLine author={item.author} date={answerDate} />
              <Text style={styles.answerBody}>{item.body}</Text>
              {item.helpful > 0 ? (
                <Text style={styles.helpful}>
                  {t('community.post.helpful', { count: item.helpful })}
                </Text>
              ) : null}
              {itemActions(
                item.id,
                own,
                <>
                  {viewer?.canMarkHelpful && !own ? (
                    <SmallAction
                      icon={marked ? 'thumbs-up' : 'thumbs-up-outline'}
                      label={
                        marked
                          ? t('community.post.markedHelpful')
                          : t('community.post.markHelpful')
                      }
                      selected={marked}
                      disabled={busy === item.id}
                      onPress={() => toggleHelpful(item, marked)}
                    />
                  ) : null}
                  {viewer?.isAuthor && !isTip ? (
                    <SmallAction
                      icon={
                        item.accepted
                          ? 'close-circle-outline'
                          : 'checkmark-circle-outline'
                      }
                      label={
                        item.accepted
                          ? t('community.post.unchoose')
                          : t('community.post.choose')
                      }
                      disabled={busy === item.id}
                      onPress={() => toggleChosen(item)}
                    />
                  ) : null}
                </>,
              )}
            </View>
          );
        })}

        {notice ? (
          <View
            style={[
              styles.notice,
              notice.kind === 'error' && styles.noticeError,
            ]}
            accessibilityLiveRegion="polite"
            accessibilityRole={notice.kind === 'error' ? 'alert' : undefined}
          >
            <Text
              style={[
                styles.noticeText,
                notice.kind === 'error' && styles.errorText,
              ]}
            >
              {notice.text}
            </Text>
          </View>
        ) : null}
        {composer}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.ground },
  content: {
    padding: 20,
    paddingBottom: 40,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    gap: 10,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kindText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.accentInk,
  },
  park: {
    flexShrink: 1,
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    lineHeight: 30,
    color: Colors.ink,
  },
  photo: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
  },
  section: {
    fontFamily: Fonts.semibold,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.ink,
    marginTop: 14,
  },
  none: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.muted,
  },
  answer: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    padding: 14,
    gap: 8,
  },
  chosenAnswer: { borderColor: Colors.success, borderWidth: 2 },
  chosen: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chosenText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.success,
  },
  answerBody: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.ink,
  },
  helpful: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reported: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  confirm: {
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.errorLine,
    backgroundColor: Colors.errorBg,
    borderRadius: Radius.md,
    gap: 10,
  },
  confirmText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.ink,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
  prompt: {
    marginTop: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    gap: 10,
  },
  promptText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  composer: { marginTop: 10 },
  notice: {
    marginTop: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
  },
  noticeError: {
    borderColor: Colors.errorLine,
    backgroundColor: Colors.errorBg,
  },
  noticeText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.primaryDark,
  },
  errorText: { color: Colors.error },
});
