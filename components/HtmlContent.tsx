import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Parser } from 'htmlparser2';
import { useTranslation } from 'react-i18next';

import Colors, { Fonts, Radius } from '@/constants/Colors';
import { openLink, safeUrl } from '@/lib/links';

// Renders WordPress post HTML with native components. It never runs the
// HTML: scripts, forms and embeds are dropped, links and images must be
// http(s), and only a known set of tags gets styling. Anything else shows
// as its text.

type TagNode = { type: 'tag'; name: string; attribs: Record<string, string>; children: HtmlNode[] };
type HtmlNode = { type: 'text'; data: string } | TagNode;

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const SKIP = new Set([
  'audio', 'button', 'canvas', 'embed', 'form', 'head', 'input', 'map', 'noscript', 'object',
  'script', 'select', 'style', 'svg', 'template', 'textarea', 'title', 'video',
]);
const BLOCK = new Set([
  'article', 'aside', 'blockquote', 'center', 'dd', 'details', 'div', 'dl', 'dt', 'figcaption', 'figure',
  'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'iframe', 'img', 'li', 'main', 'nav', 'ol',
  'p', 'pre', 'section', 'summary', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul',
]);

export function parseHtml(html: string): HtmlNode[] {
  const root: HtmlNode[] = [];
  const stack: TagNode[] = [];
  let skipDepth = 0;
  const children = () => (stack.length ? stack[stack.length - 1].children : root);

  const parser = new Parser(
    {
      onopentag(name, attribs) {
        if (skipDepth > 0 || SKIP.has(name)) {
          if (!VOID.has(name)) skipDepth++;
          return;
        }
        const node: TagNode = { type: 'tag', name, attribs, children: [] };
        children().push(node);
        if (!VOID.has(name)) stack.push(node);
      },
      ontext(data) {
        if (skipDepth > 0) return;
        const list = children();
        const last = list[list.length - 1];
        if (last?.type === 'text') last.data += data;
        else list.push({ type: 'text', data });
      },
      onclosetag(name) {
        if (VOID.has(name)) return;
        if (skipDepth > 0) {
          skipDepth--;
          return;
        }
        for (let i = stack.length - 1; i >= 0; i--) {
          if (stack[i].name === name) {
            stack.length = i;
            break;
          }
        }
      },
    },
    { decodeEntities: true, lowerCaseTags: true, lowerCaseAttributeNames: true },
  );
  parser.write(html);
  parser.end();
  return root;
}

const isBlock = (node: HtmlNode) => node.type === 'tag' && BLOCK.has(node.name);
const containsBlock = (node: HtmlNode): boolean =>
  node.type === 'tag' && node.children.some((child) => isBlock(child) || containsBlock(child));
const hasText = (nodes: HtmlNode[]): boolean =>
  nodes.some((n) => (n.type === 'text' ? n.data.trim() !== '' : n.name === 'br' ? false : hasText(n.children)));

/** Picks a ~800px wide image from srcset to save mobile data. */
function pickSource(attribs: Record<string, string>): string | undefined {
  const candidates = (attribs.srcset ?? '')
    .split(',')
    .map((part) => part.trim().split(/\s+/))
    .map(([url, size]) => ({ url, width: Number.parseInt(size ?? '', 10) }))
    .filter((c) => c.url && Number.isFinite(c.width))
    .sort((a, b) => a.width - b.width);
  return (candidates.find((c) => c.width >= 800) ?? candidates[candidates.length - 1])?.url ?? attribs.src;
}

function ArticleImage({ uri, alt, width, height }: { uri: string; alt: string; width?: number; height?: number }) {
  const known = width && height ? { width, height } : null;
  const [size, setSize] = useState<{ width: number; height: number } | null>(known);

  useEffect(() => {
    if (known) return;
    let live = true;
    Image.getSize(
      uri,
      (w, h) => live && w > 0 && h > 0 && setSize({ width: w, height: h }),
      () => live && setSize({ width: 16, height: 9 }),
    );
    return () => {
      live = false;
    };
  }, [uri]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Image
      source={{ uri }}
      resizeMode="contain"
      accessible={alt !== ''}
      accessibilityLabel={alt || undefined}
      accessibilityIgnoresInvertColors
      style={[
        styles.image,
        { aspectRatio: size ? size.width / size.height : 16 / 9 },
        // Don't blow small pictures up past their own size.
        size && size.width > 16 ? { maxWidth: size.width } : null,
      ]}
    />
  );
}

interface Ctx {
  origin: string;
  pre: boolean;
  t: (key: 'article.watchVideo' | 'article.openEmbedded') => string;
}

function collapse(text: string, ctx: Ctx) {
  return ctx.pre ? text : text.replace(/[ \t\n\r\f]+/g, ' ');
}

const HEADING: Record<string, TextStyle> = {
  h1: { fontFamily: Fonts.bold, fontSize: 24, lineHeight: 32 },
  h2: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 29 },
  h3: { fontFamily: Fonts.semibold, fontSize: 19, lineHeight: 27 },
  h4: { fontFamily: Fonts.semibold, fontSize: 17, lineHeight: 25 },
  h5: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 24 },
  h6: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 24 },
};

function renderInline(node: HtmlNode, ctx: Ctx, key: React.Key): React.ReactNode {
  if (node.type === 'text') return collapse(node.data, ctx);
  const kids = node.children.map((child, i) => renderInline(child, ctx, i));
  switch (node.name) {
    case 'br':
      return '\n';
    case 'strong':
    case 'b':
      return <Text key={key} style={styles.bold}>{kids}</Text>;
    case 'em':
    case 'i':
    case 'cite':
      return <Text key={key} style={styles.italic}>{kids}</Text>;
    case 'u':
      return <Text key={key} style={styles.underline}>{kids}</Text>;
    case 'mark':
      return <Text key={key} style={styles.mark}>{kids}</Text>;
    case 'sup':
    case 'sub':
    case 'small':
      return <Text key={key} style={styles.small}>{kids}</Text>;
    case 'a': {
      const href = safeUrl(node.attribs.href, ctx.origin, true);
      if (!href) return <Text key={key}>{kids}</Text>;
      return (
        <Text key={key} style={styles.link} accessibilityRole="link" onPress={() => openLink(href)}>
          {kids}
        </Text>
      );
    }
    default:
      return <Text key={key}>{kids}</Text>;
  }
}

/** Inline nodes as <Text> children, with the spaces at both ends trimmed. */
function inlineParts(nodes: HtmlNode[], ctx: Ctx): React.ReactNode[] {
  const parts = nodes.map((node, i) => renderInline(node, ctx, i));
  if (!ctx.pre && parts.length) {
    if (typeof parts[0] === 'string') parts[0] = parts[0].trimStart();
    const last = parts.length - 1;
    if (typeof parts[last] === 'string') parts[last] = (parts[last] as string).trimEnd();
  }
  return parts;
}

/** A run of inline nodes becomes one <Text> paragraph. */
function renderParagraph(nodes: HtmlNode[], ctx: Ctx, key: React.Key, style?: TextStyle) {
  if (!hasText(nodes)) return null;
  const parts = inlineParts(nodes, ctx);
  return (
    <Text key={key} style={[styles.text, style]} selectable>
      {parts}
    </Text>
  );
}

function renderBlocks(nodes: HtmlNode[], ctx: Ctx, textStyle?: TextStyle): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let run: HtmlNode[] = [];
  const flush = () => {
    if (run.length) out.push(renderParagraph(run, ctx, `p${out.length}`, textStyle));
    run = [];
  };
  for (const node of nodes) {
    if (isBlock(node) || containsBlock(node)) {
      flush();
      out.push(renderBlock(node as TagNode, ctx, `b${out.length}`, textStyle));
    } else {
      run.push(node);
    }
  }
  flush();
  return out;
}

function renderList(node: TagNode, ctx: Ctx, key: React.Key) {
  const ordered = node.name === 'ol';
  const start = Number.parseInt(node.attribs.start ?? '1', 10) || 1;
  const items = node.children.filter((c): c is TagNode => c.type === 'tag' && c.name === 'li');
  return (
    <View key={key} style={styles.list}>
      {items.map((item, i) => (
        <View key={i} style={styles.listItem}>
          <Text style={[styles.text, styles.marker]}>{ordered ? `${start + i}.` : '•'}</Text>
          <View style={styles.flex}>{renderBlocks(item.children, ctx)}</View>
        </View>
      ))}
    </View>
  );
}

function renderTable(node: TagNode, ctx: Ctx, key: React.Key) {
  const rows: TagNode[] = [];
  const collect = (n: TagNode) => {
    for (const child of n.children) {
      if (child.type !== 'tag') continue;
      if (child.name === 'tr') rows.push(child);
      else if (['thead', 'tbody', 'tfoot'].includes(child.name)) collect(child);
    }
  };
  collect(node);
  return (
    <View key={key} style={styles.table}>
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, r > 0 && styles.rowDivider]}>
          {row.children
            .filter((c): c is TagNode => c.type === 'tag' && (c.name === 'td' || c.name === 'th'))
            .map((cell, c) => (
              <View key={c} style={[styles.cell, c > 0 && styles.cellDivider]}>
                {renderBlocks(cell.children, ctx, cell.name === 'th' ? styles.bold : undefined)}
              </View>
            ))}
        </View>
      ))}
    </View>
  );
}

function renderBlock(node: TagNode, ctx: Ctx, key: React.Key, textStyle?: TextStyle): React.ReactNode {
  switch (node.name) {
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6':
      if (containsBlock(node)) return <View key={key}>{renderBlocks(node.children, ctx, HEADING[node.name])}</View>;
      return (
        <Text key={key} style={[styles.heading, HEADING[node.name]]} accessibilityRole="header" selectable>
          {inlineParts(node.children, ctx)}
        </Text>
      );
    case 'p':
      return (
        <View key={key} style={styles.paragraph}>
          {renderBlocks(node.children, ctx, textStyle)}
        </View>
      );
    case 'ul':
    case 'ol':
      return renderList(node, ctx, key);
    case 'li':
      return renderList({ ...node, name: 'ul', children: [node] }, ctx, key);
    case 'blockquote':
      return (
        <View key={key} style={styles.quote}>
          {renderBlocks(node.children, ctx, styles.italic)}
        </View>
      );
    case 'pre':
      return (
        <View key={key} style={styles.pre}>
          {renderBlocks(node.children, { ...ctx, pre: true })}
        </View>
      );
    case 'hr':
      return <View key={key} style={styles.hr} />;
    case 'img': {
      const uri = safeUrl(pickSource(node.attribs), ctx.origin);
      if (!uri) return null;
      const width = Number.parseInt(node.attribs.width ?? '', 10);
      const height = Number.parseInt(node.attribs.height ?? '', 10);
      return (
        <View key={key} style={styles.figure}>
          <ArticleImage
            uri={uri}
            alt={(node.attribs.alt ?? '').trim()}
            width={width > 0 ? width : undefined}
            height={height > 0 ? height : undefined}
          />
        </View>
      );
    }
    case 'iframe': {
      const src = safeUrl(node.attribs.src, ctx.origin);
      if (!src) return null;
      const video = /youtube\.com|youtu\.be|vimeo\.com/i.test(src);
      return (
        <Pressable
          key={key}
          accessibilityRole="link"
          onPress={() => openLink(src)}
          style={({ pressed }) => [styles.embed, pressed && styles.embedPressed]}
        >
          <Ionicons name={video ? 'play-circle-outline' : 'open-outline'} size={24} color={Colors.primary} />
          <Text style={styles.embedText}>{ctx.t(video ? 'article.watchVideo' : 'article.openEmbedded')}</Text>
        </Pressable>
      );
    }
    case 'figure':
      return (
        <View key={key} style={styles.figure}>
          {renderBlocks(node.children, ctx)}
        </View>
      );
    case 'figcaption':
      return <View key={key}>{renderBlocks(node.children, ctx, styles.caption)}</View>;
    case 'table':
      return renderTable(node, ctx, key);
    case 'a': {
      // A link around a picture or block.
      const href = safeUrl(node.attribs.href, ctx.origin, true);
      const content = renderBlocks(node.children, ctx, textStyle);
      if (!href) return <View key={key}>{content}</View>;
      return (
        <Pressable key={key} accessibilityRole="link" onPress={() => openLink(href)}>
          {content}
        </Pressable>
      );
    }
    default:
      return <View key={key}>{renderBlocks(node.children, ctx, textStyle)}</View>;
  }
}

interface HtmlContentProps {
  html: string;
  /** Site origin used to resolve relative links and images. */
  origin: string;
}

export default function HtmlContent({ html, origin }: HtmlContentProps) {
  const { t } = useTranslation();
  const nodes = useMemo(() => parseHtml(html), [html]);
  return <View>{renderBlocks(nodes, { origin, pre: false, t })}</View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    lineHeight: 27,
    color: Colors.ink,
  },
  paragraph: { marginBottom: 14 },
  heading: { color: Colors.ink, marginTop: 8, marginBottom: 10 },
  bold: { fontFamily: Fonts.bold },
  italic: { fontStyle: 'italic' },
  underline: { textDecorationLine: 'underline' },
  mark: { backgroundColor: Colors.accentBg },
  small: { fontSize: 14 },
  link: { color: Colors.primary, textDecorationLine: 'underline', fontFamily: Fonts.medium },
  caption: { fontSize: 14, lineHeight: 20, color: Colors.muted, textAlign: 'center', marginTop: 6 },
  list: { marginBottom: 14, gap: 6 },
  listItem: { flexDirection: 'row', gap: 8 },
  marker: { minWidth: 18, color: Colors.muted },
  quote: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.primaryLine,
    paddingLeft: 12,
    marginBottom: 14,
  },
  pre: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.sm,
    padding: 12,
    marginBottom: 14,
  },
  hr: { height: 1, backgroundColor: Colors.line, marginVertical: 16 },
  // No alignItems here: it would shrink nested figures and hide their images.
  figure: { marginBottom: 14 },
  image: {
    width: '100%',
    alignSelf: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
  },
  embed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.surface,
    marginBottom: 14,
  },
  embedPressed: { backgroundColor: Colors.primarySoft },
  embedText: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 22, color: Colors.primary },
  table: {
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.sm,
    marginBottom: 14,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row' },
  rowDivider: { borderTopWidth: 1, borderTopColor: Colors.line },
  cell: { flex: 1, padding: 8 },
  cellDivider: { borderLeftWidth: 1, borderLeftColor: Colors.line },
});
