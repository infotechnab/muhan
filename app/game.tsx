import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useQuiz } from '@/context/QuizContext';
import Colors, { Fonts, Radius } from '@/constants/Colors';
import ProgressBar from '@/components/ProgressBar';
import OptionButton from '@/components/OptionButton';
import Button from '@/components/Button';
import { Ionicons } from '@expo/vector-icons';
import { APP_URL } from '@/constants/ApiConfig';
import { useTranslation } from 'react-i18next';

export default function GameScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { 
    currentQuestion, 
    currentQuestionIndex, 
    selectedAnswers,
    setSelectedAnswers,
    totalQuestions,
    isQuizFinished,
    submitAnswer,
    loadingQuestion,
    showDescription,
    setShowDescription,
    goToPreviousQuestion,
    canGoBack,
  } = useQuiz();

  React.useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }

    if (isQuizFinished) {
      router.replace('/results');
    }
  }, [user, isQuizFinished]);

  const handleSelectOption = (option: string) => {
    if (currentQuestion?.qtn_type === 'single') {
      setSelectedAnswers([option]);
      setShowDescription(true);
    } else {
      let newSelectedAnswers = [...selectedAnswers];
      if (newSelectedAnswers.includes(option)) {
        newSelectedAnswers = newSelectedAnswers.filter(a => a !== option);
      } else {
        newSelectedAnswers.push(option);
      }
      setSelectedAnswers(newSelectedAnswers);
      setShowDescription(true);
    }
  };

  const isOptionSelected = (option: string) => {
    return selectedAnswers.includes(option);
  };

  if (user && !loadingQuestion && !currentQuestion) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Ionicons name="cloud-offline-outline" size={40} color={Colors.muted} />
        <Text style={styles.emptyTitle}>{t('game.noQuestionsTitle')}</Text>
        <Text style={styles.loadingText}>{t('game.noQuestionsBody')}</Text>
        <Button
          label={t('game.backToOptions')}
          variant="secondary"
          onPress={() => router.replace('/learn')}
          style={styles.emptyButton}
        />
      </SafeAreaView>
    );
  }

  if (!user || !currentQuestion || loadingQuestion) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>{t('game.loading')}</Text>
      </SafeAreaView>
    );
  }

  // Uploaded quiz images are stored by file name on the dashboard, which
  // serves them from /image/quiz_uploads/. Names can hold spaces and other
  // characters, so each part is encoded; a name that climbs out of the folder
  // ("..") is not shown. Full addresses must be https.
  const imageUrl = (path?: string | null) => {
    const name = path?.trim();
    if (!name) return null;
    if (/^https?:\/\//i.test(name)) return /^https:\/\//i.test(name) ? name : null;
    const parts = name.split('/');
    if (parts.some((part) => part === '' || part === '.' || part === '..')) return null;
    return `${APP_URL}/image/quiz_uploads/${parts.map(encodeURIComponent).join('/')}`;
  };

  const options = [
    { key: 'A', value: currentQuestion.opt1, image: currentQuestion.opt1_img },
    { key: 'B', value: currentQuestion.opt2, image: currentQuestion.opt2_img },
    { key: 'C', value: currentQuestion.opt3, image: currentQuestion.opt3_img },
    { key: 'D', value: currentQuestion.opt4, image: currentQuestion.opt4_img },
  ].filter((option) => option.value || option.image);

  const isMultiple = currentQuestion.qtn_type === 'multiple';
  const questionImage = imageUrl(currentQuestion.qtn_img);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t('game.leave')}
          hitSlop={8}
        >
          <Ionicons name="close" size={24} color={Colors.inkSoft} />
        </Pressable>
        <View style={styles.progressContainer}>
          <ProgressBar
            progress={currentQuestionIndex / totalQuestions}
            total={totalQuestions}
            current={currentQuestionIndex + 1}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.questionText} accessibilityRole="header">{currentQuestion.qtn}</Text>
        {questionImage && (
          <Image source={{ uri: questionImage }} style={styles.questionImage} resizeMode="cover" />
        )}

        <Text style={styles.instructionText}>
          {isMultiple ? t('game.selectAll') : t('game.selectOne')}
        </Text>

        <View style={styles.optionsContainer}>
          {options.map((option) => (
            <OptionButton
              key={option.key}
              optionKey={option.key}
              label={option.value}
              imageUrl={imageUrl(option.image)}
              multiple={isMultiple}
              selected={isOptionSelected(option.key)}
              onPress={() => handleSelectOption(option.key)}
            />
          ))}
        </View>

        {showDescription && currentQuestion.description && (
          <View style={styles.descriptionContainer}>
            <View style={styles.descriptionHeader}>
              <Ionicons name="leaf-outline" size={18} color={Colors.primary} />
              <Text style={styles.descriptionTitle}>{t('game.didYouKnow')}</Text>
            </View>
            <Text style={styles.descriptionText}>{currentQuestion.description}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {canGoBack && (
          <Button label={t('game.previous')} variant="secondary" onPress={goToPreviousQuestion} style={styles.prevButton} />
        )}
        <Button
          label={currentQuestionIndex + 1 >= totalQuestions ? t('game.finish') : t('game.next')}
          onPress={submitAnswer}
          disabled={selectedAnswers.length === 0}
          style={styles.nextButton}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.ground,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.ground,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    marginTop: 12,
    fontFamily: Fonts.semibold,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.ink,
  },
  emptyButton: {
    marginTop: 20,
    alignSelf: 'stretch',
  },
  loadingText: {
    marginTop: 16,
    textAlign: 'center',
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.muted,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
    backgroundColor: Colors.surface,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  progressContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  questionText: {
    fontFamily: Fonts.semibold,
    fontSize: 21,
    lineHeight: 30,
    color: Colors.ink,
    marginBottom: 16,
  },
  questionImage: {
    width: '100%',
    height: 200,
    borderRadius: Radius.md,
    marginBottom: 16,
  },
  instructionText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    marginBottom: 10,
  },
  optionsContainer: {
    marginBottom: 12,
  },
  descriptionContainer: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    padding: 16,
  },
  descriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  descriptionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.primaryDark,
  },
  descriptionText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 23,
    color: Colors.inkSoft,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: Colors.surface,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  prevButton: {
    flex: 1,
  },
  nextButton: {
    flex: 2,
  },
});
