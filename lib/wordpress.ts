import AsyncStorage from '@react-native-async-storage/async-storage';
import { Parser } from 'htmlparser2';

import { WORDPRESS_API_URL, WP_DOCUMENTS_CATEGORY, WP_GUIDES_CATEGORY } from '@/constants/ApiConfig';
import { originOf, safeUrl } from '@/lib/links';

// Safety guides and documents from a WordPress site's public REST API
// (EXPO_PUBLIC_WORDPRESS_API_URL). The first page of each list and the last
// articles opened are kept on the device, so they can still be read without a
// connection. Without the address they are off, and copies saved by a build
// that had them are not shown.

export type ArticleKind = 'guides' | 'documents';

export interface ArticleSummary {
  id: number;
  title: string;
  date: string;
  imageUrl: string | null;
  pdfUrl: string | null;
  videoUrl: string | null;
}

export interface Article extends ArticleSummary {
  /** Post body as WordPress HTML. Render it with <HtmlContent>, never as raw HTML. */
  html: string;
  link: string | null;
}

export interface ArticlePage {
  items: ArticleSummary[];
  page: number;
  totalPages: number;
}

export const WORDPRESS_ORIGIN = originOf(WORDPRESS_API_URL);

const PAGE_SIZE = 20;
const MAX_SAVED_ARTICLES = 30;
const CATEGORY: Record<ArticleKind, number> = {
  guides: WP_GUIDES_CATEGORY,
  documents: WP_DOCUMENTS_CATEGORY,
};

const listKey = (kind: ArticleKind) => `muhan.wp.list.${kind}`;
const articleKey = (id: number) => `muhan.wp.article.${id}`;
const SAVED_INDEX_KEY = 'muhan.wp.saved';

/** Plain text from an HTML fragment such as a WordPress title. */
export function htmlToText(html: string): string {
  let text = '';
  const parser = new Parser({ ontext: (data) => (text += data) }, { decodeEntities: true });
  parser.write(html);
  parser.end();
  return text.replace(/\s+/g, ' ').trim();
}

type Json = Record<string, any>;

const str = (value: unknown) => (typeof value === 'string' ? value : '');

function featuredImage(post: Json): string | null {
  const media = post?._embedded?.['wp:featuredmedia']?.[0];
  if (!media || typeof media !== 'object') return null;
  const sizes = media.media_details?.sizes ?? {};
  const candidate =
    str(sizes.medium_large?.source_url) || str(sizes.large?.source_url) || str(media.source_url);
  return safeUrl(candidate, WORDPRESS_ORIGIN);
}

function toSummary(post: Json): ArticleSummary | null {
  const id = Number(post?.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  const acf = post.acf && typeof post.acf === 'object' ? post.acf : {};
  return {
    id,
    title: htmlToText(str(post.title?.rendered)),
    date: str(post.date),
    imageUrl: featuredImage(post),
    pdfUrl: safeUrl(str(acf.pdf_file), WORDPRESS_ORIGIN),
    videoUrl: safeUrl(str(acf.youtubevideo), WORDPRESS_ORIGIN),
  };
}

function toArticle(post: Json): Article | null {
  const summary = toSummary(post);
  if (!summary) return null;
  const isProtected = post.content?.protected === true;
  return {
    ...summary,
    html: isProtected ? '' : str(post.content?.rendered),
    link: safeUrl(str(post.link), WORDPRESS_ORIGIN),
  };
}

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: the app still works online.
  }
}

/** The address of a REST API path, such as /posts. */
function wordpressUrl(path: string): string {
  if (!WORDPRESS_API_URL) {
    throw new Error('Guides and documents are off: EXPO_PUBLIC_WORDPRESS_API_URL is not set');
  }
  return `${WORDPRESS_API_URL}${path}`;
}

async function getJson(url: string, signal?: AbortSignal): Promise<{ body: unknown; headers: Headers }> {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
  if (!response.ok) {
    throw new Error(`WordPress request failed: ${response.status}`);
  }
  return { body: await response.json(), headers: response.headers };
}

// Ask only for the fields the app shows, to keep downloads small.
const LIST_FIELDS = 'id,date,title,acf,_links,_embedded';
const ARTICLE_FIELDS = 'id,date,title,link,content,acf,_links,_embedded';

export async function fetchArticles(
  kind: ArticleKind,
  options: { page?: number; search?: string; signal?: AbortSignal } = {},
): Promise<ArticlePage> {
  const page = Math.max(1, options.page ?? 1);
  const search = options.search?.trim() ?? '';
  const params = [
    `categories=${CATEGORY[kind]}`,
    `per_page=${PAGE_SIZE}`,
    `page=${page}`,
    '_embed=wp:featuredmedia',
    'acf_format=standard',
    `_fields=${LIST_FIELDS}`,
  ];
  if (search) params.push(`search=${encodeURIComponent(search)}`);

  const { body, headers } = await getJson(wordpressUrl(`/posts?${params.join('&')}`), options.signal);
  const items = (Array.isArray(body) ? body : [])
    .map(toSummary)
    .filter((item): item is ArticleSummary => item !== null);
  const totalPages = Math.max(1, Number(headers.get('X-WP-TotalPages')) || 1);

  if (page === 1 && !search) {
    await writeJson(listKey(kind), items);
  }
  return { items, page, totalPages };
}

export async function getSavedArticles(kind: ArticleKind): Promise<ArticleSummary[] | null> {
  if (!WORDPRESS_API_URL) return null;
  return readJson<ArticleSummary[]>(listKey(kind));
}

async function saveArticle(article: Article): Promise<void> {
  await writeJson(articleKey(article.id), article);
  const saved = (await readJson<number[]>(SAVED_INDEX_KEY)) ?? [];
  const next = [article.id, ...saved.filter((id) => id !== article.id)];
  const removed = next.splice(MAX_SAVED_ARTICLES);
  await writeJson(SAVED_INDEX_KEY, next);
  if (removed.length > 0) {
    try {
      await AsyncStorage.multiRemove(removed.map(articleKey));
    } catch {
      // Not critical.
    }
  }
}

export async function fetchArticle(id: number, signal?: AbortSignal): Promise<Article> {
  const url = wordpressUrl(`/posts/${id}?_embed=wp:featuredmedia&acf_format=standard&_fields=${ARTICLE_FIELDS}`);
  const { body } = await getJson(url, signal);
  const article = toArticle(body as Json);
  if (!article) throw new Error('WordPress returned an unexpected post');
  await saveArticle(article);
  return article;
}

export async function getSavedArticle(id: number): Promise<Article | null> {
  if (!WORDPRESS_API_URL) return null;
  return readJson<Article>(articleKey(id));
}
