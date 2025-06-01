import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/context/AuthContext';
import { useQuiz } from '@/context/QuizContext';
import Colors from '@/constants/Colors';

export default function PlayScreen() {
  const { user } = useAuth();
  const { startNewGame } = useQuiz();
  const [selectedLanguage, setSelectedLanguage] = useState<'0' | '1'>('0'); // 0: English, 1: Nepali
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  if (!user) {
    router.replace('/login');
    return null;
  }

  const handleStartGame = () => {
    if (selectedCategory) {
      startNewGame(selectedLanguage, selectedCategory);
      router.push('/game');
    } else {
      alert('Please select a category to start the quiz.');
    }
  };

  const categories = [
    { id: 'Tarai Arc Land', name: 'Tarai Arc Land', image: require('../../assets/images/tarai-arc-land.jpg') },
    { id: 'Hill Region', name: 'Hill Region', image: require('../../assets/images/hill-region.jpg') },
    { id: 'Mountain Region', name: 'Mountain Region', image: require('../../assets/images/mountain-region.jpg') },
    { id: 'National', name: 'National', image: require('../../assets/images/national.png') },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Choose Quiz Options</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Language</Text>
            <View style={styles.languageOptions}>
              <TouchableOpacity
                style={[
                  styles.languageOption,
                  selectedLanguage === '0' && styles.selectedOption,
                ]}
                onPress={() => setSelectedLanguage('0')}
              >
                <Image
                  source= {require('../../assets/images/english-flag.jpg')}
                  style={styles.languageImage}
                />
                <Text style={styles.languageText}>English</Text>
                {selectedLanguage === '0' && (
                  <View style={styles.checkmark}>
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.languageOption,
                  selectedLanguage === '1' && styles.selectedOption,
                ]}
                onPress={() => setSelectedLanguage('1')}
              >
                <Image
                  source= {require('../../assets/images/nepal-flag.jpg')}
                  style={styles.languageImage}
                />
                <Text style={styles.languageText}>नेपाली</Text>
                {selectedLanguage === '1' && (
                  <View style={styles.checkmark}>
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Category</Text>
            <View style={styles.categoryOptions}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  style={[
                    styles.categoryOption,
                    selectedCategory === category.id && styles.selectedOption,
                  ]}
                  onPress={() => setSelectedCategory(category.id)}
                >
                  <Image
                    source={ category.image }
                    style={styles.categoryImage}
                  />
                  <Text style={styles.categoryText}>{category.name}</Text>
                  {selectedCategory === category.id && (
                    <View style={styles.checkmark}>
                      <Text style={styles.checkmarkText}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.quizDetails}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Questions per Game:</Text>
              <Text style={styles.detailValue}>10</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Question Types:</Text>
              <Text style={styles.detailValue}>Single & Multiple Choice</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Categories:</Text>
              <Text style={styles.detailValue}>{selectedCategory ? categories.find(c => c.id === selectedCategory)?.name : 'None'}</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.startButton} onPress={handleStartGame}>
            <LinearGradient
              colors={[Colors.primary, Colors.primaryDark]}
              style={styles.gradientButton}
            >
              <Text style={styles.startButtonText}>Start Quiz</Text>
            </LinearGradient>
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
    paddingBottom: 30,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Poppins-Bold',
    color: Colors.dark,
  },
  content: {
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Poppins-SemiBold',
    color: Colors.dark,
    marginBottom: 15,
  },
  languageOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  languageOption: {
    width: '48%',
    height: 140,
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedOption: {
    borderColor: Colors.primary,
  },
  languageImage: {
    width: '100%',
    height: 90,
  },
  languageText: {
    textAlign: 'center',
    fontFamily: 'Poppins-Medium',
    fontSize: 16,
    paddingVertical: 12,
  },
  checkmark: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  quizDetails: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 15,
    color: Colors.darkGray,
  },
  detailValue: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 15,
    color: Colors.dark,
  },
  startButton: {
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
  },
  gradientButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  startButtonText: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'Poppins-SemiBold',
  },
  categoryOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  categoryOption: {
    width: '23%',
    height: 140,
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryImage: {
    width: '100%',
    height: 90,
  },
  categoryText: {
    textAlign: 'center',
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    paddingVertical: 8,
  },
}
);
