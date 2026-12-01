import { ComponentRef, useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import { SHOW_READING } from '@/constants/features';
import { tabRole, tabStop } from '@/lib/a11y';

type BannerKey = 'learn' | 'report' | 'community';

interface Banner {
  key: BannerKey;
  icon: keyof typeof Ionicons.glyphMap;
  href: Href;
  background: string;
  /** Two hills in the corner, after the logo. Darker than the card, so text over them stays readable. */
  hills: [string, string];
}

// The home screen's banners: real text on the Muhan kit's colours, so they
// read in English and Nepali, grow with the phone's font size and work with
// screen readers. Each one opens its part of the app. They don't move on
// their own (WCAG 2.2.2): people swipe, or tap the dots.
// Learn and Community come first: they lead the app. Report (sightings) is last.
const BANNERS: Banner[] = [
  {
    key: 'learn',
    icon: 'school-outline',
    href: '/learn',
    background: Colors.primary,
    hills: ['#134D78', '#103E61'],
  },
  {
    key: 'community',
    icon: 'chatbubbles-outline',
    href: '/community',
    background: Colors.hill,
    hills: ['#184B2A', '#123C21'],
  },
  {
    key: 'report',
    icon: 'megaphone-outline',
    href: '/report',
    background: Colors.primaryDark,
    hills: ['#1A4250', '#0B2A42'],
  },
];

// From this width (tablets, the web on a computer) all three sit side by side.
const WIDE = 720;

/** The text under a banner's title, for what this build and platform can do. */
function bodyKey(key: BannerKey) {
  // Learn has challenges only unless guides are shown (constants/features.ts).
  if (key === 'learn' && !SHOW_READING) return 'home.banners.learn.bodyQuizzes' as const;
  // The web app keeps unsent reports only while the page is open.
  if (key === 'report' && Platform.OS === 'web') return 'home.banners.report.bodyWeb' as const;
  return `home.banners.${key}.body` as const;
}

interface Props {
  /**
   * The horizontal padding of the screen around the banners. On phones the
   * row of banners runs under it to the screen's edges, so the next banner
   * slides in from the edge.
   */
  bleed: number;
}

export default function HomeBanners({ bleed }: Props) {
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // While the carousel scrolls to the card of a tapped dot: that card, and how
  // far from it the last scroll was. The scrolls on the way don't light the
  // dots of the cards they pass.
  const aim = useRef<{ card: number; gap: number } | null>(null);
  // Android runs a scroll sent with a new width before it lays out that width.
  // A scroll past the end of the old width stops there, between two cards,
  // and a dot's scroll still under way goes on to its old place. In those
  // cases the carousel is built again (a new key), and its first scroll waits
  // until it is laid out. That loses TalkBack and keyboard focus on a card, so
  // it happens only then. iOS and the web lay out first.
  const [carousel, setCarousel] = useState(0);

  const page = width + 2 * bleed;

  const onLayout = (event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.width);
    if (next === width) return;
    if (Platform.OS === 'android' && width > 0 && width < WIDE && next < WIDE) {
      const end = (BANNERS.length - 1) * page;
      if (aim.current || index * (next + 2 * bleed) > end) {
        aim.current = null;
        setCarousel((n) => n + 1);
      }
    }
    setWidth(next);
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement } = event.nativeEvent;
    // Skip scrolls from a width change this render hasn't seen yet, and on the
    // web the late one from a carousel that has just gone: realign() below
    // puts the lit card back once the new width is in.
    if (page <= 0 || Math.abs(layoutMeasurement.width - page) > 2) return;
    const at = contentOffset.x / page;
    const target = aim.current;
    if (target) {
      const gap = Math.abs(at - target.card);
      // Still on the way there. Once it has arrived, or a swipe has taken it
      // the other way, the dots follow the cards again.
      if (gap > 0.01 && gap <= target.gap) {
        target.gap = gap;
        return;
      }
      aim.current = null;
    }
    setIndex(Math.max(0, Math.min(BANNERS.length - 1, Math.round(at))));
  };

  const show = (next: number) => {
    if (next !== index) aim.current = { card: next, gap: Infinity };
    setIndex(next);
    scrollRef.current?.scrollTo({ x: next * page, animated: true });
  };

  // When the width changes (a tablet turns, a window is resized) or the row
  // turns back into a carousel, scroll to the card whose dot is lit.
  const realign = useEffectEvent(() => {
    if (width > 0 && width < WIDE) {
      scrollRef.current?.scrollTo({ x: index * page, animated: false });
    }
  });
  useEffect(() => {
    realign();
  }, [page]);

  const card = (banner: Banner) => (
    <Pressable
      key={banner.key}
      accessibilityRole="button"
      onPress={() => router.push(banner.href)}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: banner.background },
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[styles.hill, styles.hillBack, { backgroundColor: banner.hills[0] }]}
        aria-hidden
      />
      <View
        style={[styles.hill, styles.hillFront, { backgroundColor: banner.hills[1] }]}
        aria-hidden
      />
      <View style={styles.topRow}>
        <Text style={styles.eyebrow}>{t(`home.banners.${banner.key}.eyebrow`)}</Text>
        <View style={styles.iconCircle} aria-hidden>
          <Ionicons name={banner.icon} size={24} color={Colors.onDark} />
        </View>
      </View>
      <Text style={styles.title}>{t(`home.banners.${banner.key}.title`)}</Text>
      <Text style={styles.body}>{t(bodyKey(banner.key))}</Text>
      <View style={styles.action}>
        <Text style={styles.actionText}>{t(`home.banners.${banner.key}.action`)}</Text>
        <Ionicons name="arrow-forward" size={18} color={Colors.onDark} aria-hidden />
      </View>
    </Pressable>
  );

  return (
    <View
      style={styles.container}
      onLayout={onLayout}
      accessibilityLabel={t('home.banners.label')}
      role="region"
    >
      {width === 0 ? (
        <View style={styles.placeholder} />
      ) : width >= WIDE ? (
        <View style={styles.row}>
          {BANNERS.map((banner) => (
            <View key={banner.key} style={styles.rowItem}>
              {card(banner)}
            </View>
          ))}
        </View>
      ) : (
        <>
          <ScrollView
            key={carousel}
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            onScrollBeginDrag={() => {
              aim.current = null;
            }}
            scrollEventThrottle={32}
            style={{ marginHorizontal: -bleed }}
          >
            {BANNERS.map((banner) => (
              <View key={banner.key} style={{ width: page, paddingHorizontal: bleed }}>
                {card(banner)}
              </View>
            ))}
          </ScrollView>
          {/* Tabs, so the lit dot is announced as selected on the web too. */}
          <View style={styles.dots} accessibilityRole="tablist">
            {BANNERS.map((banner, i) => (
              <Pressable
                key={banner.key}
                accessibilityRole={tabRole}
                tabIndex={tabStop(i === index)}
                accessibilityLabel={t('home.banners.show', {
                  number: i + 1,
                  count: BANNERS.length,
                })}
                aria-selected={i === index}
                onPress={() => show(i)}
                hitSlop={8}
                style={styles.dotTarget}
              >
                <View style={[styles.dot, i === index && styles.dotActive]} />
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  placeholder: {
    minHeight: 196,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rowItem: {
    flex: 1,
  },
  card: {
    flexGrow: 1,
    minHeight: 196,
    borderRadius: Radius.lg,
    padding: 20,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.88,
  },
  hill: {
    position: 'absolute',
  },
  hillBack: {
    width: 260,
    height: 260,
    borderRadius: 130,
    right: -110,
    bottom: -190,
  },
  hillFront: {
    width: 200,
    height: 200,
    borderRadius: 100,
    right: -10,
    bottom: -160,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  eyebrow: {
    flexShrink: 1,
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.onDarkMuted,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 21,
    lineHeight: 28,
    color: Colors.onDark,
    marginBottom: 6,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.onDarkMuted,
    marginBottom: 16,
  },
  action: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.onDark,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
    marginTop: 8,
  },
  dotTarget: {
    width: 32,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.muted,
  },
  dotActive: {
    width: 22,
    backgroundColor: Colors.primary,
  },
});
