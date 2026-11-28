import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import {BASE_API_URL, APP_URl} from '@/constants/ApiConfig';
import {authHeaders} from '@/lib/session';

export default function ProfileScreen() {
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

  const handlePress = () => {
    Linking.openURL(`${APP_URl}/contact`);
  };

  if (!user) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <LinearGradient
          colors={[Colors.primaryLight, Colors.primary]}
          style={styles.header}
        >
          <View style={styles.profileImageContainer}>
            {user.photoURL ? (
              <Image source={{ uri: user.photoURL }} style={styles.profileImage} />
            ) : (
              <View style={[styles.profileImage, styles.profilePlaceholder]}>
                <Text style={styles.profileInitial}>
                  {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.userName}>{user.displayName || 'User'}</Text>
          <Text style={styles.userEmail}>{user.email || ''}</Text>
        </LinearGradient>

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Games Played</Text>
            <Text style={styles.statValue}>{totalGamesPlayed !== null ? totalGamesPlayed : '0'}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Correct Answers</Text>
            <Text style={styles.statValue}>{totalCorrectAnswers !== null ? totalCorrectAnswers : '0'}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Average Score</Text>
            <Text style={styles.statValue}>{averageScore !== null ? averageScore : '0'}</Text>

          </View>
        </View>

        <View style={styles.menuSection}>
          <View style={styles.menuItem}>
            <Ionicons name="settings-outline" size={24} color={Colors.darkGray} />
            <Text style={styles.menuText}>Settings</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.darkGray} />
          </View>
          <TouchableOpacity style={styles.menuItem} onPress={handlePress}>
            <View style={styles.menuItems}>
              <Ionicons name="help-circle-outline" size={24} color={Colors.darkGray} />
              <Text style={styles.menuText}>Help & Feedback</Text>
              <Ionicons name="open-outline" size={20} color={Colors.darkGray} />
            </View>
          </TouchableOpacity>
          <View style={styles.menuItem}>
            <Ionicons name="information-circle-outline" size={24} color={Colors.darkGray} />
            <Text style={styles.menuText}>About</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.darkGray} />
          </View>
        </View>

        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <MaterialIcons name="logout" size={20} color="#FF4343" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  profileImageContainer: {
    marginBottom: 15,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: 'white',
  },
  profilePlaceholder: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitial: {
    fontSize: 40,
    color: 'white',
    fontFamily: 'Poppins-SemiBold',
  },
  userName: {
    fontSize: 22,
    fontFamily: 'Poppins-Bold',
    color: 'white',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 14,
    fontFamily: 'Poppins-Regular',
    color: 'white',
    opacity: 0.9,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: -25,
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    width: '31%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'Poppins-Medium',
    color: Colors.darkGray,
    textAlign: 'center',
    marginBottom: 5,
  },
  statValue: {
    fontSize: 18,
    fontFamily: 'Poppins-Bold',
    color: Colors.primary,
  },
  menuSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuItems: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuText: {
    flex: 1,
    marginLeft: 15,
    fontSize: 16,
    fontFamily: 'Poppins-Medium',
    color: Colors.darkGray,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#FFECEC',
    borderRadius: 12,
    marginBottom: 20,
  },
  signOutText: {
    marginLeft: 10,
    fontSize: 16,
    fontFamily: 'Poppins-Medium',
    color: '#FF4343',
  },
});
