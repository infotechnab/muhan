import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import FormField from '@/components/FormField';
import PhoneLayout from '@/components/phone/PhoneLayout';
import {
  normalizePhone,
  ReporterError,
  requestLoginCode,
} from '@/lib/reporter';
import { reporterErrorMessage, safeNext } from '@/lib/reporterMessages';

/** Step 1 of the reporting sign-in: the mobile number. */
export default function PhoneSignInScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ phone?: string; next?: string }>();
  const next = safeNext(params.next);
  const [number, setNumber] = useState(
    typeof params.phone === 'string' ? params.phone : '',
  );
  const [error, setError] = useState<string | null>(null);
  const [notRegistered, setNotRegistered] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (sending) return;
    const phone = normalizePhone(number);
    setNotRegistered(null);
    if (!phone) {
      setError(t('phone.errors.phone'));
      return;
    }
    setError(null);
    setSending(true);
    try {
      await requestLoginCode(phone);
      router.push({ pathname: '/phone/verify', params: { phone, next } });
    } catch (failure) {
      if (failure instanceof ReporterError && failure.code === 'not_found')
        setNotRegistered(phone);
      else setError(reporterErrorMessage(t, failure));
    } finally {
      setSending(false);
    }
  };

  return (
    <PhoneLayout
      title={t('phone.title')}
      intro={t('phone.intro')}
      fallback="/profile"
    >
      <FormField
        label={t('phone.number')}
        hint={t('phone.numberHint')}
        error={error}
        prefix="+977"
        value={number}
        onChangeText={(text) => {
          setNumber(text);
          if (error) setError(null);
          if (notRegistered) setNotRegistered(null);
        }}
        onSubmitEditing={submit}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="send"
        maxLength={20}
        autoFocus
      />

      {notRegistered ? (
        <View style={styles.notice} accessibilityLiveRegion="polite">
          <Text style={styles.noticeText}>{t('phone.notRegistered')}</Text>
          <Button
            label={t('phone.createAccount')}
            onPress={() =>
              router.push({
                pathname: '/phone/register',
                params: { phone: notRegistered, next },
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

      {notRegistered ? null : (
        <>
          <View style={styles.divider} />
          <Text style={styles.footText}>{t('phone.noAccountYet')}</Text>
          <Button
            label={t('phone.createAccount')}
            variant="ghost"
            onPress={() =>
              router.push({
                pathname: '/phone/register',
                params: { phone: normalizePhone(number) ?? '', next },
              })
            }
          />
        </>
      )}
    </PhoneLayout>
  );
}

const styles = StyleSheet.create({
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
  divider: {
    height: 1,
    backgroundColor: Colors.line,
    marginTop: 28,
    marginBottom: 16,
  },
  footText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.muted,
    textAlign: 'center',
    marginBottom: 4,
  },
});
