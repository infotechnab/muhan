import React from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts } from '@/constants/Colors';

/**
 * Where Google sends the sign-in window back to on the web. The app that
 * opened the window takes the result from here and closes it
 * (WebBrowser.maybeCompleteAuthSession in AuthContext). The web server sends
 * this one page without its opener policy, or the browser would cut the
 * window off from the app (docker/default.conf.template).
 */
export default function OAuthRedirectScreen() {
  const { t } = useTranslation();
  const signInWindow =
    Platform.OS === 'web' && typeof window !== 'undefined' && !!window.opener;

  // Opened some other way: there is nothing to finish here.
  if (!signInWindow) return <Redirect href="/" />;

  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={styles.text}>{t('login.finishing')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 24,
    backgroundColor: Colors.ground,
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
});
