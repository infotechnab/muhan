import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import ChoiceChips from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import SelectField from '@/components/form/SelectField';
import {
  errorText,
  kindName,
  problemText,
  waitText,
} from '@/components/community/labels';
import PhotoPicker from '@/components/report/PhotoPicker';
import ScreenHeader from '@/components/report/ScreenHeader';
import { useReporter } from '@/context/ReporterContext';
import { currentLanguage } from '@/i18n';
import {
  checkPost,
  CommunityError,
  createPost,
  HeldFor,
  MAX_BODY,
  MAX_TITLE,
  POST_KINDS,
  PostField,
  PostFields,
  PostKind,
} from '@/lib/community';
import {
  getMyProfile,
  listParks,
  OwnProfile,
  Park,
  parkName,
} from '@/lib/profile';
import { ReporterError } from '@/lib/reporter';

const NEW_PATH = '/community/new';

/** The server's names for the form's fields, for its "invalid" answers. */
const SERVER_FIELDS: Record<string, PostField> = {
  title: 'title',
  body: 'body',
  photo: 'photo',
};

/** A new tip, question or "What is this?" photo. */
export default function NewPostScreen() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const { reporter, isLoading, headers, expire } = useReporter();
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading');
  const [profile, setProfile] = useState<OwnProfile | null>(null);
  const [parks, setParks] = useState<Park[]>([]);
  const [fields, setFields] = useState<PostFields>({
    kind: 'question',
    title: '',
    body: '',
    park: null,
    photo: null,
  });
  const [problems, setProblems] = useState<Partial<Record<PostField, string>>>(
    {},
  );
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  /** Sent, and waiting for park staff to check it. */
  const [waiting, setWaiting] = useState<HeldFor | null>(null);

  useEffect(() => {
    if (!isLoading && !reporter)
      router.replace({ pathname: '/phone', params: { next: NEW_PATH } });
  }, [isLoading, reporter]);

  const reporterId = reporter?.id ?? null;
  const load = useCallback(() => {
    getMyProfile(headers())
      .then((found) => {
        setProfile(found);
        setState('ready');
      })
      .catch((failure) => {
        if (failure instanceof ReporterError && failure.code === 'unauthorized')
          expire();
        else setState('failed');
      });
  }, [headers, expire]);

  useEffect(() => {
    if (reporterId !== null) load();
  }, [reporterId, load]);

  useEffect(() => {
    listParks()
      .then(setParks)
      .catch(() => undefined);
  }, []);

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/community');

  const update = (next: Partial<PostFields>) => {
    setFields((current) => ({ ...current, ...next }));
    setProblems({});
    setError(null);
  };

  const chooseKind = (kind: PostKind) => {
    // A "What is this?" post starts with the usual question.
    const title =
      kind === 'identify' && !fields.title.trim()
        ? t('community.compose.identifyTitle')
        : fields.title;
    update({ kind, title });
  };

  const send = async () => {
    const found = checkPost(fields);
    const shown: Partial<Record<PostField, string>> = {};
    for (const [field, problem] of Object.entries(found)) {
      if (problem) shown[field as PostField] = problemText(t, problem);
    }
    if (Object.keys(shown).length) {
      setProblems(shown);
      setError(t('community.compose.fixFields'));
      return;
    }
    setSending(true);
    setError(null);
    try {
      const saved = await createPost(fields, headers());
      if (saved.status === 'published') {
        router.replace(`/community/${saved.id}`);
      } else {
        setWaiting(saved.heldFor ?? 'new_member');
      }
    } catch (failure) {
      const code = failure instanceof CommunityError ? failure.code : 'unknown';
      if (code === 'unauthorized') {
        expire();
        return;
      }
      if (code === 'invalid' && failure instanceof CommunityError) {
        const marked: Partial<Record<PostField, string>> = {};
        for (const name of failure.fields) {
          const field = SERVER_FIELDS[name];
          if (field) marked[field] = problemText(t, 'invalid');
        }
        setProblems(marked);
        setError(t('community.compose.fixFields'));
      } else {
        setError(errorText(t, code));
      }
    } finally {
      setSending(false);
    }
  };

  const header = (
    <ScreenHeader title={t('community.compose.title')} onBack={leave} />
  );

  if (!reporter || state !== 'ready') {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        {header}
        <View style={styles.center}>
          {state === 'failed' ? (
            <>
              <Text style={styles.message}>{t('community.loadError')}</Text>
              <Button
                label={t('common.retry')}
                variant="secondary"
                onPress={() => {
                  setState('loading');
                  load();
                }}
              />
            </>
          ) : (
            <ActivityIndicator
              color={Colors.primary}
              accessibilityLabel={t('common.loading')}
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (waiting) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        {header}
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.done} accessibilityLiveRegion="polite">
            <Ionicons name="time-outline" size={28} color={Colors.primary} />
            <Text style={styles.doneTitle} accessibilityRole="header">
              {t('community.compose.sentTitle')}
            </Text>
            <Text style={styles.doneText}>{waitText(t, waiting)}</Text>
          </View>
          <View style={styles.buttons}>
            <Button
              label={t('community.compose.openMine')}
              onPress={() => router.replace('/community/mine')}
            />
            <Button
              label={t('community.compose.back')}
              variant="secondary"
              onPress={leave}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const canPost =
    profile !== null &&
    profile.isPublic &&
    profile.adultConfirmed &&
    !profile.hidden;
  if (!canPost) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        {header}
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.cardTitle} accessibilityRole="header">
              {t('community.compose.needProfileTitle')}
            </Text>
            <Text style={styles.cardText}>
              {profile?.hidden
                ? t('community.compose.hiddenProfile')
                : t('community.compose.needProfileBody')}
            </Text>
            {!profile?.hidden ? (
              <Button
                label={t('community.post.editProfile')}
                onPress={() => router.push('/profile/edit')}
              />
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {header}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <ChoiceChips<PostKind>
          label={t('community.compose.kind')}
          hint={t(`community.compose.kindHints.${fields.kind}`)}
          options={POST_KINDS.map((kind) => ({
            value: kind,
            label: kindName(t, kind),
          }))}
          value={fields.kind}
          onChange={chooseKind}
        />
        <FormField
          label={t(`community.compose.titleLabels.${fields.kind}`)}
          value={fields.title}
          onChangeText={(title) => update({ title })}
          error={problems.title}
          maxLength={MAX_TITLE}
        />
        <FormField
          label={t('community.compose.body')}
          value={fields.body}
          onChangeText={(body) => update({ body })}
          error={problems.body}
          maxLength={MAX_BODY}
          multiline
        />
        <PhotoPicker
          label={t('community.compose.photo')}
          hint={t('community.compose.photoHint')}
          photos={fields.photo ? [fields.photo] : []}
          onChange={(photos) => update({ photo: photos[0] ?? null })}
          max={1}
          onBusyChange={setPhotoBusy}
        />
        {problems.photo ? (
          <Text style={styles.fieldError} accessibilityLiveRegion="polite">
            {problems.photo}
          </Text>
        ) : null}
        <SelectField<number>
          label={t('community.compose.park')}
          placeholder={t('community.compose.noPark')}
          options={parks.map((park) => ({
            value: park.id,
            label: parkName(park, language),
          }))}
          value={fields.park}
          onChange={(park) => update({ park })}
          clearable
          clearLabel={t('community.compose.noPark')}
        />
        <View style={styles.rules}>
          <Ionicons
            name="shield-checkmark-outline"
            size={20}
            color={Colors.accentInk}
          />
          <Text style={styles.rulesText}>{t('community.compose.rules')}</Text>
        </View>
        {error ? (
          <Text
            style={styles.error}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {error}
          </Text>
        ) : null}
        <Button
          label={
            sending
              ? t('community.compose.sending')
              : t('community.compose.send')
          }
          onPress={send}
          disabled={sending || photoBusy}
        />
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
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    padding: 16,
    gap: 10,
  },
  cardTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.ink,
  },
  cardText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  fieldError: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.error,
    marginTop: -8,
    marginBottom: 12,
  },
  rules: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.accentBg,
    borderWidth: 1,
    borderColor: Colors.accentLine,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 16,
  },
  rulesText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.accentInk,
  },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
    marginBottom: 12,
  },
  done: {
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    borderRadius: Radius.md,
    padding: 16,
    marginBottom: 16,
  },
  doneTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 20,
    lineHeight: 28,
    color: Colors.ink,
  },
  doneText: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
  },
  buttons: { gap: 10 },
});
