import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import {BASE_API_URL} from '@/constants/ApiConfig';
import { SHOW_READING } from '@/constants/features';
import {authHeaders} from '@/lib/session';
import { useTranslation } from 'react-i18next';
import CommunityPreview from '@/components/home/CommunityPreview';
import HomeBanners from '@/components/home/HomeBanners';

// The screen's side padding. The banners run under it on phones.
const SIDE = 20;

export default function HomeScreen() {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  const [totalGamesPlayed, setTotalGamesPlayed] = useState<number | null>(null);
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
      } catch (error) {
        console.error('Error fetching average score:', error);
        setAverageScore(null);
      }
    };
    fetchTotalGamesPlayed();
    fetchAverageScore();
  }, [user]);

  if (!user) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Image
            source={require('../../assets/images/muhan-logo-horizontal-white.png')}
            style={styles.brandLogo}
            accessibilityRole="image"
            accessibilityLabel="Muhan"
            accessibilityIgnoresInvertColors
          />
          <Text style={styles.greeting} accessibilityRole="header">
            {t('home.greeting', { name: user.isGuest ? t('common.friend') : user.displayName || t('common.friend') })}
          </Text>
          <Text style={styles.welcomeText}>{t('home.intro')}</Text>
        </View>

        <View style={styles.content}>
          <HomeBanners bleed={SIDE} />

          <Text style={styles.sectionTitle}>{t('home.progressTitle')}</Text>
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{totalGamesPlayed ?? 0}</Text>
              <Text style={styles.statLabel}>{t('home.gamesPlayed')}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{averageScore ?? 0}%</Text>
              <Text style={styles.statLabel}>{t('home.averageScore')}</Text>
            </View>
          </View>

          {user.isGuest && (
            <View style={styles.guestNote}>
              <Ionicons name="information-circle-outline" size={20} color={Colors.accentInk} />
              <Text style={styles.guestNoteText}>{t('home.guestNote')}</Text>
            </View>
          )}

          <Button
            label={t('home.startGame')}
            onPress={() => router.push('/learn')}
            icon={<Ionicons name="trophy-outline" size={22} color={Colors.onDark} />}
            style={styles.startButton}
          />
          {SHOW_READING && (
            <Button
              label={t('home.safetyGuides')}
              variant="secondary"
              onPress={() => router.push('/learn?tab=guides')}
              icon={<Ionicons name="shield-checkmark-outline" size={22} color={Colors.primary} />}
              style={styles.guidesButton}
            />
          )}

          {/* Learn first, then Community. Conflict data is no longer on Home. */}
          <CommunityPreview />

          <Button
            label={t('publicProfile.findPeople')}
            variant="secondary"
            onPress={() => router.push('/people')}
            icon={<Ionicons name="people-outline" size={22} color={Colors.primary} />}
          />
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
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: SIDE,
    paddingTop: 16,
    paddingBottom: 28,
  },
  brandLogo: {
    // The PNG is 420 × 209: three times this size, from brand/svg/muhan-logo-horizontal-white.svg.
    width: 140,
    height: 70,
    marginBottom: 16,
  },
  greeting: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    lineHeight: 36,
    color: Colors.onDark,
  },
  welcomeText: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.onDarkMuted,
    marginTop: 4,
  },
  content: {
    paddingHorizontal: SIDE,
    paddingTop: 20,
    paddingBottom: 32,
  },
  sectionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.ink,
    marginBottom: 10,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  statNumber: {
    fontFamily: Fonts.bold,
    fontSize: 30,
    lineHeight: 38,
    color: Colors.primary,
  },
  statLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  startButton: {
    marginBottom: 12,
  },
  guidesButton: {
    marginBottom: 12,
  },
  guestNote: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: Colors.accentBg,
    borderColor: Colors.accentLine,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 20,
  },
  guestNoteText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.accentInk,
  },
});
