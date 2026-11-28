import React, { useEffect, useState } from 'react';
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

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import FormField from '@/components/FormField';
import ScreenHeader from '@/components/report/ScreenHeader';
import { AddressBlock, dynamicT } from '@/components/conflict/shared';
import { useReporter } from '@/context/ReporterContext';
import {
  AddressFields,
  checkAddress,
  emptyAddress,
  Problems,
} from '@/lib/conflict';
import { applyForMembership, ReporterError } from '@/lib/reporter';
import { reporterErrorMessage } from '@/lib/reporterMessages';

const MEMBERSHIP_PATH = '/membership';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Asks park and conservation staff for membership. */
export default function MembershipScreen() {
  const { t } = useTranslation();
  const { reporter, isLoading, headers, refresh, expire } = useReporter();
  const [address, setAddress] = useState<AddressFields>(emptyAddress);
  const [organization, setOrganization] = useState('');
  const [position, setPosition] = useState('');
  // Starts from the email the account already has.
  const [email, setEmail] = useState(reporter?.email ?? '');
  const [problems, setProblems] = useState<Problems>({});
  const [emailError, setEmailError] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!isLoading && !reporter)
      router.replace({ pathname: '/phone', params: { next: MEMBERSHIP_PATH } });
  }, [isLoading, reporter]);

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/profile');

  if (!reporter) return null;

  // Shown while any answer is marked in red.
  const fixFields = Object.keys(problems).length > 0 || emailError;

  const problem = (key: string) => {
    const found = problems[key];
    return found ? dynamicT(t, `conflict.problems.${found}`) : null;
  };

  const updateAddress = (next: AddressFields) => {
    setAddress(next);
    if (Object.keys(problems).length) {
      const still: Problems = {};
      checkAddress(still, 'address', next);
      setProblems(still);
    }
  };

  const submit = async () => {
    const found: Problems = {};
    checkAddress(found, 'address', address);
    const badEmail = !!email.trim() && !EMAIL.test(email.trim());
    setProblems(found);
    setEmailError(badEmail);
    setError(null);
    if (Object.keys(found).length || badEmail) return;
    setSending(true);
    try {
      await applyForMembership(
        {
          provinceId: address.provinceId!,
          districtId: address.districtId!,
          municipalityId: address.municipalityId!,
          ward: address.ward,
          tole: address.tole,
          house: address.house,
          organization,
          position,
          email,
        },
        headers(),
      );
      await refresh().catch(() => undefined);
      setSent(true);
    } catch (failure) {
      if (failure instanceof ReporterError && failure.code === 'unauthorized') {
        await expire();
        return;
      }
      setError(reporterErrorMessage(t, failure));
    } finally {
      setSending(false);
    }
  };

  let body: React.ReactNode;
  if (sent) {
    body = (
      <View style={styles.done} accessibilityLiveRegion="polite">
        <View style={styles.doneIcon}>
          <Ionicons name="checkmark" size={40} color={Colors.onDark} />
        </View>
        <Text style={styles.doneTitle} accessibilityRole="header">
          {t('membership.sentTitle')}
        </Text>
        <Text style={styles.intro}>{t('membership.sentBody')}</Text>
        <Button label={t('membership.done')} onPress={leave} />
      </View>
    );
  } else if (reporter.status === 'member' || reporter.status === 'suspended') {
    body = (
      <View style={styles.done}>
        <Text style={styles.intro}>
          {reporter.status === 'member'
            ? t('membership.member')
            : t('report.suspended')}
        </Text>
        <Button label={t('membership.done')} onPress={leave} />
      </View>
    );
  } else {
    body = (
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.intro}>{t('membership.intro')}</Text>
          {reporter.status === 'applied' ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{t('membership.applied')}</Text>
            </View>
          ) : null}

          <FormField
            label={t('membership.organization')}
            hint={`${t('form.optional')}. ${t('membership.organizationHint')}`}
            value={organization}
            onChangeText={setOrganization}
            maxLength={150}
            autoCapitalize="words"
          />
          <FormField
            label={t('membership.position')}
            hint={t('form.optional')}
            value={position}
            onChangeText={setPosition}
            maxLength={100}
            autoCapitalize="sentences"
          />
          <FormField
            label={t('membership.email')}
            hint={t('form.optional')}
            error={emailError ? t('membership.errors.email') : null}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (emailError) setEmailError(false);
            }}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={255}
          />

          <Text style={styles.section} accessibilityRole="header">
            {t('membership.address')}
          </Text>
          <AddressBlock
            value={address}
            onChange={updateAddress}
            problem={problem}
            prefix="address"
          />

          {fixFields || error ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {fixFields ? t('membership.fixFields') : error}
            </Text>
          ) : null}
          <Button
            label={sending ? t('membership.sending') : t('membership.send')}
            onPress={submit}
            disabled={sending}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader title={t('membership.title')} onBack={leave} />
      {body}
    </SafeAreaView>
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
  notice: {
    backgroundColor: Colors.accentBg,
    borderWidth: 1,
    borderColor: Colors.accentLine,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 18,
  },
  noticeText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.accentInk,
  },
  section: {
    fontFamily: Fonts.bold,
    fontSize: 19,
    lineHeight: 26,
    color: Colors.primary,
    marginTop: 8,
    marginBottom: 12,
  },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
    marginBottom: 12,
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
  doneIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 8,
  },
  doneTitle: {
    fontFamily: Fonts.bold,
    fontSize: 24,
    lineHeight: 32,
    color: Colors.ink,
    textAlign: 'center',
  },
});
