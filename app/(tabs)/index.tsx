import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, FlatList, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import {BASE_API_URL} from '@/constants/ApiConfig';
import {authHeaders} from '@/lib/session';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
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
    <Image source={item} style={styles.bannerImage} />
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[Colors.primaryLight, Colors.primary]}
        style={styles.header}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity style={{  flexDirection: 'row', alignItems: 'center' }}>
            <Image source={require('../../assets/images/quiz-icon.png')} style={styles.profileImage} />
            <Text style={{ color: 'white', fontSize: 32, fontWeight:'600', marginLeft: 8 }}>
              HWC Nepal
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.headerContent}> 
          <Text style={styles.greeting}>Hello, {user.displayName || 'User'}</Text>
          <Text style={styles.welcomeText}>Welcome to the Wildlife Quiz Game!</Text>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <FlatList
          ref={flatListRef}
          data={images}
          renderItem={renderItem}
          keyExtractor={(item, index) => index.toString()}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 24 }}
        />

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{totalGamesPlayed !== null ? totalGamesPlayed : '0'}</Text>
            <Text style={styles.statLabel}>Games Played</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{averageScore !== null ? averageScore : '0'}%</Text>
            <Text style={styles.statLabel}>Average Score</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.playButton}
          onPress={() => router.push('/play')}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.primaryDark]}
            style={styles.gradientButton}
          >
            <Ionicons name="game-controller" size={24} color="white" style={styles.buttonIcon} />
            <Text style={styles.buttonText}>Start New Game</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    height: 200,
    paddingHorizontal: 20,
    justifyContent: 'flex-end',
    paddingBottom: 20,
  },
  headerContent: {
    width: '100%',
    paddingTop: 10,
  },
  greeting: {
    fontSize: 26,
    fontFamily: 'Poppins-Bold',
    color: 'white',
    marginBottom: 5,
  },
  welcomeText: {
    fontSize: 16,
    fontFamily: 'Poppins-Regular',
    color: 'white',
    opacity: 0.9,
    marginBottom: 10,
  },
  profileImage: {
    width: 60,
    height: 60,
    borderRadius: 5,
    
  },
  content: {
    flex: 0,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  bannerImage: {
    width: width - 40,
    height: 180,
    borderRadius: 12,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    width: '48%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statNumber: {
    fontSize: 28,
    fontFamily: 'Poppins-Bold',
    color: Colors.primary,
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    fontFamily: 'Poppins-Medium',
    color: Colors.darkGray,
  },
  playButton: {
    width: '100%',
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
  },
  gradientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  buttonIcon: {
    marginRight: 10,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'Poppins-SemiBold',
  },
});
