import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Image, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { useQuiz } from '@/context/QuizContext';
import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { useTranslation } from 'react-i18next';
import { currentLanguage, LANGUAGE_NAMES } from '@/i18n';

export default function LearnScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { startNewGame } = useQuiz();
  // Quiz API language: 0 English, 1 Nepali. Starts as the app language.
  const [selectedLanguage, setSelectedLanguage] = useState<'0' | '1'>(() =>
    currentLanguage() === 'ne' ? '1' : '0',
  );
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  if (!user) {
    router.replace('/login');
    return null;
  }

  const handleStartGame = () => {
    if (!selectedCategory) return;
    startNewGame(selectedLanguage, selectedCategory);
    router.push('/game');
  };

  const languages = [
    { id: '0' as const, name: LANGUAGE_NAMES.en, image: require('../../assets/images/english-flag.jpg') },
    { id: '1' as const, name: LANGUAGE_NAMES.ne, image: require('../../assets/images/nepal-flag.jpg') },
  ];

  const categories = [
    // `id` is the category name the API expects; don't translate it.
    { id: 'Tarai Arc Land', name: t('learn.regions.tarai'), image: require('../../assets/images/tarai-arc-land.jpg') },
    { id: 'Hill Region', name: t('learn.regions.hill'), image: require('../../assets/images/hill-region.jpg') },
    { id: 'Mountain Region', name: t('learn.regions.mountain'), image: require('../../assets/images/mountain-region.jpg') },
    { id: 'National', name: t('learn.regions.national'), image: require('../../assets/images/national.png') },
  ];

  const SelectedTick = () => (
    <View style={styles.tick}>
      <Ionicons name="checkmark" size={16} color={Colors.onDark} />
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title} accessibilityRole="header">{t('learn.title')}</Text>
        <Text style={styles.subtitle}>{t('learn.subtitle')}</Text>

        <Text style={styles.sectionTitle}>{t('learn.quizLanguage')}</Text>
        <View style={styles.row}>
          {languages.map((lang) => {
            const selected = selectedLanguage === lang.id;
            return (
              <Pressable
                key={lang.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={lang.name}
                onPress={() => setSelectedLanguage(lang.id)}
                style={[styles.languageOption, selected && styles.selected]}
              >
                <Image source={lang.image} style={styles.flag} />
                <Text style={[styles.optionText, selected && styles.selectedText]}>{lang.name}</Text>
                {selected && <SelectedTick />}
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>{t('learn.region')}</Text>
        <View style={styles.grid}>
          {categories.map((category) => {
            const selected = selectedCategory === category.id;
            return (
              <Pressable
                key={category.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={category.name}
                onPress={() => setSelectedCategory(category.id)}
                style={[styles.categoryOption, selected && styles.selected]}
              >
                <Image source={category.image} style={styles.categoryImage} />
                <Text style={[styles.categoryText, selected && styles.selectedText]} numberOfLines={2}>
                  {category.name}
                </Text>
                {selected && <SelectedTick />}
              </Pressable>
            );
          })}
        </View>

        <Button
          label={selectedCategory ? t('learn.start') : t('learn.pickRegion')}
          onPress={handleStartGame}
          disabled={!selectedCategory}
          style={styles.startButton}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.ground,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    lineHeight: 36,
    color: Colors.ink,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.muted,
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.ink,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  languageOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 12,
    minHeight: 56,
  },
  flag: {
    width: 32,
    height: 22,
    borderRadius: 4,
    marginRight: 10,
  },
  optionText: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  selected: {
    borderColor: Colors.primary,
    borderWidth: 2,
    backgroundColor: Colors.primarySoft,
  },
  selectedText: {
    color: Colors.primaryDark,
    fontFamily: Fonts.semibold,
  },
  tick: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    marginBottom: 28,
  },
  categoryOption: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    overflow: 'hidden',
  },
  categoryImage: {
    width: '100%',
    height: 96,
  },
  categoryText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.ink,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  startButton: {
    marginTop: 4,
  },
});
