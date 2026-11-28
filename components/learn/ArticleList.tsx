import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  Pressable,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { currentLanguage } from '@/i18n';
import { formatDate } from '@/lib/format';
import { ArticleKind, ArticleSummary, fetchArticles, getSavedArticles } from '@/lib/wordpress';

type Status = 'loading' | 'ready' | 'error';

function ArticleRow({ item, kind }: { item: ArticleSummary; kind: ArticleKind }) {
  const { t } = useTranslation();
  const [imageFailed, setImageFailed] = useState(false);
  const date = formatDate(item.date, currentLanguage());

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[item.title, date].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/article/[id]', params: { id: String(item.id) } })}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      {item.imageUrl && !imageFailed ? (
        <Image
          source={{ uri: item.imageUrl }}
          style={styles.thumb}
          onError={() => setImageFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]}>
          <Ionicons
            name={kind === 'documents' ? 'document-text-outline' : 'shield-checkmark-outline'}
            size={28}
            color={Colors.primary}
          />
        </View>
      )}
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={3}>
          {item.title}
        </Text>
        <View style={styles.meta}>
          {date ? <Text style={styles.date}>{date}</Text> : null}
          {item.pdfUrl ? <Text style={styles.tag}>{t('articles.pdf')}</Text> : null}
          {item.videoUrl ? <Text style={styles.tag}>{t('articles.video')}</Text> : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.muted} />
    </Pressable>
  );
}

export default function ArticleList({ kind }: { kind: ArticleKind }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<ArticleSummary[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState<Status>('loading');
  const [offline, setOffline] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      controller.current?.abort();
      const current = new AbortController();
      controller.current = current;
      if (mode === 'refresh') setRefreshing(true);
      else setStatus('loading');
      setOffline(false);

      // Show the saved copy straight away while the network loads.
      const saved = search ? null : await getSavedArticles(kind);
      if (saved && mode === 'initial' && !current.signal.aborted) {
        setItems(saved);
        setStatus('ready');
      }

      try {
        const result = await fetchArticles(kind, { search, signal: current.signal });
        if (current.signal.aborted) return;
        setItems(result.items);
        setPage(1);
        setTotalPages(result.totalPages);
        setStatus('ready');
      } catch (error) {
        if (current.signal.aborted) return;
        console.warn('Could not load articles', error);
        if (saved) {
          setItems(saved);
          setTotalPages(1);
          setOffline(true);
          setStatus('ready');
        } else {
          setStatus('error');
        }
      } finally {
        if (!current.signal.aborted) setRefreshing(false);
      }
    },
    [kind, search],
  );

  useEffect(() => {
    load('initial');
    return () => controller.current?.abort();
  }, [load]);

  const loadMore = async () => {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    try {
      const result = await fetchArticles(kind, { page: page + 1, search });
      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...result.items.filter((item) => !seen.has(item.id))];
      });
      setPage(result.page);
      setTotalPages(result.totalPages);
    } catch (error) {
      console.warn('Could not load more articles', error);
    } finally {
      setLoadingMore(false);
    }
  };

  const submitSearch = () => setSearch(query.trim());
  const clearSearch = () => {
    setQuery('');
    setSearch('');
  };

  const emptyText = search
    ? t('articles.noResults', { query: search })
    : kind === 'documents'
      ? t('articles.emptyDocuments')
      : t('articles.emptyGuides');

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color={Colors.muted} />
        <TextInput
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            if (!text) setSearch('');
          }}
          onSubmitEditing={submitSearch}
          placeholder={kind === 'documents' ? t('articles.searchDocuments') : t('articles.searchGuides')}
          placeholderTextColor={Colors.muted}
          accessibilityLabel={kind === 'documents' ? t('articles.searchDocuments') : t('articles.searchGuides')}
          returnKeyType="search"
          autoCorrect={false}
          style={styles.searchInput}
        />
        {query ? (
          <Pressable
            onPress={clearSearch}
            accessibilityRole="button"
            accessibilityLabel={t('articles.clearSearch')}
            hitSlop={8}
            style={styles.iconButton}
          >
            <Ionicons name="close-circle" size={20} color={Colors.muted} />
          </Pressable>
        ) : null}
        <Pressable
          onPress={submitSearch}
          accessibilityRole="button"
          style={({ pressed }) => [styles.searchButton, pressed && styles.searchButtonPressed]}
        >
          <Text style={styles.searchButtonText}>{t('articles.search')}</Text>
        </Pressable>
      </View>

      {offline && (
        <View style={styles.offline} accessibilityLiveRegion="polite">
          <Ionicons name="cloud-offline-outline" size={18} color={Colors.accentInk} />
          <Text style={styles.offlineText}>{t('articles.offline')}</Text>
        </View>
      )}

      {status === 'loading' ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : status === 'error' ? (
        <View style={styles.center} accessibilityLiveRegion="polite">
          <Ionicons name="cloud-offline-outline" size={36} color={Colors.muted} />
          <Text style={styles.message}>{t('articles.error')}</Text>
          <Button label={t('common.retry')} variant="secondary" onPress={() => load('initial')} style={styles.retry} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <ArticleRow item={item} kind={kind} />}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load('refresh')} tintColor={Colors.primary} />}
          ListEmptyComponent={<Text style={styles.message}>{emptyText}</Text>}
          ListFooterComponent={
            page < totalPages ? (
              <Button
                label={t('articles.showMore')}
                variant="secondary"
                onPress={loadMore}
                disabled={loadingMore}
                style={styles.more}
              />
            ) : undefined
          }
          keyboardShouldPersistTaps="handled"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 12,
    paddingLeft: 12,
    minHeight: 50,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    borderRadius: Radius.md,
  },
  searchInput: {
    flex: 1,
    minWidth: 0, // lets the web input shrink to fit
    minHeight: 48,
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.ink,
    paddingVertical: 0,
  },
  iconButton: { padding: 4 },
  searchButton: {
    flexShrink: 0,
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderLeftWidth: 1,
    borderLeftColor: Colors.line,
  },
  searchButtonPressed: { backgroundColor: Colors.primarySoft },
  searchButtonText: { fontFamily: Fonts.semibold, fontSize: 15, lineHeight: 22, color: Colors.primary },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.accentLine,
    backgroundColor: Colors.accentBg,
  },
  offlineText: { flex: 1, fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, color: Colors.accentInk },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 10 },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.muted,
    textAlign: 'center',
    marginTop: 24,
  },
  retry: { alignSelf: 'stretch' },
  listContent: { paddingHorizontal: 20, paddingBottom: 32 },
  separator: { height: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
  },
  rowPressed: { backgroundColor: Colors.primarySoft },
  thumb: { width: 64, height: 64, borderRadius: Radius.md, backgroundColor: Colors.primarySoft },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1 },
  rowTitle: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 22, color: Colors.ink },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  date: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 18, color: Colors.muted },
  tag: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.primaryDark,
    backgroundColor: Colors.primarySoft,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    overflow: 'hidden',
  },
  more: { marginTop: 16 },
});
