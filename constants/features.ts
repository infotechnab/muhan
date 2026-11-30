import { HAS_WORDPRESS } from '@/constants/ApiConfig';

/**
 * Learn shows only the "Check how much you know" challenges for now. The Guides and
 * Documents tabs (WordPress articles) are kept in the code: set READING_PAUSED to
 * false to bring them back, with Home's guides button, when a WordPress site is set.
 */
const READING_PAUSED = true;

export const SHOW_READING = HAS_WORDPRESS && !READING_PAUSED;
