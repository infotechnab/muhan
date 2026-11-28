import React, {
  ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import ChoiceChips from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import CheckRow from '@/components/form/CheckRow';
import DocumentSlots from '@/components/form/DocumentSlots';
import MultiChips from '@/components/form/MultiChips';
import ScreenHeader from '@/components/report/ScreenHeader';
import { dynamicT } from '@/components/conflict/shared';
import { useReporter } from '@/context/ReporterContext';
import { currentLanguage, Language } from '@/i18n';
import type { Attachment } from '@/lib/conflict';
import { formatDate } from '@/lib/format';
import {
  Check,
  CHECKED_ROLES,
  checkProfile,
  CONTACT_ROLES,
  deleteProfile,
  getMyProfile,
  listParks,
  MAX_BIO,
  MAX_LANGUAGES,
  MAX_NAME,
  MAX_PARKS,
  OwnProfile,
  Park,
  parkName,
  PROFILE_LANGUAGES,
  PROFILE_ROLES,
  ProfileField,
  ProfileFields,
  profileFields,
  ProfileProblem,
  ProfileRole,
  requestCheck,
  saveProfile,
  SERVER_FIELDS,
} from '@/lib/profile';
import { ReporterError } from '@/lib/reporter';

const EDIT_PATH = '/profile/edit';

type Message = { kind: 'ok' | 'error'; text: string } | null;

/** The message for a failed call that isn't about one answer. */
function failureText(t: TFunction, failure: unknown): string {
  const code = failure instanceof ReporterError ? failure.code : 'unknown';
  switch (code) {
    case 'network':
      return t('phone.errors.network');
    case 'too_many':
      return t('phone.errors.tooMany');
    case 'suspended':
      return t('phone.errors.suspended');
    default:
      return t('phone.errors.unknown');
  }
}

/** "+977 98XXXXXXXX" for a number the server gives as +97798XXXXXXXX. */
function showNumber(phone: string): string {
  const match = phone.match(/^\+977(9\d{9})$/);
  return match ? `+977 ${match[1]}` : phone;
}

/** Making and changing your public profile, and sending a licence or letter. */
export default function EditProfileScreen() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const { reporter, isLoading, headers, expire } = useReporter();
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading');
  const [saved, setSaved] = useState<OwnProfile | null>(null);
  const [fields, setFields] = useState<ProfileFields>(profileFields(null));
  const [parks, setParks] = useState<Park[] | null>(null);
  const [parksFailed, setParksFailed] = useState(false);
  const [problems, setProblems] = useState<
    Partial<Record<ProfileField, ProfileProblem>>
  >({});
  const [limit, setLimit] = useState<'parks' | 'languages' | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [file, setFile] = useState<Partial<Record<'document', Attachment>>>({});
  const [sendingCheck, setSendingCheck] = useState(false);
  const [checkMessage, setCheckMessage] = useState<Message>(null);
  const reporterId = reporter?.id ?? null;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (!isLoading && !reporter)
      router.replace({ pathname: '/phone', params: { next: EDIT_PATH } });
  }, [isLoading, reporter]);

  // Starts in the "loading" state, so the first load doesn't set it.
  const load = useCallback(() => {
    getMyProfile(headers())
      .then((profile) => {
        setSaved(profile);
        setFields(profileFields(profile));
        setState('ready');
      })
      .catch((failure) => {
        if (failure instanceof ReporterError && failure.code === 'unauthorized')
          expire();
        else setState('failed');
      });
  }, [headers, expire]);

  const loadParks = useCallback(() => {
    listParks()
      .then(setParks)
      .catch(() => setParksFailed(true));
  }, []);

  useEffect(() => {
    if (reporterId === null) return;
    load();
    loadParks();
  }, [reporterId, load, loadParks]);

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/profile');
  const retry = () => {
    setState('loading');
    load();
  };
  const retryParks = () => {
    setParksFailed(false);
    loadParks();
  };

  if (!reporter) return null;

  const update = (next: Partial<ProfileFields>) => {
    const merged = { ...fields, ...next };
    setFields(merged);
    setMessage(null);
    // Once marked, a fixed answer stops being red as soon as it is fixed.
    if (Object.keys(problems).length) setProblems(checkProfile(merged));
  };

  const problemText = (field: ProfileField) => {
    const found = problems[field];
    return found ? dynamicT(t, `profileEdit.problems.${found}`) : null;
  };

  const save = async () => {
    const found = checkProfile(fields);
    setProblems(found);
    setMessage(null);
    if (Object.keys(found).length) {
      setMessage({ kind: 'error', text: t('profileEdit.fixFields') });
      return;
    }
    setSaving(true);
    try {
      // A park that is no longer on the list can't be kept.
      const known = parks ? new Set(parks.map((park) => park.id)) : null;
      const profile = await saveProfile(
        {
          ...fields,
          parks: known
            ? fields.parks.filter((id) => known.has(id))
            : fields.parks,
        },
        headers(),
      );
      setSaved(profile);
      setFields(profileFields(profile));
      setLimit(null);
      setMessage({ kind: 'ok', text: t('profileEdit.saved') });
    } catch (failure) {
      if (failure instanceof ReporterError && failure.code === 'unauthorized') {
        await expire();
        return;
      }
      if (failure instanceof ReporterError && failure.code === 'invalid') {
        const marked: Partial<Record<ProfileField, ProfileProblem>> = {};
        for (const name of failure.fields) {
          const field = SERVER_FIELDS[name];
          if (field)
            marked[field] = field === 'adultConfirmed' ? 'adult' : 'invalid';
        }
        if (Object.keys(marked).length) {
          setProblems(marked);
          setMessage({ kind: 'error', text: t('profileEdit.fixFields') });
          return;
        }
      }
      setMessage({ kind: 'error', text: failureText(t, failure) });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    setMessage(null);
    try {
      await deleteProfile(headers());
      setDeleted(true);
    } catch (failure) {
      if (failure instanceof ReporterError && failure.code === 'unauthorized') {
        await expire();
        return;
      }
      setMessage({ kind: 'error', text: failureText(t, failure) });
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const sendCheck = async () => {
    const document = file.document;
    if (!document || !saved) return;
    setSendingCheck(true);
    setCheckMessage(null);
    try {
      const check = await requestCheck(saved.role, document, headers());
      // The check's status ("Sent on…") shows that it went.
      setSaved({ ...saved, check });
      setFile({});
    } catch (failure) {
      if (failure instanceof ReporterError && failure.code === 'unauthorized') {
        await expire();
        return;
      }
      const code = failure instanceof ReporterError ? failure.code : null;
      setCheckMessage({
        kind: 'error',
        text:
          code === 'exists'
            ? t('profileEdit.check.alreadyWaiting')
            : code === 'invalid' || code === 'too_large'
              ? t('profileEdit.check.badFile')
              : failureText(t, failure),
      });
      // One sent from another phone may be waiting: show it, and keep
      // the answers being typed.
      if (code === 'exists')
        getMyProfile(headers())
          .then((profile) => profile && setSaved(profile))
          .catch(() => undefined);
    } finally {
      setSendingCheck(false);
    }
  };

  let body: React.ReactNode;
  if (deleted) {
    body = (
      <View style={styles.done} accessibilityLiveRegion="polite">
        <Text style={styles.intro}>{t('profileEdit.deleted')}</Text>
        <Button label={t('profileEdit.done')} onPress={leave} />
      </View>
    );
  } else if (state !== 'ready') {
    body = (
      <View style={styles.done}>
        <Text style={styles.intro}>
          {state === 'loading'
            ? t('common.loading')
            : t('profileEdit.loadError')}
        </Text>
        {state === 'failed' ? (
          <Button label={t('common.retry')} onPress={retry} />
        ) : null}
      </View>
    );
  } else {
    const suspended = reporter.status === 'suspended';
    const checked = CHECKED_ROLES.includes(fields.role);
    const contact = CONTACT_ROLES.includes(fields.role);
    const roleOptions = PROFILE_ROLES.map((role) => ({
      value: role,
      label: t(`roles.${role}`),
    }));
    const languageOptions = PROFILE_LANGUAGES.map((code) => ({
      value: code,
      label: t(`spokenLanguages.${code}`),
    }));
    const parkOptions = (parks ?? []).map((park) => ({
      value: String(park.id),
      label: parkName(park, language),
    }));
    const phone = saved?.phone ?? `+977${reporter.phone}`;

    body = (
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.intro}>{t('profileEdit.intro')}</Text>
          {suspended ? (
            <Notice tone="error" text={t('phone.errors.suspended')} />
          ) : null}
          {saved?.hidden ? (
            <Notice tone="error" text={t('profileEdit.hidden')} />
          ) : null}

          <FormField
            label={t('profileEdit.displayName')}
            hint={t('profileEdit.displayNameHint')}
            error={problemText('displayName')}
            value={fields.displayName}
            onChangeText={(displayName) => update({ displayName })}
            maxLength={MAX_NAME}
            autoCapitalize="words"
            autoComplete="off"
            textContentType="nickname"
          />

          <ChoiceChips<ProfileRole>
            label={t('profileEdit.role')}
            options={roleOptions}
            value={fields.role}
            onChange={(role) => update({ role })}
          />

          {parks ? (
            <MultiChips
              label={t('profileEdit.parks')}
              hint={t('profileEdit.parksHint', { count: MAX_PARKS })}
              options={parkOptions}
              values={fields.parks.map(String)}
              onChange={(values) => {
                if (values.length > MAX_PARKS) {
                  setLimit('parks');
                  return;
                }
                setLimit(null);
                update({ parks: values.map(Number) });
              }}
              error={
                limit === 'parks'
                  ? t('profileEdit.tooManyParks', { count: MAX_PARKS })
                  : null
              }
            />
          ) : (
            <View style={styles.group}>
              <Text style={styles.label}>{t('profileEdit.parks')}</Text>
              <Text style={styles.note}>
                {parksFailed
                  ? t('profileEdit.parksError')
                  : t('profileEdit.parksLoading')}
              </Text>
              {parksFailed ? (
                <Button
                  label={t('common.retry')}
                  variant="secondary"
                  onPress={retryParks}
                />
              ) : null}
            </View>
          )}

          <MultiChips
            label={t('profileEdit.languages')}
            hint={t('profileEdit.languagesHint', { count: MAX_LANGUAGES })}
            options={languageOptions}
            values={fields.languages}
            onChange={(languages) => {
              if (languages.length > MAX_LANGUAGES) {
                setLimit('languages');
                return;
              }
              setLimit(null);
              update({ languages });
            }}
            error={
              limit === 'languages'
                ? t('profileEdit.tooManyLanguages', { count: MAX_LANGUAGES })
                : null
            }
          />

          <FormField
            label={t('profileEdit.bio')}
            hint={`${t('form.optional')}. ${t('profileEdit.bioHint', { count: MAX_BIO })}`}
            error={problemText('bio')}
            value={fields.bio}
            onChangeText={(bio) => update({ bio })}
            maxLength={MAX_BIO}
            multiline
            numberOfLines={4}
            style={styles.bio}
            textAlignVertical="top"
            autoCapitalize="sentences"
          />

          <View style={styles.group}>
            <CheckRow
              label={t('profileEdit.isPublic')}
              hint={
                fields.isPublic
                  ? t('profileEdit.publicOn')
                  : t('profileEdit.publicOff')
              }
              checked={fields.isPublic}
              onChange={(isPublic) => update({ isPublic })}
            />
            {fields.isPublic && !saved?.adultConfirmed ? (
              <CheckRow
                label={t('profileEdit.adult')}
                hint={t('profileEdit.adultHint')}
                checked={fields.adultConfirmed}
                onChange={(adultConfirmed) => update({ adultConfirmed })}
                error={problemText('adultConfirmed')}
              />
            ) : null}
          </View>

          {contact ? (
            <View style={styles.group}>
              <Text style={styles.section} accessibilityRole="header">
                {t('profileEdit.phoneTitle')}
              </Text>
              <CheckRow
                label={t('profileEdit.showPhone')}
                hint={t('profileEdit.showPhoneHint', {
                  phone: showNumber(phone),
                })}
                checked={fields.showPhone}
                onChange={(showPhone) =>
                  update({
                    showPhone,
                    phoneOnWhatsapp: showPhone && fields.phoneOnWhatsapp,
                  })
                }
              />
              {fields.showPhone ? (
                <CheckRow
                  label={t('profileEdit.whatsapp')}
                  checked={fields.phoneOnWhatsapp}
                  onChange={(phoneOnWhatsapp) => update({ phoneOnWhatsapp })}
                />
              ) : null}
            </View>
          ) : null}

          {message ? (
            <Text
              style={message.kind === 'ok' ? styles.ok : styles.error}
              accessibilityLiveRegion="polite"
            >
              {message.text}
            </Text>
          ) : null}
          <Button
            label={saving ? t('profileEdit.saving') : t('profileEdit.save')}
            onPress={save}
            disabled={saving || deleting || suspended}
          />

          {checked ? (
            <CheckSection
              role={fields.role}
              saved={saved}
              file={file}
              onFile={(next) => {
                setFile(next);
                setCheckMessage(null);
              }}
              sending={sendingCheck}
              message={checkMessage}
              onSend={sendCheck}
              disabled={suspended}
            />
          ) : null}

          {saved ? (
            <View style={styles.deleteArea}>
              {confirmDelete ? (
                <View style={styles.confirm} accessibilityLiveRegion="polite">
                  <Text style={styles.confirmText}>
                    {t('profileEdit.deleteConfirm')}
                  </Text>
                  <Button
                    label={
                      deleting
                        ? t('profileEdit.deleting')
                        : t('profileEdit.deleteYes')
                    }
                    variant="danger"
                    onPress={remove}
                    disabled={deleting}
                  />
                  <Button
                    label={t('profileEdit.deleteNo')}
                    variant="secondary"
                    onPress={() => setConfirmDelete(false)}
                    disabled={deleting}
                  />
                </View>
              ) : (
                <Button
                  label={t('profileEdit.delete')}
                  variant="ghost"
                  icon={
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color={Colors.primary}
                    />
                  }
                  onPress={() => {
                    setConfirmDelete(true);
                    // The question opens at the bottom: bring it into view.
                    setTimeout(() => scroll.current?.scrollToEnd(), 50);
                  }}
                  disabled={saving}
                />
              )}
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader title={t('profileEdit.title')} onBack={leave} />
      {body}
    </SafeAreaView>
  );
}

function Notice({ tone, text }: { tone: 'error' | 'info'; text: string }) {
  return (
    <View style={[styles.notice, tone === 'error' && styles.noticeError]}>
      <Text
        style={[styles.noticeText, tone === 'error' && styles.noticeTextError]}
      >
        {text}
      </Text>
    </View>
  );
}

/** Where the check for a guide's licence or a researcher's letter stands. */
function checkStatus(
  t: TFunction,
  language: Language,
  saved: OwnProfile,
): { text: string; tone: 'ok' | 'waiting' | 'problem' } | null {
  if (saved.verified && saved.verifiedUntil)
    return {
      text: t('profileEdit.check.approved', {
        date: formatDate(saved.verifiedUntil, language),
      }),
      tone: 'ok',
    };
  const check: Check | null = saved.check;
  if (!check || check.role !== saved.role) return null;
  if (check.status === 'pending')
    return {
      text: t('profileEdit.check.pending', {
        date: check.sentAt ? formatDate(check.sentAt, language) : '',
      }),
      tone: 'waiting',
    };
  if (check.status === 'rejected')
    return {
      text: `${
        check.rejectionReason
          ? t('profileEdit.check.rejected', { reason: check.rejectionReason })
          : t('profileEdit.check.rejectedNoReason')
      } ${t('profileEdit.check.sendNew')}`,
      tone: 'problem',
    };
  return { text: t('profileEdit.check.expired'), tone: 'problem' };
}

function CheckSection({
  role,
  saved,
  file,
  onFile,
  sending,
  message,
  onSend,
  disabled,
}: {
  role: ProfileRole;
  saved: OwnProfile | null;
  file: Partial<Record<'document', Attachment>>;
  onFile: (file: Partial<Record<'document', Attachment>>) => void;
  sending: boolean;
  message: Message;
  onSend: () => void;
  disabled: boolean;
}) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const researcher = role === 'researcher';
  // Staff check the role that is saved, so a changed role is saved first.
  const ready = saved !== null && saved.role === role;
  const status = ready ? checkStatus(t, language, saved) : null;
  const waiting = ready && saved.check?.status === 'pending';
  const canSend = ready && !waiting && !saved.verified;

  return (
    <View style={styles.checkCard}>
      <Text style={styles.section} accessibilityRole="header">
        {researcher
          ? t('profileEdit.check.researcherTitle')
          : t('profileEdit.check.guideTitle')}
      </Text>
      <Text style={styles.note}>
        {researcher
          ? t('profileEdit.check.researcherBody')
          : t('profileEdit.check.guideBody')}
      </Text>
      {status ? (
        <View style={styles.statusRow}>
          <Ionicons
            name={
              status.tone === 'ok'
                ? 'shield-checkmark'
                : status.tone === 'waiting'
                  ? 'time-outline'
                  : 'alert-circle-outline'
            }
            size={20}
            color={
              status.tone === 'ok'
                ? Colors.success
                : status.tone === 'waiting'
                  ? Colors.accentInk
                  : Colors.error
            }
          />
          <Text
            style={[
              styles.statusText,
              status.tone === 'problem' && styles.statusProblem,
            ]}
          >
            {status.text}
          </Text>
        </View>
      ) : null}
      {!ready ? (
        <Text style={styles.note}>{t('profileEdit.check.saveFirst')}</Text>
      ) : null}
      {canSend ? (
        <>
          <DocumentSlots
            label={t('profileEdit.check.file')}
            hint={t('profileEdit.check.privacy')}
            slots={[
              {
                key: 'document',
                label: researcher
                  ? t('profileEdit.check.researcherFile')
                  : t('profileEdit.check.guideFile'),
              },
            ]}
            files={file}
            onChange={onFile}
          />
          <Button
            label={
              sending
                ? t('profileEdit.check.sending')
                : t('profileEdit.check.send')
            }
            variant="secondary"
            icon={
              <Ionicons
                name="cloud-upload-outline"
                size={20}
                color={Colors.primary}
              />
            }
            onPress={onSend}
            disabled={sending || disabled || !file.document}
          />
        </>
      ) : null}
      {message ? (
        <Text
          style={message.kind === 'ok' ? styles.ok : styles.error}
          accessibilityLiveRegion="polite"
        >
          {message.text}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: Colors.ground },
  content: {
    padding: 20,
    paddingBottom: 40,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    marginBottom: 18,
  },
  group: { marginBottom: 22 },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
    marginBottom: 6,
  },
  section: {
    fontFamily: Fonts.bold,
    fontSize: 19,
    lineHeight: 26,
    color: Colors.primary,
    marginBottom: 10,
  },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
    marginBottom: 12,
  },
  bio: { minHeight: 110 },
  notice: {
    backgroundColor: Colors.accentBg,
    borderWidth: 1,
    borderColor: Colors.accentLine,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 18,
  },
  noticeError: {
    backgroundColor: Colors.errorBg,
    borderColor: Colors.errorLine,
  },
  noticeText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.accentInk,
  },
  noticeTextError: { color: Colors.error },
  ok: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.success,
    marginBottom: 12,
  },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
    marginBottom: 12,
  },
  checkCard: {
    marginTop: 28,
    padding: 16,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 12,
  },
  statusText: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.ink,
  },
  statusProblem: { color: Colors.error },
  deleteArea: { marginTop: 28 },
  confirm: {
    gap: 10,
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.errorLine,
    backgroundColor: Colors.errorBg,
  },
  confirmText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
  done: {
    flex: 1,
    padding: 24,
    gap: 8,
    alignItems: 'stretch',
    justifyContent: 'center',
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
});
