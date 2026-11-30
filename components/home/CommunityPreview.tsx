import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { answerCount, KIND_ICONS, kindName } from '@/components/community/labels';
import { currentLanguage } from '@/i18n';
import { listPosts, Post } from '@/lib/community';
import { parkName } from '@/lib/profile';

// How many of the newest posts Home shows.
const SHOWN = 3;

type State =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; posts: Post[] };

/** The newest community posts, on Home. Opens a post, or the Community tab. */
export default function CommunityPreview() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const [state, setState] = useState<State>({ status: 'loading' });
  // Only the answer to the latest request is shown.
  const latest = useRef(0);

  const load = useCallback(() => {
    const id = ++latest.current;
    listPosts({ kind: null, park: null })
      .then((result) => {
        if (id === latest.current)
          setState({ status: 'ready', posts: result.posts.slice(0, SHOWN) });
      })
      .catch(() => {
        if (id === latest.current)
          setState((before) =>
            before.status === 'ready' ? before : { status: 'failed' },
          );
      });
  }, []);

  // Loads again when Home is shown, e.g. after posting in Community.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  let body: React.ReactNode;
  if (state.status === 'loading') {
    body = (
      <ActivityIndicator
        style={styles.spinner}
        color={Colors.primary}
        accessibilityLabel={t('common.loading')}
      />
    );
  } else if (state.status === 'failed') {
    body = (
      <View style={styles.box} accessibilityLiveRegion="polite">
        <Text style={styles.message}>{t('home.community.error')}</Text>
        <Button
          label={t('common.retry')}
          variant="secondary"
          onPress={() => {
            setState({ status: 'loading' });
            load();
          }}
        />
      </View>
    );
  } else if (!state.posts.length) {
    body = (
      <View style={styles.box}>
        <Text style={styles.message}>{t('home.community.empty')}</Text>
        <Button
          label={t('home.banners.community.action')}
          variant="secondary"
          onPress={() => router.push('/community')}
        />
      </View>
    );
  } else {
    body = state.posts.map((post) => {
      const answers = answerCount(t, post.kind, post.answers);
      return (
        <Pressable
          key={post.id}
          accessibilityRole="link"
          accessibilityLabel={[kindName(t, post.kind), post.title, answers].join(', ')}
          onPress={() => router.push(`/community/${post.id}`)}
          style={({ pressed }) => [styles.post, pressed && styles.pressed]}
        >
          <View style={styles.kind}>
            <Ionicons name={KIND_ICONS[post.kind]} size={16} color={Colors.accentInk} />
            <Text style={styles.kindText}>{kindName(t, post.kind)}</Text>
            {post.park ? (
              <Text style={styles.park} numberOfLines={1}>
                · {parkName(post.park, language)}
              </Text>
            ) : null}
          </View>
          <Text style={styles.postTitle} numberOfLines={2}>
            {post.title}
          </Text>
          <View style={styles.count}>
            <Ionicons name="chatbubble-outline" size={15} color={Colors.muted} />
            <Text style={styles.countText}>{answers}</Text>
          </View>
        </Pressable>
      );
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.title} accessibilityRole="header">
          {t('home.community.title')}
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/community')}
          hitSlop={8}
          style={({ pressed }) => [styles.seeAll, pressed && styles.pressed]}
        >
          <Text style={styles.seeAllText}>{t('home.community.seeAll')}</Text>
          <Ionicons name="arrow-forward" size={16} color={Colors.primary} aria-hidden />
        </Pressable>
      </View>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    marginBottom: 24,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 10,
  },
  title: {
    flexShrink: 1,
    fontFamily: Fonts.semibold,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.ink,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 32,
  },
  seeAllText: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.primary,
  },
  spinner: {
    paddingVertical: 24,
  },
  box: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    gap: 12,
  },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  post: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 14,
    marginBottom: 10,
    gap: 4,
  },
  pressed: {
    opacity: 0.8,
  },
  kind: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kindText: {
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
    fontSize: 16,
    lineHeight: 23,
    color: Colors.ink,
  },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
});
