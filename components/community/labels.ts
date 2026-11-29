import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { TFunction } from 'i18next';

import type {
  CommunityErrorCode,
  HeldFor,
  PostKind,
  PostProblem,
  PostStatus,
  ReportReason,
} from '@/lib/community';

// The words for community posts, key by key, so the type check catches a
// missing translation.

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export const KIND_ICONS: Record<PostKind, IconName> = {
  tip: 'bulb-outline',
  question: 'help-circle-outline',
  identify: 'camera-outline',
};

export const kindName = (t: TFunction, kind: PostKind): string =>
  t(`community.kinds.${kind}`);

export const filterName = (t: TFunction, kind: PostKind): string =>
  t(`community.filters.${kind}`);

export const reasonName = (t: TFunction, reason: ReportReason): string =>
  t(`community.report.reasons.${reason}`);

export const statusName = (t: TFunction, status: PostStatus): string =>
  t(`community.mine.status.${status}`);

/** Why a post or answer waits for park staff. */
export const waitText = (t: TFunction, held: HeldFor): string =>
  t(`community.waits.${held}`);

export const problemText = (t: TFunction, problem: PostProblem): string =>
  t(`community.problems.${problem}`);

export const errorText = (t: TFunction, code: CommunityErrorCode): string =>
  t(`community.errors.${code}`);

/** "3 answers", or "3 replies" on a tip. */
export function answerCount(t: TFunction, kind: PostKind, count: number) {
  return kind === 'tip'
    ? t('community.replies', { count })
    : t('community.answers', { count });
}
