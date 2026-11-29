import { Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts } from '@/constants/Colors';

/**
 * Shown instead of the app when it was built or started without the
 * dashboard's address (EXPO_PUBLIC_APP_URL). It makes no requests, so the app
 * never falls back to a server it wasn't set up for.
 */
export default function SetupNeeded() {
  const { t } = useTranslation();
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Image
          source={require('../brand/png/muhan-badge-192.png')}
          style={styles.logo}
          accessibilityIgnoresInvertColors
        />
        <Text style={styles.title} accessibilityRole="header">
          {t('setup.title')}
        </Text>
        <Text style={styles.body}>{t('setup.body')}</Text>
        <Text style={styles.detail}>{t('setup.detail')}</Text>
      </View>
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
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
});
