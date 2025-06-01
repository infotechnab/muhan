import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/context/AuthContext';
import { useQuiz } from '@/context/QuizContext';
import Colors from '@/constants/Colors';
import ProgressBar from '@/components/ProgressBar';
import { Ionicons } from '@expo/vector-icons';
import { APP_URl } from '@/constants/ApiConfig';

export default function GameScreen() {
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

  if (!user || !currentQuestion || loadingQuestion) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading question...</Text>
      </SafeAreaView>
    );
  }

  const options = [
    { key: 'A', value: currentQuestion.opt1, image: currentQuestion.opt1_img },
    { key: 'B', value: currentQuestion.opt2, image: currentQuestion.opt2_img },
    { key: 'C', value: currentQuestion.opt3, image: currentQuestion.opt3_img },
    { key: 'D', value: currentQuestion.opt4, image: currentQuestion.opt4_img },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.darkGray} />
        </TouchableOpacity>
        <View style={styles.progressContainer}>
          <ProgressBar 
            progress={(currentQuestionIndex) / totalQuestions} 
            total={totalQuestions}
            current={currentQuestionIndex + 1}
          />
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.questionContainer}>
          <Text style={styles.questionText}>{currentQuestion.qtn}</Text>
          {currentQuestion.qtn_img && (
            <>
              {/* {console.log('Question image URL:', currentQuestion.qtn_img.startsWith('http') 
                ? currentQuestion.qtn_img 
                : `https://salyani.org/app/test/hwcnepal/public/image/quiz_uploads/${currentQuestion.qtn_img.trim()}`)} */}
              <Image 
                source={{ uri: currentQuestion.qtn_img.startsWith('http') 
                  ? currentQuestion.qtn_img 
                  : `${APP_URl}/public/image/quiz_uploads/${currentQuestion.qtn_img.trim()}` }}
                style={styles.questionImage}
                resizeMode="cover"
              />
            </>
          )}
          
          <Text style={styles.instructionText}>
            {currentQuestion.qtn_type === 'multiple' 
              ? 'Select all that apply.' 
              : 'Select one option.'}
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {options.map((option) => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.optionButton,
                isOptionSelected(option.key) && styles.selectedOption,
              ]}
              onPress={() => handleSelectOption(option.key)}
            >
              <View style={styles.optionContent}>
                <View style={[
                  styles.optionMarker,
                  isOptionSelected(option.key) && styles.selectedMarker,
                ]}>
                  <Text style={[
                    styles.optionMarkerText,
                    isOptionSelected(option.key) && styles.selectedMarkerText,
                  ]}>
                    {option.key}
                  </Text>
                </View>
                <View style={styles.optionTextContainer}>
                  {option.value && (
                    <Text style={styles.optionText}>{option.value}</Text>
                  )}
                  {option.image && (
                    <Image 
                      source={{ uri: option.image.startsWith('http') 
                        ? option.image 
                        : `${APP_URl}/public/image/quiz_uploads/${option.image.trim()}` }}
                        
                      style={styles.optionImage} 
                      resizeMode="cover"
                    />
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {showDescription && currentQuestion.description && (
          <View style={styles.descriptionContainer}>
            <Text style={styles.descriptionText}>{currentQuestion.description}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.navigationButtons}>
          {canGoBack && (
            <TouchableOpacity 
              style={styles.prevButton}
              onPress={goToPreviousQuestion}
            >
              <Text style={styles.prevButtonText}>Previous</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity 
            style={[
              styles.submitButton,
              selectedAnswers.length === 0 && styles.disabledButton
            ]}
            onPress={submitAnswer}
            disabled={selectedAnswers.length === 0}
          >
            <LinearGradient
              colors={selectedAnswers.length === 0 
                ? [Colors.lightGray, Colors.gray] 
                : [Colors.primary, Colors.primaryDark]}
              style={styles.gradientButton}
            >
              <Text style={styles.submitButtonText}>Next Question</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    fontFamily: 'Poppins-Medium',
    color: Colors.darkGray,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 15,
  },
  progressContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 90,
  },
  questionContainer: {
    marginBottom: 25,
  },
  questionText: {
    fontSize: 20,
    fontFamily: 'Poppins-SemiBold',
    color: Colors.dark,
    lineHeight: 30,
    marginBottom: 20,
  },
  questionImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 20,
  },
  instructionText: {
    fontSize: 14,
    fontFamily: 'Poppins-Medium',
    color: Colors.darkGray,
    marginBottom: 10,
  },
  optionsContainer: {
    marginBottom: 20,
  },
  optionButton: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  selectedOption: {
    borderColor: Colors.primary,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
  },
  optionMarker: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  selectedMarker: {
    backgroundColor: Colors.primary,
  },
  optionMarkerText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    color: Colors.darkGray,
  },
  selectedMarkerText: {
    color: 'white',
  },
  optionTextContainer: {
    flex: 1,
  },
  optionText: {
    fontSize: 16,
    fontFamily: 'Poppins-Regular',
    color: Colors.dark,
  },
  optionImage: {
    width: '100%',
    height: 150,
    borderRadius: 8,
    marginTop: 10,
  },
  descriptionContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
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
  descriptionText: {
    fontSize: 14,
    fontFamily: 'Poppins-Regular',
    color: Colors.dark,
    lineHeight: 22,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#f5f5f5',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  navigationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  prevButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  prevButtonText: {
    color: Colors.primary,
    fontSize: 16,
    fontFamily: 'Poppins-Medium',
  },
  submitButton: {
    flex: 1,
    height: 55,
    borderRadius: 28,
    overflow: 'hidden',
    marginLeft: 15,
  },
  disabledButton: {
    opacity: 0.7,
  },
  gradientButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Poppins-SemiBold',
  },
});