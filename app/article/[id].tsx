import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Image, ScrollView, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import { HAS_WORDPRESS } from '@/constants/ApiConfig';
import { SHOW_READING } from '@/constants/features';
import Button from '@/components/Button';
import HtmlContent from '@/components/HtmlContent';
import { currentLanguage } from '@/i18n';
import { formatDate } from '@/lib/format';
import { hostOf, openDocument, openLink } from '@/lib/links';
import { Article, WORDPRESS_ORIGIN, fetchArticle, getSavedArticle } from '@/lib/wordpress';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'off' }
  | { status: 'ready'; article: Article; offline: boolean };

export default function ArticleScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = Number(params.id);
  const [state, setState] = useState<State>(HAS_WORDPRESS ? { status: 'loading' } : { status: 'off' });
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    // A link can still open this screen in a build without guides: it stays 'off'.
    if (!HAS_WORDPRESS) return;
    if (!Number.isInteger(id) || id <= 0) {
      setState({ status: 'error' });
      return;
    }

    const saved = await getSavedArticle(id);
    if (current.signal.aborted) return;
    setState(saved ? { status: 'ready', article: saved, offline: false } : { status: 'loading' });

    try {
      const article = await fetchArticle(id, current.signal);
      if (!current.signal.aborted) setState({ status: 'ready', article, offline: false });
    } catch (error) {
      if (current.signal.aborted) return;
      console.warn('Could not load article', error);
      setState(saved ? { status: 'ready', article: saved, offline: true } : { status: 'error' });
    }
  }, [id]);

  useEffect(() => {
    load();
    return () => controller.current?.abort();
  }, [load]);

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace(SHOW_READING ? '/learn?tab=guides' : '/learn');

  let body: React.ReactNode;
  if (state.status === 'loading') {
    body = (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.message}>{t('article.loading')}</Text>
      </View>
    );
  } else if (state.status === 'off') {
    body = (
      <View style={styles.center}>
        <Ionicons name="document-text-outline" size={36} color={Colors.muted} />
        <Text style={styles.message}>{t('article.off')}</Text>
      </View>
    );
  } else if (state.status === 'error') {
    body = (
      <View style={styles.center} accessibilityLiveRegion="polite">
        <Ionicons name="cloud-offline-outline" size={36} color={Colors.muted} />
        <Text style={styles.message}>{t('article.error')}</Text>
        <Button label={t('common.retry')} variant="secondary" onPress={load} style={styles.retry} />
      </View>
    );
  } else {
    const { article, offline } = state;
    const date = formatDate(article.date, currentLanguage());
    body = (
      <ScrollView contentContainerStyle={styles.content}>
        {offline && (
          <View style={styles.offline} accessibilityLiveRegion="polite">
            <Ionicons name="cloud-offline-outline" size={18} color={Colors.accentInk} />
            <Text style={styles.offlineText}>{t('article.offline')}</Text>
          </View>
        )}
        <Text style={styles.title} accessibilityRole="header" selectable>
          {article.title}
        </Text>
        {date ? <Text style={styles.date}>{date}</Text> : null}

        {article.imageUrl && !article.html.includes(article.imageUrl) ? (
          <Image source={{ uri: article.imageUrl }} style={styles.hero} resizeMode="cover" accessibilityIgnoresInvertColors />
        ) : null}

        {(article.pdfUrl || article.videoUrl) && (
          <View style={styles.actions}>
            {article.pdfUrl && (
              <Button
                label={t('article.openPdf')}
                onPress={() => openDocument(article.pdfUrl!)}
                icon={<Ionicons name="document-text-outline" size={20} color={Colors.onDark} />}
              />
            )}
            {article.videoUrl && (
              <Button
                label={t('article.watchVideo')}
                variant="secondary"
                onPress={() => openLink(article.videoUrl!)}
                icon={<Ionicons name="play-circle-outline" size={20} color={Colors.primary} />}
              />
            )}
          </View>
        )}

        <View style={styles.body}>
          <HtmlContent html={article.html} origin={WORDPRESS_ORIGIN} />
        </View>

        {article.link && (
          <Pressable
            accessibilityRole="link"
            onPress={() => openLink(article.link!)}
            style={({ pressed }) => [styles.source, pressed && styles.sourcePressed]}
          >
            <Ionicons name="open-outline" size={18} color={Colors.primary} />
            <Text style={styles.sourceText}>{t('article.openWebsite', { site: hostOf(article.link) })}</Text>
          </Pressable>
        )}
      </ScrollView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel={t('article.back')}
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
        >
          <Ionicons name="chevron-back" size={24} color={Colors.inkSoft} />
        </Pressable>
      </View>
      {body}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    height: 56,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPressed: { backgroundColor: Colors.primarySoft },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 10 },
  message: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 24, color: Colors.muted, textAlign: 'center' },
  retry: { alignSelf: 'stretch', marginTop: 8 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40, maxWidth: 760, width: '100%', alignSelf: 'center' },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.accentLine,
    backgroundColor: Colors.accentBg,
  },
  offlineText: { flex: 1, fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, color: Colors.accentInk },
  title: { fontFamily: Fonts.bold, fontSize: 26, lineHeight: 34, color: Colors.ink },
  date: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, color: Colors.muted, marginTop: 4 },
  hero: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primarySoft,
    marginTop: 16,
  },
  actions: { gap: 10, marginTop: 16 },
  body: { marginTop: 20 },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  sourcePressed: { opacity: 0.7 },
  sourceText: { fontFamily: Fonts.semibold, fontSize: 15, lineHeight: 22, color: Colors.primary },
});
