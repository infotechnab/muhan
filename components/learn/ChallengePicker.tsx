import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Image, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuiz } from '@/context/QuizContext';
import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { useTranslation } from 'react-i18next';
import { currentLanguage, LANGUAGE_NAMES } from '@/i18n';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

type CategoryKey = 'mixed' | 'wildlife' | 'waste' | 'forest' | 'climate' | 'civic';

// `id` is the category the dashboard stores and the API expects (the dashboard's
// config/challenges.php); don't translate it. "Mixed" draws from all of them.
const CATEGORIES: readonly { key: CategoryKey; id: string; icon: IconName; color: string; tint: string }[] = [
  { key: 'mixed', id: 'Mixed', icon: 'shuffle', color: Colors.primaryDark, tint: Colors.primaryTint },
  { key: 'wildlife', id: 'Wildlife Safety', icon: 'paw', color: Colors.accentInk, tint: Colors.accentBg },
  { key: 'waste', id: 'Waste and Cleanliness', icon: 'trash-bin-outline', color: Colors.success, tint: Colors.primarySoft },
  { key: 'forest', id: 'Forest and Park Behaviour', icon: 'trail-sign-outline', color: Colors.hill, tint: Colors.primarySoft },
  { key: 'climate', id: 'Environment and Climate', icon: 'earth-outline', color: Colors.primary, tint: Colors.primarySoft },
  { key: 'civic', id: 'Civic Sense', icon: 'people-outline', color: Colors.inkSoft, tint: Colors.primarySoft },
];

/** Learn's "Check how much you know": pick a language and a challenge, then play 10 questions. */
export default function ChallengePicker() {
  const { t } = useTranslation();
  const { startNewGame } = useQuiz();
  // Question language: 0 English, 1 Nepali. Starts as the app language.
  const [selectedLanguage, setSelectedLanguage] = useState<'0' | '1'>(() =>
    currentLanguage() === 'ne' ? '1' : '0',
  );
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const handleStartGame = () => {
    if (!selectedCategory) return;
    startNewGame(selectedLanguage, selectedCategory);
    router.push('/game');
  };

  const languages = [
    { id: '0' as const, name: LANGUAGE_NAMES.en, image: require('../../assets/images/english-flag.jpg') },
    { id: '1' as const, name: LANGUAGE_NAMES.ne, image: require('../../assets/images/nepal-flag.jpg') },
  ];

  const SelectedTick = () => (
    <View style={styles.tick}>
      <Ionicons name="checkmark" size={16} color={Colors.onDark} />
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title} accessibilityRole="header">{t('quiz.title')}</Text>
        <Text style={styles.subtitle}>{t('quiz.subtitle')}</Text>

        <Text style={styles.sectionTitle}>{t('quiz.quizLanguage')}</Text>
        <View style={styles.row}>
          {languages.map((lang) => {
            const selected = selectedLanguage === lang.id;
            return (
              <Pressable
                key={lang.id}
                accessibilityRole="radio"
                aria-checked={selected}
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

        <Text style={styles.sectionTitle}>{t('quiz.category')}</Text>
        <View style={styles.grid}>
          {CATEGORIES.map((category) => {
            const selected = selectedCategory === category.id;
            const name = t(`quiz.categories.${category.key}.name`);
            const about = t(`quiz.categories.${category.key}.about`);
            return (
              <Pressable
                key={category.id}
                accessibilityRole="radio"
                aria-checked={selected}
                accessibilityLabel={`${name}. ${about}`}
                onPress={() => setSelectedCategory(category.id)}
                style={[styles.categoryOption, selected && styles.selected]}
              >
                <View style={[styles.categoryIcon, { backgroundColor: category.tint }]}>
                  <Ionicons name={category.icon} size={26} color={category.color} />
                </View>
                <View style={styles.categoryTextBox}>
                  <Text style={[styles.categoryText, selected && styles.selectedText]}>{name}</Text>
                  <Text style={styles.categoryAbout}>{about}</Text>
                </View>
                {selected && <SelectedTick />}
              </Pressable>
            );
          })}
        </View>

        <Button
          label={selectedCategory ? t('quiz.start') : t('quiz.pickCategory')}
          onPress={handleStartGame}
          disabled={!selectedCategory}
          style={styles.startButton}
        />
    </ScrollView>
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
    fontSize: 20,
    lineHeight: 28,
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
    gap: 10,
    marginBottom: 28,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 40,
    minHeight: 72,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTextBox: {
    flex: 1,
  },
  categoryText: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  categoryAbout: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  startButton: {
    marginTop: 4,
  },
});
