import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Href, router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts } from '@/constants/Colors';
import Button from '@/components/Button';
import FormField from '@/components/FormField';
import PhoneLayout from '@/components/phone/PhoneLayout';
import { useReporter } from '@/context/ReporterContext';
import { normalizePhone, requestLoginCode, verifyCode } from '@/lib/reporter';
import { reporterErrorMessage, safeNext } from '@/lib/reporterMessages';

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

/** Step 2 of the reporting sign-in: the code from the SMS. */
export default function PhoneVerifyScreen() {
  const { t } = useTranslation();
  const { signIn } = useReporter();
  const params = useLocalSearchParams<{ phone?: string; next?: string }>();
  const phone = normalizePhone(
    typeof params.phone === 'string' ? params.phone : '',
  );
  const next = safeNext(params.next);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const busy = useRef(false);

  // Without a number there is nothing to check: start again.
  useEffect(() => {
    if (!phone) router.replace('/phone');
  }, [phone]);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async (value: string) => {
    if (!phone || busy.current) return;
    if (value.length !== CODE_LENGTH) {
      setError(t('phone.errors.code'));
      return;
    }
    busy.current = true;
    setChecking(true);
    setError(null);
    setInfo(null);
    try {
      const result = await verifyCode(phone, value);
      await signIn(result.token, result.reporter);
      // Close the sign-in screens, so Back from the next screen doesn't
      // return to them.
      if (router.canDismiss()) router.dismissAll();
      router.push(next as Href);
    } catch (failure) {
      setError(reporterErrorMessage(t, failure));
      setCode('');
    } finally {
      busy.current = false;
      setChecking(false);
    }
  };

  const resend = async () => {
    if (!phone || busy.current || wait > 0) return;
    busy.current = true;
    setResending(true);
    setError(null);
    setInfo(null);
    try {
      await requestLoginCode(phone);
      setCode('');
      setInfo(t('phone.resent'));
      setWait(RESEND_SECONDS);
    } catch (failure) {
      setError(reporterErrorMessage(t, failure));
    } finally {
      busy.current = false;
      setResending(false);
    }
  };

  if (!phone) return null;

  return (
    <PhoneLayout
      title={t('phone.verifyTitle')}
      intro={t('phone.verifyIntro', { phone: `+977 ${phone}` })}
      fallback="/phone"
    >
      <FormField
        label={t('phone.code')}
        error={error}
        value={code}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
          setCode(digits);
          if (error) setError(null);
          if (digits.length === CODE_LENGTH) verify(digits);
        }}
        onSubmitEditing={() => verify(code)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoCorrect={false}
        returnKeyType="done"
        maxLength={CODE_LENGTH}
        editable={!checking}
        style={styles.codeInput}
        autoFocus
      />

      {info ? (
        <Text style={styles.info} accessibilityLiveRegion="polite">
          {info}
        </Text>
      ) : null}

      <Button
        label={checking ? t('common.loading') : t('phone.verify')}
        onPress={() => verify(code)}
        disabled={checking || code.length !== CODE_LENGTH}
      />

      <View style={styles.links}>
        <Button
          label={
            wait > 0
              ? t('phone.resendIn', { seconds: wait })
              : resending
                ? t('common.loading')
                : t('phone.resend')
          }
          variant="ghost"
          onPress={resend}
          disabled={wait > 0 || resending || checking}
        />
        <Button
          label={t('phone.changeNumber')}
          variant="ghost"
          onPress={() => router.back()}
        />
      </View>
    </PhoneLayout>
  );
}

const styles = StyleSheet.create({
  codeInput: {
    fontFamily: Fonts.semibold,
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: 10,
  },
  info: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.success,
    marginBottom: 12,
  },
  links: {
    marginTop: 12,
    gap: 4,
  },
});
