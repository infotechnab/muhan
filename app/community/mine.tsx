import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import {
  errorText,
  kindName,
  statusName,
  waitText,
} from '@/components/community/labels';
import SmallAction from '@/components/community/SmallAction';
import ScreenHeader from '@/components/report/ScreenHeader';
import { useReporter } from '@/context/ReporterContext';
import { currentLanguage } from '@/i18n';
import {
  CommunityError,
  deleteItem,
  listMine,
  OwnItem,
  PostStatus,
} from '@/lib/community';
import { formatDay } from '@/lib/dates';

const MINE_PATH = '/community/mine';

const STATUS_ICONS: Record<
  PostStatus,
  React.ComponentProps<typeof Ionicons>['name']
> = {
  published: 'checkmark-circle',
  pending: 'time-outline',
  hidden: 'eye-off-outline',
  removed: 'close-circle',
};

/** The person's own posts and answers, and whether each shows. */
export default function MyPostsScreen() {
  const { t } = useTranslation();
  const { reporter, isLoading, headers, expire } = useReporter();
  const [items, setItems] = useState<OwnItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading');
  const [deleting, setDeleting] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !reporter)
      router.replace({ pathname: '/phone', params: { next: MINE_PATH } });
  }, [isLoading, reporter]);

  const reporterId = reporter?.id ?? null;
  const load = useCallback(
    (nextPage: number) => {
      listMine(headers(), nextPage)
        .then((result) => {
          setItems((shown) =>
            nextPage === 1 ? result.items : [...shown, ...result.items],
          );
          setPage(nextPage);
          setHasMore(result.hasMore);
          setState('ready');
        })
        .catch((failure) => {
          if (
            failure instanceof CommunityError &&
            failure.code === 'unauthorized'
          )
            expire();
          else setState('failed');
        });
    },
    [headers, expire],
  );

  useEffect(() => {
    if (reporterId !== null) load(1);
  }, [reporterId, load]);

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/community');

  const remove = async (itemId: number) => {
    setBusy(true);
    setError(null);
    try {
      await deleteItem(itemId, headers());
      setItems((shown) => shown.filter((item) => item.id !== itemId));
      setDeleting(null);
    } catch (failure) {
      const code = failure instanceof CommunityError ? failure.code : 'unknown';
      if (code === 'unauthorized') expire();
      else setError(errorText(t, code));
    } finally {
      setBusy(false);
    }
  };

  let footer: React.ReactElement | undefined;
  if (state === 'loading') {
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
          {t('community.mine.loadError')}
        </Text>
        <Button
          label={t('common.retry')}
          variant="secondary"
          onPress={() => {
            setState('loading');
            load(items.length ? page + 1 : 1);
          }}
        />
      </View>
    );
  } else if (hasMore) {
    footer = (
      <View style={styles.footer}>
        <Button
          label={t('community.more')}
          variant="secondary"
          onPress={() => {
            setState('loading');
            load(page + 1);
          }}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader title={t('community.mine.title')} onBack={leave} />
      <FlatList
        data={reporter ? items : []}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ItemCard
            item={item}
            confirming={deleting === item.id}
            busy={busy}
            error={deleting === item.id ? error : null}
            onDelete={() => {
              setError(null);
              setDeleting(deleting === item.id ? null : item.id);
            }}
            onConfirm={() => remove(item.id)}
          />
        )}
        ListHeaderComponent={
          <Text style={styles.intro}>{t('community.mine.intro')}</Text>
        }
        ListFooterComponent={footer}
        ListEmptyComponent={
          state === 'ready' ? (
            <Text style={styles.empty}>{t('community.mine.empty')}</Text>
          ) : undefined
        }
        contentContainerStyle={styles.content}
      />
    </SafeAreaView>
  );
}

function ItemCard({
  item,
  confirming,
  busy,
  error,
  onDelete,
  onConfirm,
}: {
  item: OwnItem;
  confirming: boolean;
  busy: boolean;
  error: string | null;
  onDelete: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const postId = item.parent?.id ?? item.id;
  const showing = item.status === 'published';
  const date = item.sentAt ? formatDay(new Date(item.sentAt), language) : null;
  const heading = item.parent
    ? t('community.mine.answerTo', { title: item.parent.title })
    : item.title;
  const kind = item.kind ?? item.parent?.kind ?? null;

  const content = (
    <>
      <View style={styles.cardText}>
        <Text style={styles.meta}>
          {[kind && !item.parent ? kindName(t, kind) : null, date]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        <Text style={styles.title} numberOfLines={2}>
          {heading}
        </Text>
        {item.parent || item.body ? (
          <Text style={styles.body} numberOfLines={3}>
            {item.body}
          </Text>
        ) : null}
        <View style={styles.status}>
          <Ionicons
            name={STATUS_ICONS[item.status]}
            size={16}
            color={
              item.status === 'removed'
                ? Colors.error
                : showing
                  ? Colors.success
                  : Colors.accentInk
            }
          />
          <Text
            style={[
              styles.statusText,
              item.status === 'removed' && styles.removed,
              showing && styles.showing,
            ]}
          >
            {statusName(t, item.status)}
          </Text>
        </View>
        {item.status === 'pending' && item.heldFor ? (
          <Text style={styles.note}>{waitText(t, item.heldFor)}</Text>
        ) : null}
        {item.status === 'removed' && item.removedReason ? (
          <Text style={styles.note}>
            {t('community.mine.reason', { reason: item.removedReason })}
          </Text>
        ) : null}
      </View>
      {item.photoUrl ? (
        <Image
          source={{ uri: item.photoUrl }}
          style={styles.thumb}
          accessibilityLabel={t('community.photo')}
        />
      ) : null}
    </>
  );

  return (
    <View style={styles.card}>
      {showing ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${heading}, ${statusName(t, item.status)}`}
          onPress={() => router.push(`/community/${postId}`)}
          style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}
        >
          {content}
        </Pressable>
      ) : (
        <View style={styles.cardMain}>{content}</View>
      )}
      <View style={styles.cardActions}>
        <SmallAction
          icon="trash-outline"
          label={t('community.post.delete')}
          onPress={onDelete}
          tone="danger"
        />
      </View>
      {confirming ? (
        <View style={styles.confirm}>
          <Text style={styles.confirmText}>
            {item.parent
              ? t('community.post.deleteAnswerConfirm')
              : t('community.post.deletePostConfirm')}
          </Text>
          {error ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <View style={styles.buttons}>
            <Button
              label={t('community.post.deleteYes')}
              variant="danger"
              disabled={busy}
              onPress={onConfirm}
            />
            <Button
              label={t('community.post.deleteNo')}
              variant="secondary"
              onPress={onDelete}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.ground },
  content: {
    padding: 20,
    paddingBottom: 40,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.inkSoft,
    marginBottom: 14,
  },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    marginBottom: 12,
    overflow: 'hidden',
  },
  cardMain: { flexDirection: 'row', gap: 12, padding: 14, paddingBottom: 4 },
  pressed: { backgroundColor: Colors.primarySoft },
  cardText: { flex: 1, minWidth: 0, gap: 4 },
  meta: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
  },
  title: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  statusText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.accentInk,
  },
  showing: { color: Colors.success },
  removed: { color: Colors.error },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSoft,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
  },
  cardActions: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 14,
  },
  confirm: {
    marginHorizontal: 14,
    marginBottom: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.errorLine,
    backgroundColor: Colors.errorBg,
    borderRadius: Radius.md,
    gap: 10,
  },
  confirmText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.ink,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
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
