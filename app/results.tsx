import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/context/AuthContext';
import { useQuiz } from '@/context/QuizContext';
import Colors from '@/constants/Colors';
import { Ionicons, MaterialCommunityIcons, AntDesign } from '@expo/vector-icons';
import {BASE_API_URL} from '@/constants/ApiConfig';
import {authHeaders} from '@/lib/session';

export default function ResultsScreen() {
  const { user } = useAuth();
  const { 
    score, 
    totalQuestions, 
    answeredQuestions,
    resetQuiz,
  } = useQuiz();

  useEffect(() => {
    if (!user) {
      router.replace('/login');
    }
  }, [user]);

  useEffect(() => {
    const sendPlayedData = async () => {
      if (!user || user.isGuest || !answeredQuestions || answeredQuestions.length === 0) return;

      // const apiKey = "";
      // const url = '';

      // Format data as expected by backend: array of objects with user_id, question_id, rightWrong
      const dataToSend = answeredQuestions.map((item) => ({
        question_id: item.question.id,
        rightWrong: item.isCorrect ? 1 : 0,
      }));

      try {
        // console.log('sneding data to backend:');
        const response = await fetch(`${BASE_API_URL}/history`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders(),
          },
          
          body: JSON.stringify({ allResultDatas: dataToSend }),
        });
        // console.log(response);

        if (!response.ok) {
          console.error('Failed to save history:', response.statusText);
        } else {
          const resJson = await response.json();
          console.log('History saved successfully:', resJson);
        }
      } catch (error) {
        console.error('Error saving history:', error);
      }
    };

    sendPlayedData();
  }, [user, answeredQuestions]);

  const percentage = Math.round((score / totalQuestions) * 100);

  const handlePlayAgain = () => {
    resetQuiz();
    router.replace('/play');
  };

  const handleGoHome = () => {
    resetQuiz();
    router.replace('/');
  };

  let resultMessage = '';
  let resultIcon = '';

  if (percentage >= 80) {
    resultMessage = 'Excellent! You are a Wildlife Expert!';
    resultIcon = 'trophy';
  } else if (percentage >= 60) {
    resultMessage = 'Great job! You know your wildlife well!';
    resultIcon = 'star';
  } else if (percentage >= 40) {
    resultMessage = 'Good effort! Keep learning about wildlife!';
    resultIcon = 'like2';
  } else {
    resultMessage = 'Keep practicing! Theres more to learn!';
    resultIcon = 'book';
  }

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
          <View style={styles.iconContainer}>
            <AntDesign name={resultIcon as any} size={60} color="white" />
          </View>
          <Text style={styles.resultTitle}>Quiz Complete!</Text>
          <Text style={styles.resultMessage}>{resultMessage}</Text>
        </LinearGradient>

        <View style={styles.scoreCardContainer}>
          <View style={styles.scoreCard}>
            <View style={styles.scoreCircle}>
              <Text style={styles.scorePercentage}>{percentage}%</Text>
            </View>
            <Text style={styles.scoreText}>
              You got {score} out of {totalQuestions} questions correct
            </Text>
          </View>
        </View>

        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Performance</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <View style={styles.statIconContainer}>
                <MaterialCommunityIcons name="check-circle" size={24} color={Colors.success} />
              </View>
              <Text style={styles.statValue}>{score}</Text>
              <Text style={styles.statLabel}>Correct</Text>
            </View>
            <View style={styles.statItem}>
              <View style={styles.statIconContainer}>
                <MaterialCommunityIcons name="close-circle" size={24} color={Colors.error} />
              </View>
              <Text style={styles.statValue}>{totalQuestions - score}</Text>
              <Text style={styles.statLabel}>Incorrect</Text>
            </View>
            <View style={styles.statItem}>
              <View style={styles.statIconContainer}>
                <Ionicons name="time" size={24} color={Colors.warning} />
              </View>
              <Text style={styles.statValue}>10</Text>
              <Text style={styles.statLabel}>Minutes</Text>
            </View>
          </View>
        </View>

        <View style={styles.buttonsContainer}>
          <TouchableOpacity style={styles.primaryButton} onPress={handlePlayAgain}>
            <LinearGradient
              colors={[Colors.primary, Colors.primaryDark]}
              style={styles.gradientButton}
            >
              <Text style={styles.primaryButtonText}>Play Again</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} onPress={handleGoHome}>
            <Text style={styles.secondaryButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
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
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  resultTitle: {
    fontSize: 28,
    fontFamily: 'Poppins-Bold',
    color: 'white',
    marginBottom: 10,
  },
  resultMessage: {
    fontSize: 16,
    fontFamily: 'Poppins-Medium',
    color: 'white',
    textAlign: 'center',
    opacity: 0.9,
  },
  scoreCardContainer: {
    paddingHorizontal: 20,
    marginTop: -30,
  },
  scoreCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4.65,
    elevation: 6,
  },
  scoreCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  scorePercentage: {
    fontSize: 36,
    fontFamily: 'Poppins-Bold',
    color: Colors.primary,
  },
  scoreText: {
    fontSize: 16,
    fontFamily: 'Poppins-Medium',
    color: Colors.darkGray,
    textAlign: 'center',
  },
  statsSection: {
    paddingHorizontal: 20,
    marginTop: 30,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Poppins-SemiBold',
    color: Colors.dark,
    marginBottom: 15,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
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
  statIconContainer: {
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontFamily: 'Poppins-Bold',
    color: Colors.dark,
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'Poppins-Medium',
    color: Colors.darkGray,
  },
  buttonsContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  primaryButton: {
    height: 55,
    borderRadius: 28,
    overflow: 'hidden',
    marginBottom: 15,
  },
  gradientButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Poppins-SemiBold',
  },
  secondaryButton: {
    height: 55,
    borderRadius: 28,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  secondaryButtonText: {
    color: Colors.primary,
    fontSize: 16,
    fontFamily: 'Poppins-SemiBold',
  },
});
