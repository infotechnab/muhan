import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Href, router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import ChoiceChips from '@/components/ChoiceChips';
import SelectField from '@/components/form/SelectField';
import AuthorLine from '@/components/community/AuthorLine';
import {
  answerCount,
  filterName,
  KIND_ICONS,
  kindName,
} from '@/components/community/labels';
import { useReporter } from '@/context/ReporterContext';
import { currentLanguage, Language } from '@/i18n';
import {
  listPosts,
  Post,
  POST_KINDS,
  PostFilters,
  PostKind,
} from '@/lib/community';
import { formatDay } from '@/lib/dates';
import { listParks, Park, parkName } from '@/lib/profile';

type KindChoice = PostKind | 'all';

const NEW_PATH = '/community/new';
const MINE_PATH = '/community/mine';

/** The Community tab: published tips, questions and "What is this?" photos. */
export default function CommunityScreen() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const { reporter } = useReporter();
  const [filters, setFilters] = useState<PostFilters>({
    kind: null,
    park: null,
  });
  const [parks, setParks] = useState<Park[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading');
  const [refreshing, setRefreshing] = useState(false);
  // Only the answer to the latest request is shown.
  const latest = useRef(0);

  useEffect(() => {
    listParks()
      .then(setParks)
      .catch(() => undefined);
  }, []);

  const load = useCallback((next: PostFilters, nextPage: number) => {
    const id = ++latest.current;
    return listPosts(next, nextPage)
      .then((result) => {
        if (id !== latest.current) return;
        setPosts((shown) =>
          nextPage === 1 ? result.posts : [...shown, ...result.posts],
        );
        setPage(nextPage);
        setHasMore(result.hasMore);
        setState('ready');
      })
      .catch(() => {
        if (id === latest.current) setState('failed');
      });
  }, []);

  // Fresh each time the tab shows, so a new post or answer count appears.
  useFocusEffect(
    useCallback(() => {
      load(filters, 1);
    }, [filters, load]),
  );

  const choose = (next: Partial<PostFilters>) => {
    setFilters({ ...filters, ...next });
    // The old list doesn't match the new choices.
    setPosts([]);
    setHasMore(false);
    setState('loading');
  };
  const loadPage = (nextPage: number) => {
    setState('loading');
    load(filters, nextPage);
  };
  const refresh = () => {
    setRefreshing(true);
    load(filters, 1).finally(() => setRefreshing(false));
  };

  const open = (path: string) => {
    if (!reporter) router.push({ pathname: '/phone', params: { next: path } });
    else router.push(path as Href);
  };

  const kindOptions: { value: KindChoice; label: string }[] = [
    { value: 'all', label: t('community.all') },
    ...POST_KINDS.map((kind) => ({ value: kind, label: filterName(t, kind) })),
  ];

  const header = (
    <View>
      <Text style={styles.title} accessibilityRole="header">
        {t('community.title')}
      </Text>
      <Text style={styles.intro}>{t('community.intro')}</Text>
      <View style={styles.actions}>
        <Button
          label={t('community.newPost')}
          onPress={() => open(NEW_PATH)}
          icon={<Ionicons name="add" size={20} color={Colors.onDark} />}
          style={styles.action}
        />
        {reporter ? (
          <Button
            label={t('community.myPosts')}
            variant="secondary"
            onPress={() => open(MINE_PATH)}
            style={styles.action}
          />
        ) : null}
      </View>
      <ChoiceChips<KindChoice>
        label={t('community.show')}
        options={kindOptions}
        value={filters.kind ?? 'all'}
        onChange={(kind) => choose({ kind: kind === 'all' ? null : kind })}
      />
      <SelectField<number>
        label={t('community.park')}
        placeholder={t('community.allParks')}
        options={parks.map((park) => ({
          value: park.id,
          label: parkName(park, language),
        }))}
        value={filters.park}
        onChange={(park) => choose({ park })}
        clearable
        clearLabel={t('community.allParks')}
      />
    </View>
  );

  let footer: React.ReactElement | undefined;
  if (state === 'loading' && !refreshing) {
    footer = (
      <ActivityIndicator
        style={styles.footer}
        color={Colors.primary}
        accessibilityLabel={t('common.loading')}
      />
    );
  } else if (state === 'failed') {
    footer = (
      <View style={styles.footer}>
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {t('community.loadError')}
        </Text>
        <Button
          label={t('common.retry')}
          variant="secondary"
          onPress={() => loadPage(posts.length ? page + 1 : 1)}
        />
      </View>
    );
  } else if (hasMore) {
    footer = (
      <View style={styles.footer}>
        <Button
          label={t('community.more')}
          variant="secondary"
          onPress={() => loadPage(page + 1)}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={posts}
        keyExtractor={(post) => String(post.id)}
        renderItem={({ item }) => <PostCard post={item} language={language} />}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={
          state === 'ready' ? (
            <Text style={styles.empty}>{t('community.empty')}</Text>
          ) : undefined
        }
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      />
    </SafeAreaView>
  );
}

function PostCard({ post, language }: { post: Post; language: Language }) {
  const { t } = useTranslation();
  const date = post.publishedAt
    ? formatDay(new Date(post.publishedAt), language)
    : null;
  const answers = answerCount(t, post.kind, post.answers);
  const label = [
    kindName(t, post.kind),
    post.title,
    post.author?.displayName,
    answers,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={label}
        onPress={() => router.push(`/community/${post.id}`)}
        style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}
      >
        <View style={styles.cardText}>
          <View style={styles.kind}>
            <Ionicons
              name={KIND_ICONS[post.kind]}
              size={16}
              color={Colors.accentInk}
            />
            <Text style={styles.kindText}>{kindName(t, post.kind)}</Text>
            {post.park ? (
              <Text style={styles.park} numberOfLines={1}>
                · {parkName(post.park, language)}
              </Text>
            ) : null}
          </View>
          <Text style={styles.postTitle} numberOfLines={3}>
            {post.title}
          </Text>
          {post.body ? (
            <Text style={styles.body} numberOfLines={2}>
              {post.body}
            </Text>
          ) : null}
          <View style={styles.count}>
            <Ionicons
              name="chatbubble-outline"
              size={15}
              color={Colors.muted}
            />
            <Text style={styles.countText}>{answers}</Text>
          </View>
        </View>
        {post.photoUrl ? (
          <Image
            source={{ uri: post.photoUrl }}
            style={styles.thumb}
            accessibilityLabel={t('community.photo')}
          />
        ) : null}
      </Pressable>
      <View style={styles.author}>
        <AuthorLine author={post.author} date={date} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.ground },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    lineHeight: 36,
    color: Colors.ink,
  },
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.muted,
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  action: { flexGrow: 1 },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    marginBottom: 12,
    overflow: 'hidden',
  },
  cardMain: { flexDirection: 'row', gap: 12, padding: 14, paddingBottom: 8 },
  pressed: { backgroundColor: Colors.primarySoft },
  cardText: { flex: 1, minWidth: 0, gap: 4 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kindText: {
    flexShrink: 0,
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.accentInk,
  },
  park: {
    flexShrink: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
  postTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.ink,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  count: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  countText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
  },
  thumb: {
    width: 84,
    height: 84,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
  },
  author: { paddingHorizontal: 14, paddingBottom: 12 },
  footer: { paddingVertical: 16, gap: 10 },
  error: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.error,
  },
  empty: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    textAlign: 'center',
    paddingVertical: 24,
  },
});
