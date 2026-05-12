import { Fragment, type JSX, type ReactNode } from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';
import { unified, type Plugin } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSanitize, { defaultSchema, type Options as SanitizeOptions } from 'rehype-sanitize';
import rehypeReact from 'rehype-react';
import { visit } from 'unist-util-visit';
import type { Element, ElementContent, Root, Text } from 'hast';

/**
 * **Markdown read-renderer for Kudos messages (T061)**.
 *
 * The Viết Kudo modal serialises the TipTap doc to canonical Markdown
 * via `lib/kudos/markdown.ts`. Every read surface (feed cards,
 * highlight, spotlight, notification body, copy-link landing) needs to
 * render that Markdown back to React — and it MUST do so safely:
 * arbitrary HTML, `javascript:`/`data:`/`vbscript:` URLs, and any
 * markdown extension that resolves to a `<script>`-like element have
 * to be stripped before the tree reaches the JSX runtime
 * (constitution §IV XSS allowlist).
 *
 * **Pipeline**: `remark-parse` → `remark-rehype` → custom mention
 * transformer → `rehype-sanitize` → `rehype-react`. The mention
 * transformer runs BEFORE sanitisation so that mention atoms emit
 * harmless `<span data-mention-id data-mention-label>` elements that
 * the sanitiser's default schema (plus the small extension below) is
 * already happy with.
 *
 * **Mention atom shape**: the markdown serialiser emits mentions as
 * `@[Display Name](user:UUID)`. CommonMark parses that as the text
 * literal `@` followed by an autolink with `url=user:UUID` and text
 * content `Display Name`. The transformer below finds that adjacency,
 * strips the trailing `@` from the preceding text, and rewrites the
 * link as a custom span. If the URL isn't `user:<uuid>`, the
 * sanitiser's protocol allowlist removes the `href` and the link
 * degrades to plain text — same fail-safe as a normal external link
 * with a smuggled scheme.
 *
 * **Mention display resolution**: callers pass a `resolveMention`
 * function that takes the user id and returns the label to render
 * (typically `Sunner.fullName` from a join table the parent feed has
 * already loaded). If the resolver returns `null` — meaning the
 * mentioned user has been deactivated since the Kudos was posted —
 * the component renders `@<deleted user>` per spec edge case 25m.
 * When no resolver is provided the label encoded in the markdown is
 * used as-is; that's the default for static / preview renders.
 *
 * **No client-side hydration cost**: this component is a pure
 * server-safe React component — no `'use client'` directive, no
 * effects, no state. It can sit inside any RSC tree and produces a
 * static React node from a string input. The remark/rehype pipeline
 * is built ONCE per render via `processSync()`, which is acceptable
 * for the per-card cost given the message length cap (2000 chars).
 */
export interface KudosMentionRef {
  /** auth.users.id (UUID) of the mentioned Sunner. Opaque to this
   *  component — callers join this against their own user table. */
  id: string;
  /** The display label the editor captured at compose time. */
  label: string;
}

export interface KudosMessageProps {
  /** Canonical Markdown string. See `lib/kudos/markdown.ts` for the
   *  six-mark + mention atom subset this expects to handle. */
  value: string;
  /** Optional resolver: given a mention's user id, return the label
   *  to render (or `null` to render the spec-edge `@<deleted user>`
   *  fallback). When omitted, the markdown's captured label is used. */
  resolveMention?: (ref: KudosMentionRef) => string | null;
  /** Optional class threaded onto the wrapping `<div>`. Lets the
   *  caller scope typography (line-clamp, leading, color). */
  className?: string;
}

const MENTION_URL_PATTERN =
  /^user:([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

/**
 * After remark-rehype, mentions appear as `text("...@") + <a href="user:UUID">Label</a>`.
 * This transformer finds that adjacency and rewrites the pair into a
 * single `<span data-mention-id="..." data-mention-label="..." class="kudos-mention">`
 * element. Sanitisation runs after this, with a schema extension that
 * allows those two data attributes on `span`.
 */
const transformMentionLinks: Plugin<[], Root> = () => (tree: Root) => {
  visit(tree, 'element', (node: Element) => {
    if (!node.children || node.children.length === 0) return;
    const newChildren: ElementContent[] = [];
    for (let i = 0; i < node.children.length; i += 1) {
      const child = node.children[i];
      if (
        child.type === 'element' &&
        child.tagName === 'a' &&
        typeof child.properties?.href === 'string'
      ) {
        const match = MENTION_URL_PATTERN.exec(child.properties.href);
        if (match) {
          const prev = newChildren[newChildren.length - 1];
          const labelText = extractTextContent(child);
          const isPrecededByAt =
            prev && prev.type === 'text' && (prev as Text).value.endsWith('@');
          if (isPrecededByAt) {
            const prevText = prev as Text;
            prevText.value = prevText.value.slice(0, -1);
            if (prevText.value.length === 0) newChildren.pop();
          }
          newChildren.push({
            type: 'element',
            tagName: 'span',
            properties: {
              className: ['kudos-mention'],
              dataMentionId: match[1],
              dataMentionLabel: labelText,
            },
            children: [{ type: 'text', value: `@${labelText}` }],
          });
          continue;
        }
      }
      newChildren.push(child);
    }
    node.children = newChildren;
  });
};

function extractTextContent(node: Element): string {
  let out = '';
  for (const child of node.children) {
    if (child.type === 'text') out += child.value;
    else if (child.type === 'element') out += extractTextContent(child);
  }
  return out;
}

const kudosSchema: SanitizeOptions = {
  ...defaultSchema,
  tagNames: defaultSchema.tagNames,
  attributes: {
    ...defaultSchema.attributes,
    span: [
      ...((defaultSchema.attributes && defaultSchema.attributes.span) ?? []),
      'className',
      'dataMentionId',
      'dataMentionLabel',
    ],
  },
};

interface MentionSpanProps {
  className?: string | string[];
  'data-mention-id'?: string;
  'data-mention-label'?: string;
  children?: ReactNode;
}

function makeProcessor(
  resolveMention: KudosMessageProps['resolveMention'],
) {
  const MentionSpan = (props: MentionSpanProps): JSX.Element => {
    const id = props['data-mention-id'];
    const label = props['data-mention-label'];
    const classes = Array.isArray(props.className)
      ? props.className.join(' ')
      : props.className;
    if (typeof id === 'string' && typeof label === 'string') {
      const resolved = resolveMention
        ? resolveMention({ id, label })
        : label;
      const display = resolved ?? '<deleted user>';
      return (
        <span
          className={classes}
          data-mention-id={id}
          data-mention-label={label}
        >
          {`@${display}`}
        </span>
      );
    }
    return <span className={classes}>{props.children}</span>;
  };

  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(transformMentionLinks)
    .use(rehypeSanitize, kudosSchema)
    .use(rehypeReact, {
      Fragment,
      jsx: jsx as never,
      jsxs: jsxs as never,
      components: {
        span: MentionSpan as never,
      },
    });
}

export function KudosMessage({
  value,
  resolveMention,
  className,
}: KudosMessageProps): JSX.Element {
  if (value.length === 0) {
    return <div className={className} data-testid="kudos-message" />;
  }
  const processor = makeProcessor(resolveMention);
  const result = processor.processSync(value).result as unknown as ReactNode;
  return (
    <div className={className} data-testid="kudos-message">
      {result}
    </div>
  );
}
