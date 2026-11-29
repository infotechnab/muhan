import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useQuiz } from '@/context/QuizContext';
import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { Ionicons } from '@expo/vector-icons';
import {BASE_API_URL} from '@/constants/ApiConfig';
import {authHeaders} from '@/lib/session';
import { useTranslation } from 'react-i18next';

export default function ResultsScreen() {
  const { t } = useTranslation();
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
        // As text: the server only takes '1' or '0'.
        rightWrong: item.isCorrect ? '1' : '0',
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

  const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

  const handlePlayAgain = () => {
    resetQuiz();
    router.replace('/learn');
  };

  const handleGoHome = () => {
    resetQuiz();
    router.replace('/');
  };

  let resultMessage: string;
  let resultIcon: React.ComponentProps<typeof Ionicons>['name'];

  if (percentage >= 80) {
    resultMessage = t('results.excellent');
    resultIcon = 'trophy-outline';
  } else if (percentage >= 60) {
    resultMessage = t('results.great');
    resultIcon = 'star-outline';
  } else if (percentage >= 40) {
    resultMessage = t('results.good');
    resultIcon = 'thumbs-up-outline';
  } else {
    resultMessage = t('results.keepGoing');
    resultIcon = 'book-outline';
  }

  if (!user) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name={resultIcon} size={44} color={Colors.onDark} />
          </View>
          <Text style={styles.resultTitle} accessibilityRole="header">{t('results.title')}</Text>
          <Text style={styles.resultMessage}>{resultMessage}</Text>
        </View>

        <View style={styles.body}>
          <View style={styles.scoreCard}>
            <Text style={styles.scorePercentage}>{percentage}%</Text>
            <Text style={styles.scoreText}>
              {t('results.summary', { score, total: totalQuestions })}
            </Text>
            <View
              style={styles.scoreTrack}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <View style={[styles.scoreFill, { width: `${percentage}%` }]} />
            </View>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Ionicons name="checkmark-circle-outline" size={22} color={Colors.success} />
              <Text style={styles.statValue}>{score}</Text>
              <Text style={styles.statLabel}>{t('results.correct')}</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="close-circle-outline" size={22} color={Colors.error} />
              <Text style={styles.statValue}>{totalQuestions - score}</Text>
              <Text style={styles.statLabel}>{t('results.incorrect')}</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="list-outline" size={22} color={Colors.primary} />
              <Text style={styles.statValue}>{totalQuestions}</Text>
              <Text style={styles.statLabel}>{t('results.questions')}</Text>
            </View>
          </View>

          {user.isGuest && (
            <Text style={styles.guestNote}>{t('results.guestNote')}</Text>
          )}

          <Button label={t('results.playAgain')} onPress={handlePlayAgain} style={styles.primaryButton} />
          <Button label={t('results.home')} variant="secondary" onPress={handleGoHome} />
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
    paddingTop: 32,
    paddingBottom: 56,
    paddingHorizontal: 20,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultTitle: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    lineHeight: 36,
    color: Colors.onDark,
  },
  resultMessage: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.onDarkMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  body: {
    paddingHorizontal: 20,
    marginTop: -32,
    paddingBottom: 32,
  },
  scoreCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  scorePercentage: {
    fontFamily: Fonts.bold,
    fontSize: 48,
    lineHeight: 58,
    color: Colors.primary,
  },
  scoreText: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.inkSoft,
    textAlign: 'center',
    marginBottom: 14,
  },
  scoreTrack: {
    alignSelf: 'stretch',
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primaryTint,
    overflow: 'hidden',
  },
  scoreFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statItem: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    lineHeight: 28,
    color: Colors.ink,
    marginTop: 4,
  },
  statLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
  guestNote: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.accentInk,
    textAlign: 'center',
    marginBottom: 16,
  },
  primaryButton: {
    marginBottom: 12,
  },
});
