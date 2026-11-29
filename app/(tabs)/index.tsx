import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, FlatList, Dimensions, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import {BASE_API_URL} from '@/constants/ApiConfig';
import {authHeaders} from '@/lib/session';
import { useTranslation } from 'react-i18next';
import ConflictOverview from '@/components/ConflictOverview';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const { t } = useTranslation();
  const { user, signOut, isLoading } = useAuth();
  const [totalGamesPlayed, setTotalGamesPlayed] = useState<number | null>(null);
  const [averageScore, setAverageScore] = useState<number | null>(null);
  const flatListRef = useRef<FlatList<string>>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const images = [
    require('../../assets/images/HWC_Banner1.png'),
    require('../../assets/images/HWC_Banner2.png'),
  ];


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

  useEffect(() => {
    const interval = setInterval(() => {
      const nextIndex = (currentIndex + 1) % images.length;
      setCurrentIndex(nextIndex);
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    }, 5000);

    return () => clearInterval(interval);
  }, [currentIndex]);

  if (!user) {
    return null;
  }

  const renderItem = ({ item }: { item: any }) => (
    <Image source={item} style={styles.bannerImage} accessibilityIgnoresInvertColors />
  );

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
          <FlatList
            ref={flatListRef}
            data={images}
            renderItem={renderItem}
            keyExtractor={(item, index) => index.toString()}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.banner}
          />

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
            icon={<Ionicons name="game-controller-outline" size={22} color={Colors.onDark} />}
            style={styles.startButton}
          />
          <Button
            label={t('home.safetyGuides')}
            variant="secondary"
            onPress={() => router.push('/learn?tab=guides')}
            icon={<Ionicons name="shield-checkmark-outline" size={22} color={Colors.primary} />}
            style={styles.guidesButton}
          />
          <Button
            label={t('publicProfile.findPeople')}
            variant="secondary"
            onPress={() => router.push('/people')}
            icon={<Ionicons name="people-outline" size={22} color={Colors.primary} />}
            style={styles.peopleButton}
          />

          <ConflictOverview />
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
    paddingHorizontal: 20,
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
  },
  banner: {
    marginBottom: 24,
  },
  bannerImage: {
    width: width - 40,
    height: 180,
    borderRadius: Radius.lg,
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
  peopleButton: {
    marginBottom: 24,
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
