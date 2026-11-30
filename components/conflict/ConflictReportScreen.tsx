// Conflict reporting is taken out of the app for now: Muhan leads with Learn
// and Community, and the Report tab offers wildlife sightings only. This
// screen, its steps (components/conflict/) and lib/conflict.ts are kept so it
// can come back. To bring it back: move this file to app/report/conflict.tsx,
// add <Stack.Screen name="report/conflict" /> in app/_layout.tsx, and put the
// conflict card back on the Report tab and the Conflicts filter in My reports.
import React, {
  ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import DocumentSlots from '@/components/form/DocumentSlots';
import ScreenHeader from '@/components/report/ScreenHeader';
import AnimalStep from '@/components/conflict/AnimalStep';
import CropsStep from '@/components/conflict/CropsStep';
import DamageStep from '@/components/conflict/DamageStep';
import HumanStep from '@/components/conflict/HumanStep';
import LivestockStep from '@/components/conflict/LivestockStep';
import MoreStep from '@/components/conflict/MoreStep';
import OtherStep from '@/components/conflict/OtherStep';
import PropertyStep from '@/components/conflict/PropertyStep';
import ReviewStep from '@/components/conflict/ReviewStep';
import WhenStep from '@/components/conflict/WhenStep';
import { dynamicT, StepProps } from '@/components/conflict/shared';
import { useReporter } from '@/context/ReporterContext';
import {
  checkStep,
  ConflictDraft,
  ConflictFiles,
  documentSlotsFor,
  DocumentKind,
  emptyDraft,
  firstIncompleteStep,
  Problems,
  sendConflictReport,
  StepId,
  UploadCache,
  stepsFor,
} from '@/lib/conflict';
import { clearDraft, loadDraft, saveDraft } from '@/lib/conflictDraft';
import { keepConflict, waitReason } from '@/lib/outbox';
import { ReporterError } from '@/lib/reporter';
import { reporterErrorMessage } from '@/lib/reporterMessages';

const CONFLICT_PATH = '/report/conflict';
const SAVE_DELAY_MS = 600;

const emptyFiles = (): ConflictFiles => ({ photos: [], documents: {} });
const DOCUMENT_KINDS: StepId[] = ['human', 'livestock', 'crops', 'property'];

export default function ConflictReportScreen() {
  const { t } = useTranslation();
  const { reporter, isLoading, headers, expire } = useReporter();

  const [draft, setDraft] = useState<ConflictDraft | null>(null);
  const [files, setFiles] = useState<ConflictFiles>(emptyFiles);
  const [restored, setRestored] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [problems, setProblems] = useState<Problems>({});
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [sending, setSending] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [sendError, setSendError] = useState<{
    text: string;
    signIn?: boolean;
  } | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);
  /** Kept on the phone, to send once there is a connection. */
  const [kept, setKept] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Files already on the server, so that trying again doesn't resend them.
  const uploaded = useRef<UploadCache>(new Map());

  // Reporting needs the phone sign-in.
  useEffect(() => {
    if (!isLoading && !reporter)
      router.replace({ pathname: '/phone', params: { next: CONFLICT_PATH } });
  }, [isLoading, reporter]);

  // Picks up an unfinished report, or starts a new one.
  useEffect(() => {
    if (!reporter || draft) return;
    let cancelled = false;
    loadDraft(reporter.id).then((saved) => {
      if (cancelled) return;
      setDraft(saved ?? emptyDraft(reporter));
      setRestored(!!saved);
    });
    return () => {
      cancelled = true;
    };
  }, [reporter, draft]);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  const update = useCallback((patch: Partial<ConflictDraft>) => {
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        saveDraft(next).catch((error) =>
          console.warn('Could not save draft', error),
        );
      }, SAVE_DELAY_MS);
      return next;
    });
  }, []);

  const steps = draft ? stepsFor(draft) : [];
  const index = Math.min(stepIndex, Math.max(steps.length - 1, 0));
  const step = steps[index];

  // An answer clears the message under it; other messages stay.
  useEffect(() => {
    if (!draft || !step) return;
    setProblems((current) => {
      const keys = Object.keys(current);
      if (!keys.length) return current;
      const still = checkStep(step, draft);
      const next: Problems = {};
      for (const key of keys) if (still[key]) next[key] = still[key];
      return Object.keys(next).length === keys.length ? current : next;
    });
  }, [draft, step]);

  const scrollTop = () => scroll.current?.scrollTo({ y: 0, animated: false });

  const goTo = useCallback(
    (target: StepId) => {
      if (!draft) return;
      const at = stepsFor(draft).indexOf(target);
      if (at >= 0) {
        setStepIndex(at);
        setProblems({});
        setSendError(null);
        scrollTop();
      }
    },
    [draft],
  );

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/report');

  const back = useCallback(() => {
    if (index === 0) {
      leave();
    } else {
      setStepIndex(index - 1);
      setProblems({});
      setSendError(null);
      scrollTop();
    }
    return true;
  }, [index]);

  // Android's back button goes to the previous step.
  useFocusEffect(
    useCallback(() => {
      if (sentId) return undefined;
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        back,
      );
      return () => subscription.remove();
    }, [back, sentId]),
  );

  const next = () => {
    if (!draft || !step) return;
    const found = checkStep(step, draft);
    setProblems(found);
    if (Object.keys(found).length) {
      scrollTop();
      return;
    }
    setStepIndex(index + 1);
    scrollTop();
  };

  const send = async () => {
    if (!draft || sending) return;
    const missing = firstIncompleteStep(draft);
    if (missing) {
      goTo(missing);
      setProblems(checkStep(missing, draft));
      return;
    }
    setSendError(null);
    setSending({ done: 0, total: 1 });
    try {
      const id = await sendConflictReport(
        draft,
        files,
        headers(),
        (done, total) => setSending({ done, total }),
        uploaded.current,
      );
      if (saveTimer.current) clearTimeout(saveTimer.current);
      await clearDraft().catch(() => undefined);
      setSentId(id);
    } catch (error) {
      const code = error instanceof ReporterError ? error.code : 'unknown';
      const wait = waitReason(error);
      if (reporter && wait) {
        try {
          // No connection, or the server is busy: send it later. The
          // outbox now has the report, so the draft goes.
          await keepConflict(reporter.id, draft, files, uploaded.current, wait);
          if (saveTimer.current) clearTimeout(saveTimer.current);
          await clearDraft().catch(() => undefined);
          setKept(true);
          setSentId(draft.eventId);
          // Kept for when they sign in again.
          if (code === 'unauthorized') await expire();
          return;
        } catch (keepError) {
          console.warn('Could not keep the report', keepError);
        }
      }
      if (code === 'unauthorized') {
        setSendError({ text: t('conflict.errors.signedOut'), signIn: true });
        await expire();
      } else if (code === 'network')
        setSendError({ text: t('conflict.errors.network') });
      else if (code === 'too_many')
        setSendError({ text: t('conflict.errors.tooMany') });
      else if (code === 'too_large')
        setSendError({ text: t('conflict.errors.tooLarge') });
      else if (code === 'invalid')
        setSendError({ text: t('conflict.errors.invalid') });
      else setSendError({ text: reporterErrorMessage(t, error) });
    } finally {
      setSending(null);
    }
  };

  const startOver = async () => {
    if (!reporter) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    await clearDraft().catch(() => undefined);
    setDraft(emptyDraft(reporter));
    setFiles(emptyFiles());
    uploaded.current = new Map();
    setRestored(false);
    setStepIndex(0);
    setProblems({});
    setSendError(null);
    setSentId(null);
    setKept(false);
    setConfirmDiscard(false);
    scrollTop();
  };

  const header = (subtitle?: string) => (
    <ScreenHeader
      title={t('conflict.title')}
      subtitle={subtitle}
      onBack={sentId ? leave : back}
    />
  );

  if (!reporter) return null;

  if (reporter.status === 'suspended') {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={t('conflict.title')} onBack={leave} />
        <View style={styles.center}>
          <Text style={styles.errorText}>{t('report.suspended')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (sentId) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        {header()}
        <View style={styles.center} accessibilityLiveRegion="polite">
          <View style={[styles.doneIcon, kept && styles.keptIcon]}>
            <Ionicons
              name={kept ? 'time-outline' : 'checkmark'}
              size={40}
              color={Colors.onDark}
            />
          </View>
          <Text style={styles.doneTitle} accessibilityRole="header">
            {kept ? t('outbox.keptTitle') : t('conflict.sent.title')}
          </Text>
          <Text style={styles.doneBody}>
            {kept
              ? Platform.OS === 'web'
                ? t('outbox.keptConflictBodyWeb', { id: sentId })
                : t('outbox.keptConflictBody', { id: sentId })
              : t('conflict.sent.body', { id: sentId })}
          </Text>
          {kept ? (
            <Button
              label={t('outbox.seeWaiting')}
              variant="secondary"
              onPress={() => router.replace('/report/mine')}
              style={styles.doneButton}
            />
          ) : null}
          <Button
            label={t('conflict.sent.another')}
            variant="secondary"
            onPress={startOver}
            style={styles.doneButton}
          />
          <Button
            label={t('conflict.sent.done')}
            onPress={() => router.replace('/report')}
            style={styles.doneButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (!draft || !step) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        {header()}
        <View style={styles.center}>
          <ActivityIndicator
            color={Colors.primary}
            accessibilityLabel={t('common.loading')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const problem = (key: string) => {
    const found = problems[key];
    return found ? dynamicT(t, `conflict.problems.${found}`) : null;
  };
  const props: StepProps = { draft, update, problem };
  const hasProblems = Object.keys(problems).length > 0;
  const isReview = step === 'review';
  const documentKind = DOCUMENT_KINDS.includes(step)
    ? (step as DocumentKind)
    : null;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {header(
        `${t('conflict.stepOf', { step: index + 1, total: steps.length })} · ${dynamicT(
          t,
          `conflict.steps.${step}`,
        )}`,
      )}
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 1, max: steps.length, now: index + 1 }}
      >
        <View
          style={[
            styles.fill,
            { width: `${((index + 1) / steps.length) * 100}%` },
          ]}
        />
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {restored && index === 0 ? (
            <View style={styles.restored}>
              <Text style={styles.restoredText}>{t('conflict.restored')}</Text>
              <Button
                label={t('conflict.startAgain')}
                variant="ghost"
                onPress={() => setConfirmDiscard(true)}
              />
            </View>
          ) : null}
          {hasProblems ? (
            <View style={styles.problemBanner} accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle" size={20} color={Colors.error} />
              <Text style={styles.problemText}>{t('conflict.fixStep')}</Text>
            </View>
          ) : null}

          {step === 'when' ? <WhenStep {...props} /> : null}
          {step === 'animal' ? <AnimalStep {...props} /> : null}
          {step === 'damage' ? <DamageStep {...props} /> : null}
          {step === 'human' ? <HumanStep {...props} /> : null}
          {step === 'livestock' ? <LivestockStep {...props} /> : null}
          {step === 'crops' ? <CropsStep {...props} /> : null}
          {step === 'property' ? <PropertyStep {...props} /> : null}
          {step === 'other' ? <OtherStep {...props} /> : null}
          {step === 'more' ? (
            <MoreStep
              {...props}
              photos={files.photos}
              onPhotosChange={(photos) =>
                setFiles((current) => ({ ...current, photos }))
              }
              onBusyChange={setBusy}
            />
          ) : null}
          {isReview ? (
            <ReviewStep draft={draft} files={files} goTo={goTo} />
          ) : null}

          {documentKind ? (
            <View style={styles.documents}>
              <DocumentSlots
                label={t('conflict.documents.title')}
                hint={t('conflict.documents.hint')}
                slots={documentSlotsFor(documentKind, draft).map((key) => ({
                  key,
                  label: dynamicT(t, `conflict.documents.${key}`),
                }))}
                files={files.documents[documentKind] ?? {}}
                onChange={(slots) =>
                  setFiles((current) => ({
                    ...current,
                    documents: { ...current.documents, [documentKind]: slots },
                  }))
                }
              />
            </View>
          ) : null}

          {sendError ? (
            <View style={styles.sendError} accessibilityLiveRegion="polite">
              <Text style={styles.errorText}>{sendError.text}</Text>
              {sendError.signIn ? (
                <Button
                  label={t('conflict.errors.signIn')}
                  onPress={() =>
                    router.push({
                      pathname: '/phone',
                      params: { next: CONFLICT_PATH },
                    })
                  }
                />
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          {index > 0 ? (
            <Button
              label={t('conflict.back')}
              variant="secondary"
              onPress={back}
              disabled={!!sending}
              style={styles.footerButton}
            />
          ) : null}
          {isReview ? (
            <Button
              label={
                sending
                  ? t('conflict.review.sending', {
                      done: Math.min(sending.done + 1, sending.total),
                      total: sending.total,
                    })
                  : t('conflict.review.send')
              }
              onPress={send}
              disabled={!!sending || busy}
              style={styles.footerMain}
            />
          ) : (
            <Button
              label={t('conflict.next')}
              onPress={next}
              disabled={busy}
              style={styles.footerMain}
            />
          )}
        </View>
      </KeyboardAvoidingView>

      <Modal
        visible={confirmDiscard}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDiscard(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet} accessibilityViewIsModal>
            <Text style={styles.sheetTitle} accessibilityRole="header">
              {t('conflict.discardTitle')}
            </Text>
            <Text style={styles.sheetBody}>{t('conflict.discardBody')}</Text>
            <Button label={t('conflict.discard')} onPress={startOver} />
            <Button
              label={t('conflict.keep')}
              variant="ghost"
              onPress={() => setConfirmDiscard(false)}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.ground },
  flex: { flex: 1 },
  track: { height: 4, backgroundColor: Colors.primaryTint },
  fill: { height: 4, backgroundColor: Colors.primary },
  content: {
    paddingBottom: 32,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  restored: {
    margin: 20,
    marginBottom: 0,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentBg,
    borderWidth: 1,
    borderColor: Colors.accentLine,
    gap: 4,
  },
  restoredText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.accentInk,
  },
  problemBanner: {
    flexDirection: 'row',
    gap: 8,
    margin: 20,
    marginBottom: 0,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.errorBg,
    borderWidth: 1,
    borderColor: Colors.errorLine,
  },
  problemText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
  documents: { paddingHorizontal: 20 },
  sendError: { marginHorizontal: 20, marginTop: 8, gap: 10 },
  errorText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    backgroundColor: Colors.surface,
  },
  footerButton: { flexBasis: 110, flexGrow: 0 },
  footerMain: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 8,
  },
  doneIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  doneTitle: {
    fontFamily: Fonts.bold,
    fontSize: 24,
    lineHeight: 32,
    color: Colors.ink,
    textAlign: 'center',
  },
  doneBody: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
  doneButton: { alignSelf: 'stretch', marginTop: 8 },
  keptIcon: { backgroundColor: Colors.accentInk },
  backdrop: {
    flex: 1,
    backgroundColor: Colors.scrim,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: 20,
    paddingBottom: 32,
    gap: 12,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  sheetTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    lineHeight: 30,
    color: Colors.ink,
  },
  sheetBody: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
  },
});
