import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Image, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import Button from '@/components/Button';
import { ConflictOverview as Overview, fetchOverview } from '@/lib/overview';

// Animals shown before "Show all": two rows of three.
const COLLAPSED_COUNT = 6;
const COLUMNS = 3;
const GAP = 8;

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: Overview };

interface Tile {
  key: string;
  name: string;
  count: number;
  imageUrl: string | null;
}

function AnimalImage({ uri }: { uri: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!uri || failed) {
    return <Ionicons name="paw-outline" size={26} color={Colors.primary} />;
  }
  return (
    <Image
      source={{ uri }}
      style={styles.animalImage}
      resizeMode="contain"
      onError={() => setFailed(true)}
      accessibilityIgnoresInvertColors
    />
  );
}

export default function ConflictOverview() {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [expanded, setExpanded] = useState(false);
  const [gridWidth, setGridWidth] = useState(0);
  const tileWidth = gridWidth > 0 ? Math.floor((gridWidth - GAP * (COLUMNS - 1)) / COLUMNS) : undefined;
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ status: 'loading' });
    try {
      const data = await fetchOverview(current.signal);
      if (!current.signal.aborted) setState({ status: 'ready', data });
    } catch (error) {
      if (!current.signal.aborted) {
        console.warn('Could not load conflict overview', error);
        setState({ status: 'error' });
      }
    }
  }, []);

  useEffect(() => {
    load();
    return () => controller.current?.abort();
  }, [load]);

  const nepali = i18n.resolvedLanguage === 'ne';

  let body: React.ReactNode;
  if (state.status === 'loading') {
    body = (
      <View style={styles.statusRow} accessibilityLiveRegion="polite">
        <ActivityIndicator color={Colors.primary} />
        <Text style={styles.statusText}>{t('overview.loading')}</Text>
      </View>
    );
  } else if (state.status === 'error') {
    body = (
      <View accessibilityLiveRegion="polite">
        <View style={styles.statusRow}>
          <Ionicons name="cloud-offline-outline" size={22} color={Colors.muted} />
          <Text style={styles.statusText}>{t('overview.error')}</Text>
        </View>
        <Button label={t('common.retry')} variant="secondary" onPress={load} style={styles.retry} />
      </View>
    );
  } else {
    const { total, species, others } = state.data;
    const tiles: Tile[] = species.map((s) => ({
      key: s.key,
      name: nepali ? s.nepName : s.engName,
      count: s.count,
      imageUrl: s.imageUrl,
    }));
    if (others > 0) {
      tiles.push({ key: 'others', name: t('overview.other'), count: others, imageUrl: null });
    }
    const visible = expanded ? tiles : tiles.slice(0, COLLAPSED_COUNT);

    body = (
      <>
        <View style={styles.totalRow}>
          <Text style={styles.totalNumber}>{total}</Text>
          <Text style={styles.totalLabel}>{t('overview.total')}</Text>
        </View>

        {tiles.length === 0 ? (
          <Text style={styles.statusText}>{t('overview.empty')}</Text>
        ) : (
          <>
            <Text style={styles.subheading}>{t('overview.bySpecies')}</Text>
            <View style={styles.grid} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
              {visible.map((tile) => (
                <View
                  key={tile.key}
                  style={[styles.tile, tileWidth ? { width: tileWidth } : null]}
                  accessible
                  accessibilityLabel={t('overview.speciesLabel', { name: tile.name, count: tile.count })}
                >
                  <View style={styles.imageWrap}>
                    <AnimalImage uri={tile.imageUrl} />
                  </View>
                  <Text style={styles.tileCount}>{tile.count}</Text>
                  <Text style={styles.tileName} numberOfLines={2}>
                    {tile.name}
                  </Text>
                </View>
              ))}
            </View>
            {tiles.length > COLLAPSED_COUNT && (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => setExpanded((value) => !value)}
                style={({ pressed }) => [styles.toggle, pressed && styles.togglePressed]}
              >
                <Text style={styles.toggleText}>
                  {expanded ? t('overview.showFewer') : t('overview.showAll')}
                </Text>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.primary} />
              </Pressable>
            )}
          </>
        )}
      </>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        {t('overview.title')}
      </Text>
      {body}
      <View style={styles.disclaimer}>
        <Ionicons name="information-circle-outline" size={16} color={Colors.muted} style={styles.disclaimerIcon} />
        <Text style={styles.disclaimerText}>{t('overview.disclaimer')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    marginBottom: 20,
  },
  title: {
    fontFamily: Fonts.semibold,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.ink,
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  statusText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.muted,
  },
  retry: {
    marginTop: 8,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: 8,
    marginBottom: 12,
  },
  totalNumber: {
    fontFamily: Fonts.bold,
    fontSize: 36,
    lineHeight: 44,
    color: Colors.accentInk,
  },
  totalLabel: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
  },
  subheading: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSoft,
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  tile: {
    // Width is set from the grid's measured width, three per row.
    width: '31%',
    alignItems: 'center',
    backgroundColor: Colors.ground,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  imageWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  animalImage: {
    width: 40,
    height: 40,
  },
  tileCount: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    lineHeight: 24,
    color: Colors.ink,
    marginTop: 4,
  },
  tileName: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.muted,
    textAlign: 'center',
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 44,
    marginTop: 8,
    borderRadius: Radius.sm,
  },
  togglePressed: {
    backgroundColor: Colors.primarySoft,
  },
  toggleText: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.primary,
  },
  disclaimer: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  disclaimerIcon: {
    marginTop: 2,
  },
  disclaimerText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.muted,
  },
});
