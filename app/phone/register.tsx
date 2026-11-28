import React, { ComponentRef, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import FormField from '@/components/FormField';
import PhoneLayout from '@/components/phone/PhoneLayout';
import { normalizePhone, register, ReporterError } from '@/lib/reporter';
import { reporterErrorMessage, safeNext } from '@/lib/reporterMessages';

const MAX_NAME = 100;

/** Creates a reporting account, then asks for the SMS code. */
export default function PhoneRegisterScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ phone?: string; next?: string }>();
  const next = safeNext(params.next);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [number, setNumber] = useState(
    typeof params.phone === 'string' ? params.phone : '',
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exists, setExists] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const lastNameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    if (sending) return;
    const phone = normalizePhone(number);
    const first = firstName.trim();
    const last = lastName.trim();
    const badName =
      !first || !last || first.length > MAX_NAME || last.length > MAX_NAME;
    setNameError(badName ? t('phone.errors.name') : null);
    setPhoneError(phone ? null : t('phone.errors.phone'));
    setError(null);
    setExists(null);
    if (badName || !phone) return;

    setSending(true);
    try {
      await register({ firstName: first, lastName: last, phone });
      router.push({ pathname: '/phone/verify', params: { phone, next } });
    } catch (failure) {
      if (failure instanceof ReporterError && failure.code === 'exists')
        setExists(phone);
      else setError(reporterErrorMessage(t, failure));
    } finally {
      setSending(false);
    }
  };

  return (
    <PhoneLayout
      title={t('phone.registerTitle')}
      intro={t('phone.registerIntro')}
      fallback="/phone"
    >
      <FormField
        label={t('phone.firstName')}
        value={firstName}
        onChangeText={setFirstName}
        error={nameError && !firstName.trim() ? nameError : null}
        textContentType="givenName"
        autoComplete="given-name"
        autoCapitalize="words"
        returnKeyType="next"
        maxLength={MAX_NAME}
        onSubmitEditing={() => lastNameRef.current?.focus()}
        submitBehavior="submit"
        autoFocus
      />
      <FormField
        ref={lastNameRef}
        label={t('phone.lastName')}
        value={lastName}
        onChangeText={setLastName}
        error={
          nameError && (firstName.trim() || !lastName.trim()) ? nameError : null
        }
        textContentType="familyName"
        autoComplete="family-name"
        autoCapitalize="words"
        returnKeyType="next"
        maxLength={MAX_NAME}
        onSubmitEditing={() => phoneRef.current?.focus()}
        submitBehavior="submit"
      />
      <FormField
        ref={phoneRef}
        label={t('phone.number')}
        hint={t('phone.numberHint')}
        error={phoneError}
        prefix="+977"
        value={number}
        onChangeText={(text) => {
          setNumber(text);
          if (phoneError) setPhoneError(null);
        }}
        onSubmitEditing={submit}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="send"
        maxLength={20}
      />

      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      {exists ? (
        <View style={styles.notice} accessibilityLiveRegion="polite">
          <Text style={styles.noticeText}>{t('phone.alreadyRegistered')}</Text>
          <Button
            label={t('phone.signInInstead')}
            onPress={() =>
              router.replace({
                pathname: '/phone',
                params: { phone: exists, next },
              })
            }
          />
        </View>
      ) : (
        <Button
          label={sending ? t('common.loading') : t('phone.sendCode')}
          onPress={submit}
          disabled={sending}
        />
      )}
    </PhoneLayout>
  );
}

const styles = StyleSheet.create({
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
    marginBottom: 12,
  },
  notice: {
    backgroundColor: Colors.accentBg,
    borderWidth: 1,
    borderColor: Colors.accentLine,
    borderRadius: Radius.md,
    padding: 16,
    gap: 12,
  },
  noticeText: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.accentInk,
  },
});
