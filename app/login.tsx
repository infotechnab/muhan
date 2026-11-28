import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Image, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import Colors, { Fonts, Radius } from '@/constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AntDesign } from '@expo/vector-icons';

export default function LoginScreen() {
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
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../assets/images/quiz-icon.png')}
            style={styles.logo}
            accessibilityIgnoresInvertColors
          />
        </View>

        <Text style={styles.eyebrow}>Muhan</Text>
        <Text style={styles.title} accessibilityRole="header">Live safely with wildlife</Text>
        <Text style={styles.subtitle}>
          Learn how to live safely alongside Nepal's wildlife, and test what you know about conservation and national parks.
        </Text>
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
            {isLoading ? 'Loading…' : 'Continue with Google'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, styles.guestButton, pressed && styles.guestPressed]}
          onPress={handleGuestSignIn}
          disabled={isLoading}
        >
          <Text style={styles.guestButtonText}>Continue as guest</Text>
        </Pressable>
        <Text style={styles.footnote}>Guests can play, but scores are only saved when you sign in.</Text>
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
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
    marginBottom: 28,
  },
  logo: {
    width: '100%',
    height: '100%',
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
});
