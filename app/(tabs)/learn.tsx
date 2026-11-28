import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import QuizPicker from '@/components/learn/QuizPicker';
import ArticleList from '@/components/learn/ArticleList';

const TABS = ['quizzes', 'guides', 'documents'] as const;
type Tab = (typeof TABS)[number];

const isTab = (value: unknown): value is Tab => TABS.includes(value as Tab);

export default function LearnScreen() {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  // The tab is in the URL (/learn?tab=guides) so links can open it directly.
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab: Tab = isTab(params.tab) ? params.tab : 'quizzes';

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login');
  }, [user, isLoading]);

  if (!user) return null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {t('learn.title')}
        </Text>
        <Text style={styles.subtitle}>{t('learn.subtitle')}</Text>
        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map((name) => {
            const selected = name === tab;
            return (
              <Pressable
                key={name}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => router.setParams({ tab: name })}
                style={({ pressed }) => [styles.tab, selected && styles.tabSelected, pressed && !selected && styles.tabPressed]}
              >
                <Text style={[styles.tabText, selected && styles.tabTextSelected]} numberOfLines={1}>
                  {t(`learn.tabs.${name}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.body}>
        {tab === 'quizzes' && <QuizPicker />}
        {tab === 'guides' && <ArticleList key="guides" kind="guides" />}
        {tab === 'documents' && <ArticleList key="documents" kind="documents" />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  header: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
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
    marginBottom: 12,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabSelected: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  tabPressed: {
    backgroundColor: Colors.primarySoft,
  },
  tabText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  tabTextSelected: {
    fontFamily: Fonts.semibold,
    color: Colors.onDark,
  },
  body: {
    flex: 1,
    backgroundColor: Colors.ground,
  },
});
