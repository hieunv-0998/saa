/**
 * TipTap doc → Markdown serializer for the Viết Kudo modal (T024).
 *
 * **Why hand-rolled instead of `@tiptap/markdown`'s serializer**:
 * the plan's NEEDS-CLARIFICATION-3 chose a custom mention shape
 * (`@[Display Name](user:UUID)`) that `@tiptap/markdown`'s default
 * Mention handling does not produce. Implementing custom
 * `parseMarkdown` / `renderMarkdown` hooks on the Mention extension
 * is possible, but a direct walker is half the code and has no
 * dependency on the editor instance — important because this module
 * runs server-side (via `assertMentionsActive` and the eventual
 * submit pipeline) where loading the entire TipTap editor stack is
 * waste. This is the binary fallback the plan's Risk Assessment
 * documented (~80 LOC).
 *
 * **Parse direction is intentionally deferred**: no current consumer
 * needs Markdown → TipTap-doc (the modal is create-only per spec
 * §Out of Scope; editing existing Kudos is deferred to a separate
 * spec). When Phase 6 (US5 mention popover) lands, the editor restore
 * path can either reuse this serializer's symmetric pair or rebuild
 * from scratch — TBD with the spec writer.
 *
 * **Supported marks + nodes** (the six toolbar marks + mention atom +
 * core paragraph / ordered-list / blockquote):
 *
 *   - `bold`           → `**...**`
 *   - `italic`         → `*...*`
 *   - `strike`         → `~~...~~`
 *   - `link`           → `[text](href)` (only http/https hrefs are
 *                        emitted; everything else falls back to plain
 *                        text per constitution §IV XSS allowlist)
 *   - `mention` node   → `@[Display Name](user:UUID)`
 *   - `paragraph`      → `<text>\n\n`
 *   - `orderedList`    → `1. ...\n2. ...`
 *   - `listItem`       → list-item line
 *   - `blockquote`     → `> ...`
 *   - `text`           → escapes literal markdown control chars
 *
 * Hard limitations of this walker (good enough for the spec's
 * six-mark toolbar + mention atom, NOT general-purpose):
 *   - Nested marks merge greedily; output may differ in mark order
 *     from the TipTap doc representation but is semantically
 *     equivalent on re-parse.
 *   - Hard line breaks inside paragraphs are emitted as `\n`; this
 *     re-parses to a soft break which is what the editor renders.
 */

export type MarkType = 'bold' | 'italic' | 'strike' | 'link';

export interface TiptapMark {
  type: MarkType;
  attrs?: Record<string, unknown>;
}

export interface TiptapNode {
  type: string;
  text?: string;
  marks?: TiptapMark[];
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
}

const MARK_OPEN: Record<MarkType, string> = {
  bold: '**',
  italic: '*',
  strike: '~~',
  link: '', // link handled specially — wraps the text in [text](href)
};

const MARK_CLOSE: Record<MarkType, string> = {
  bold: '**',
  italic: '*',
  strike: '~~',
  link: '',
};

/** Escape the characters Markdown treats as structural in inline text. */
function escapeMarkdownText(text: string): string {
  return text.replace(/([\\*_~`\[\]<>])/g, '\\$1');
}

/** Allow only `http:` / `https:` URLs through; anything else falls
 *  through to plain text (constitution §IV — no javascript: / data: /
 *  vbscript: smuggling). */
function isSafeHref(href: unknown): href is string {
  if (typeof href !== 'string' || href.length === 0) return false;
  try {
    const u = new URL(href);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function serializeTextNode(node: TiptapNode): string {
  const text = node.text ?? '';
  if (text.length === 0) return '';

  let output = escapeMarkdownText(text);
  const marks = (node.marks ?? []).slice();

  // Link is special: wrap the (already-mark-decorated) text in
  // `[ ... ](href)`. Apply it last so it's the outermost wrapper.
  const linkMark = marks.find((m) => m.type === 'link');
  const otherMarks = marks.filter((m) => m.type !== 'link') as Array<{
    type: 'bold' | 'italic' | 'strike';
  }>;

  for (const mark of otherMarks) {
    output = `${MARK_OPEN[mark.type]}${output}${MARK_CLOSE[mark.type]}`;
  }
  if (linkMark) {
    const href = linkMark.attrs?.href;
    if (isSafeHref(href)) {
      output = `[${output}](${href})`;
    }
    // Unsafe href → fall through to plain (escaped) text only.
  }
  return output;
}

function serializeMentionNode(node: TiptapNode): string {
  const attrs = node.attrs ?? {};
  const id = typeof attrs.id === 'string' ? attrs.id : '';
  const label = typeof attrs.label === 'string' ? attrs.label : '';
  if (!id || !label) {
    // Malformed mention atom — drop it entirely rather than emit
    // partial markdown that re-parses incorrectly.
    return '';
  }
  return `@[${label}](user:${id})`;
}

function serializeInline(nodes: TiptapNode[] | undefined): string {
  if (!nodes) return '';
  return nodes
    .map((child) => {
      switch (child.type) {
        case 'text':
          return serializeTextNode(child);
        case 'mention':
          return serializeMentionNode(child);
        case 'hardBreak':
          return '\n';
        default:
          // Unknown inline type — fall back to its concatenated text
          // content so we never lose user-typed characters.
          return serializeInline(child.content);
      }
    })
    .join('');
}

function serializeBlock(node: TiptapNode, listDepth = 0): string {
  switch (node.type) {
    case 'paragraph':
      return `${serializeInline(node.content)}\n\n`;
    case 'blockquote': {
      const inner = (node.content ?? [])
        .map((child) => serializeBlock(child, listDepth))
        .join('')
        .trimEnd();
      return `${inner
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n')}\n\n`;
    }
    case 'orderedList': {
      const items = node.content ?? [];
      const indent = '  '.repeat(listDepth);
      const lines = items.map((item, index) => {
        const itemBody = (item.content ?? [])
          .map((child) => serializeBlock(child, listDepth + 1).trimEnd())
          .join(' ');
        return `${indent}${index + 1}. ${itemBody}`;
      });
      return `${lines.join('\n')}\n\n`;
    }
    case 'listItem':
      // Inside an ordered list, the outer walker has already prefixed
      // the line. Render just the inline content.
      return serializeInline(node.content);
    default:
      // Unknown block type — fall through to its inline content with a
      // trailing newline. Better than dropping the node entirely.
      return `${serializeInline(node.content)}\n`;
  }
}

/**
 * Serialise a TipTap JSON doc to the project's canonical Markdown
 * shape. Trims one trailing newline to keep diff-friendly output.
 *
 * Input shape is the same as `editor.getJSON()`:
 * `{ type: 'doc', content: [<block>, ...] }`. Empty / missing content
 * returns the empty string.
 */
export function tiptapDocToMarkdown(doc: TiptapNode): string {
  if (doc.type !== 'doc') {
    throw new Error(
      `tiptapDocToMarkdown: expected root type "doc", got "${doc.type}"`,
    );
  }
  const blocks = doc.content ?? [];
  return blocks.map((block) => serializeBlock(block)).join('').replace(
    /\n+$/,
    '\n',
  ).trimEnd();
}
