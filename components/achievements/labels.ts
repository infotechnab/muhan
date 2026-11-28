import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { TFunction } from 'i18next';

import type { BadgeKey, Level, Need } from '@/lib/achievements';

// The words and icons for levels and badges. Each key is spelled out, so the
// type check catches a text missing from the translations.

type IconName = ComponentProps<typeof Ionicons>['name'];

export const LEVEL_ICONS: Record<Level, IconName> = {
  visitor: 'footsteps-outline',
  explorer: 'compass-outline',
  tracker: 'binoculars-outline',
  guardian: 'shield-half-outline',
};

export const BADGE_ICONS: Record<BadgeKey, IconName> = {
  profile_complete: 'person-circle-outline',
  jungle_ready: 'school-outline',
  first_sighting: 'eye-outline',
  species_25: 'leaf-outline',
  helpful_10: 'chatbubbles-outline',
  identify_10: 'search-outline',
};

export function levelName(t: TFunction, level: Level): string {
  switch (level) {
    case 'visitor':
      return t('achievements.levels.visitor');
    case 'explorer':
      return t('achievements.levels.explorer');
    case 'tracker':
      return t('achievements.levels.tracker');
    case 'guardian':
      return t('achievements.levels.guardian');
  }
}

/** What the next level needs, such as "Pass safety quizzes on 3 days". */
export function needLabel(t: TFunction, need: Need): string {
  switch (need.key) {
    case 'quiz_days':
      return t('achievements.needs.quiz_days', { count: need.need });
    case 'verified_sightings':
      return t('achievements.needs.verified_sightings', { count: need.need });
    case 'species':
      return t('achievements.needs.species', { count: need.need });
  }
}

export function badgeText(
  t: TFunction,
  key: BadgeKey,
): { name: string; how: string } {
  switch (key) {
    case 'profile_complete':
      return {
        name: t('achievements.badges.profile_complete.name'),
        how: t('achievements.badges.profile_complete.how'),
      };
    case 'jungle_ready':
      return {
        name: t('achievements.badges.jungle_ready.name'),
        how: t('achievements.badges.jungle_ready.how'),
      };
    case 'first_sighting':
      return {
        name: t('achievements.badges.first_sighting.name'),
        how: t('achievements.badges.first_sighting.how'),
      };
    case 'species_25':
      return {
        name: t('achievements.badges.species_25.name'),
        how: t('achievements.badges.species_25.how'),
      };
    case 'helpful_10':
      return {
        name: t('achievements.badges.helpful_10.name'),
        how: t('achievements.badges.helpful_10.how'),
      };
    case 'identify_10':
      return {
        name: t('achievements.badges.identify_10.name'),
        how: t('achievements.badges.identify_10.how'),
      };
  }
}
