import { Image, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import Button from '@/components/Button';
import Colors, { Fonts } from '@/constants/Colors';

interface StartProblemProps {
  /**
   * setup: the app was built or started without the dashboard's address
   * (EXPO_PUBLIC_APP_URL). It makes no requests, so the app never falls back
   * to a server it wasn't set up for.
   * serverData: what was saved for another dashboard couldn't be deleted
   * (lib/serverData.ts), so the app must not start with it.
   */
  problem: 'setup' | 'serverData';
  onRetry?: () => void;
  retrying?: boolean;
}

/** Shown instead of the app when it can't start. */
export default function StartProblem({
  problem,
  onRetry,
  retrying = false,
}: StartProblemProps) {
  const { t } = useTranslation();
  return (
    <SafeAreaView style={styles.container}>
      {/* Scrolls when large text doesn't fit. */}
      <ScrollView contentContainerStyle={styles.content}>
        <Image
          source={require('../brand/png/muhan-badge-192.png')}
          style={styles.logo}
          accessibilityIgnoresInvertColors
        />
        <Text style={styles.title} accessibilityRole="header">
          {t(`${problem}.title`)}
        </Text>
        <Text style={styles.body}>{t(`${problem}.body`)}</Text>
        <Text style={styles.detail}>{t(`${problem}.detail`)}</Text>
        {onRetry ? (
          <Button
            label={retrying ? t('common.loading') : t('common.retry')}
            onPress={onRetry}
            disabled={retrying}
            style={styles.retry}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.ground,
    paddingHorizontal: 24,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  logo: {
    width: 96,
    height: 96,
    marginBottom: 20,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 24,
    lineHeight: 32,
    color: Colors.ink,
    textAlign: 'center',
    marginBottom: 8,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    textAlign: 'center',
    marginBottom: 16,
  },
  detail: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    textAlign: 'center',
  },
  retry: {
    alignSelf: 'stretch',
    marginTop: 24,
  },
});
