import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import Colors, { Fonts, Radius } from '@/constants/Colors';
import { ABOUT_URL, BASE_API_URL, HELP_URL, PRIVACY_URL } from '@/constants/ApiConfig';
import { openLink } from '@/lib/links';
import {authHeaders} from '@/lib/session';
import { useTranslation } from 'react-i18next';
import LanguageToggle from '@/components/LanguageToggle';
import ReportingCard from '@/components/profile/ReportingCard';
import AlertsCard from '@/components/profile/AlertsCard';
import PublicProfileCard from '@/components/profile/PublicProfileCard';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { user, signOut, isLoading } = useAuth();
  const [totalGamesPlayed, setTotalGamesPlayed] = useState<number | null>(null);
  const [totalCorrectAnswers, setTotalCorrectAnswers] = useState<number | null>(null);
  const [averageScore, setAverageScore] = useState<number | null>(null);

  React.useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [user, isLoading]);

  useEffect(() => {
    if (!user || user.isGuest) return;

    const fetchTotalGamesPlayed = async () => {
      try {
        const response = await fetch(`${BASE_API_URL}/gamePlayed/${user.id}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders(),
          },
        });

        if (!response.ok) {
          console.error('Failed to fetch total games played:', response.status);
          setTotalGamesPlayed(null);
          return;
        }

        const data = await response.json();
        setTotalGamesPlayed(data.totalGamesPlayed ?? null);
      } catch (error) {
        console.error('Error fetching total games played:', error);
        setTotalGamesPlayed(null);
      }
    };

    const fetchTotalAnswerCount = async () => {
      try {
        const response = await fetch(`${BASE_API_URL}/getCorrectAnswers/${user.id}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders(),

          },
        });

        if (!response.ok) {
          console.error('Failed to fetch total correct answers:', response.status);
          setTotalCorrectAnswers(null);
          return;
        }

        const data = await response.json();
        setTotalCorrectAnswers(data.correctAnswers ?? null);
      } catch (error) {
        console.error('Error fetching total correct answers:', error);
        setTotalCorrectAnswers(null);
      }
    };

    const fetchAverageScore = async () => {
      try {
        const response = await fetch(`${BASE_API_URL}/averageScore/${user.id}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders(),
          },
        });

        if (!response.ok) {
          console.error('Error fetching average score:', response.status);
          setAverageScore(null);
          return;
        }
        const data = await response.json();
        setAverageScore(data.averageScore ?? null);

      }catch (error) {
        console.error('Error fetching average score:', error);
        setAverageScore(null);
      }
    };

    fetchTotalGamesPlayed();
    fetchTotalAnswerCount();
    fetchAverageScore();
  }, [user]);

  const handleSignOut = () => {
    signOut();
    router.replace('/login');
  };

  if (!user) {
    return null;
  }

  const name = user.isGuest ? t('common.guest') : user.displayName || t('common.guest');

  const stats = [
    { key: 'games', label: t('profile.gamesPlayed'), value: totalGamesPlayed ?? 0 },
    { key: 'correct', label: t('profile.correctAnswers'), value: totalCorrectAnswers ?? 0 },
    { key: 'average', label: t('profile.averageScore'), value: `${averageScore ?? 0}%` },
  ];

  // Each page's address is a setting (constants/ApiConfig.ts); a page
  // without one is left out.
  const menu = [
    { key: 'help', icon: 'help-circle-outline' as const, label: t('profile.help'), url: HELP_URL },
    { key: 'about', icon: 'information-circle-outline' as const, label: t('profile.about'), url: ABOUT_URL },
    { key: 'privacy', icon: 'lock-closed-outline' as const, label: t('profile.privacy'), url: PRIVACY_URL },
  ].filter((item) => item.url !== '');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          {user.photoURL ? (
            <Image source={{ uri: user.photoURL }} style={styles.profileImage} />
          ) : (
            <View style={[styles.profileImage, styles.profilePlaceholder]}>
              <Text style={styles.profileInitial}>
                {name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={styles.userName} accessibilityRole="header">{name}</Text>
          {user.isGuest ? (
            <Text style={styles.userEmail}>{t('profile.guestSubtitle')}</Text>
          ) : user.email ? (
            <Text style={styles.userEmail}>{user.email}</Text>
          ) : null}
        </View>

        <View style={styles.body}>
          <View style={styles.statsContainer}>
            {stats.map((stat) => (
              <View key={stat.key} style={styles.statCard}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>

          <ReportingCard />
          <PublicProfileCard />
          <AlertsCard />

          <View style={styles.languageSection}>
            <Text style={styles.languageTitle}>{t('language.label')}</Text>
            <LanguageToggle />
          </View>

          {menu.length > 0 ? (
            <View style={styles.menuSection}>
              {menu.map((item, index) => (
                <Pressable
                  key={item.key}
                  accessibilityRole="link"
                  onPress={() => openLink(item.url)}
                  style={({ pressed }) => [
                    styles.menuItem,
                    index < menu.length - 1 && styles.menuDivider,
                    pressed && styles.menuPressed,
                  ]}
                >
                  <Ionicons name={item.icon} size={22} color={Colors.primary} />
                  <Text style={styles.menuText}>{item.label}</Text>
                  <Ionicons name="open-outline" size={18} color={Colors.muted} />
                </Pressable>
              ))}
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.signOutButton, pressed && styles.signOutPressed]}
            onPress={handleSignOut}
          >
            <Ionicons name="log-out-outline" size={20} color={Colors.error} />
            <Text style={styles.signOutText}>{user.isGuest ? t('profile.leaveGuest') : t('profile.signOut')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: Colors.ground,
  },
  header: {
    alignItems: 'center',
    backgroundColor: Colors.primaryDark,
    paddingTop: 28,
    paddingBottom: 52,
    paddingHorizontal: 20,
  },
  profileImage: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: Colors.primaryLine,
    marginBottom: 12,
  },
  profilePlaceholder: {
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitial: {
    fontFamily: Fonts.semibold,
    fontSize: 36,
    lineHeight: 44,
    color: Colors.onDark,
  },
  userName: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    lineHeight: 30,
    color: Colors.onDark,
  },
  userEmail: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.onDarkMuted,
  },
  body: {
    paddingHorizontal: 20,
    marginTop: -28,
    paddingBottom: 32,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    lineHeight: 28,
    color: Colors.primary,
  },
  statLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.muted,
    textAlign: 'center',
  },
  languageSection: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    marginBottom: 20,
  },
  languageTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.ink,
    marginBottom: 10,
  },
  menuSection: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    marginBottom: 20,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: 16,
  },
  menuDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  menuPressed: {
    backgroundColor: Colors.primarySoft,
  },
  menuText: {
    flex: 1,
    marginLeft: 14,
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    backgroundColor: Colors.errorBg,
    borderWidth: 1,
    borderColor: Colors.errorLine,
    borderRadius: Radius.md,
  },
  signOutPressed: {
    backgroundColor: Colors.errorLine,
  },
  signOutText: {
    marginLeft: 8,
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.error,
  },
});
