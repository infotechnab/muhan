import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Image, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import Colors, { Fonts, Radius } from '@/constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AntDesign } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import LanguageToggle from '@/components/LanguageToggle';
import { PRIVACY_URL } from '@/constants/ApiConfig';
import { openLink } from '@/lib/links';

export default function LoginScreen() {
  const { t } = useTranslation();
  const { user, signInWithGoogle, isLoading, signInAsGuest } = useAuth();

  useEffect(() => {
    if (user) {
      router.replace('/');
    }
  }, [user]);

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error('Google Sign In Error:', error);
    }
  };

  const handleGuestSignIn = () => {
    signInAsGuest();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <LanguageToggle tone="dark" />
      </View>
      <View style={styles.content}>
        <Image
          source={require('../brand/png/muhan-badge-512.png')}
          style={styles.logo}
          accessibilityIgnoresInvertColors
        />

        <Text style={styles.eyebrow}>Muhan</Text>
        <Text style={styles.title} accessibilityRole="header">{t('login.title')}</Text>
        <Text style={styles.subtitle}>{t('login.subtitle')}</Text>
      </View>

      <View style={styles.buttonContainer}>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, styles.googleButton, pressed && styles.googlePressed]}
          onPress={handleGoogleSignIn}
          disabled={isLoading}
        >
          <AntDesign name="google" size={20} color={Colors.primaryDark} style={styles.buttonIcon} />
          <Text style={styles.googleButtonText}>
            {isLoading ? t('common.loading') : t('login.google')}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, styles.guestButton, pressed && styles.guestPressed]}
          onPress={handleGuestSignIn}
          disabled={isLoading}
        >
          <Text style={styles.guestButtonText}>{t('login.guest')}</Text>
        </Pressable>
        <Text style={styles.footnote}>{t('login.footnote')}</Text>
        {PRIVACY_URL ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => openLink(PRIVACY_URL)}
            style={({ pressed }) => [styles.privacyLink, pressed && styles.privacyPressed]}
          >
            <Text style={styles.privacyText}>{t('login.privacy')}</Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: 12,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 136,
    height: 136,
    marginBottom: 20,
  },
  eyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.primaryLine,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 36,
    lineHeight: 44,
    color: Colors.onDark,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.onDarkMuted,
    textAlign: 'center',
    maxWidth: 360,
  },
  buttonContainer: {
    paddingBottom: 24,
  },
  button: {
    minHeight: 52,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  googleButton: {
    backgroundColor: Colors.surface,
  },
  googlePressed: {
    backgroundColor: Colors.primaryTint,
  },
  buttonIcon: {
    marginRight: 12,
  },
  googleButtonText: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.primaryDark,
  },
  guestButton: {
    borderWidth: 1,
    borderColor: Colors.primaryLine,
  },
  guestPressed: {
    backgroundColor: Colors.primary,
  },
  guestButtonText: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.onDark,
  },
  footnote: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.onDarkMuted,
    textAlign: 'center',
  },
  privacyLink: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginTop: 4,
    borderRadius: Radius.sm,
  },
  privacyPressed: {
    backgroundColor: Colors.primary,
  },
  privacyText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.onDark,
    textDecorationLine: 'underline',
  },
});
