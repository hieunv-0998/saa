import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { tiptapDocToMarkdown, type TiptapNode } from '@/lib/kudos/markdown';
import { KudosMessage, type KudosMentionRef } from './kudos-message';

/**
 * **T062**: KudosMessage XSS + round-trip tests.
 *
 * The renderer is the read-side counterpart of `lib/kudos/markdown.ts`'s
 * write-side serialiser. The two MUST agree on the six-mark + mention
 * atom subset, and the renderer MUST strip anything outside that
 * allowlist before the React tree is built (constitution §IV).
 */

describe('KudosMessage — round-trip from tiptap doc', () => {
  it('renders plain-paragraph text verbatim', () => {
    const doc: TiptapNode = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Thanks for the great work!' }],
        },
      ],
    };
    const md = tiptapDocToMarkdown(doc);
    render(<KudosMessage value={md} />);
    expect(
      screen.getByText('Thanks for the great work!'),
    ).toBeInTheDocument();
  });

  it('renders bold + italic + strikethrough marks', () => {
    const doc: TiptapNode = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'bold' },
            { type: 'text', text: ' ' },
            { type: 'text', marks: [{ type: 'italic' }], text: 'italic' },
            { type: 'text', text: ' ' },
            { type: 'text', marks: [{ type: 'strike' }], text: 'strike' },
          ],
        },
      ],
    };
    const md = tiptapDocToMarkdown(doc);
    const { container } = render(<KudosMessage value={md} />);
    expect(container.querySelector('strong')?.textContent).toBe('bold');
    expect(container.querySelector('em')?.textContent).toBe('italic');
    expect(container.querySelector('del')?.textContent).toBe('strike');
  });

  it('renders ordered list + list items', () => {
    const doc: TiptapNode = {
      type: 'doc',
      content: [
        {
          type: 'orderedList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'First' }],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Second' }],
                },
              ],
            },
          ],
        },
      ],
    };
    const md = tiptapDocToMarkdown(doc);
    const { container } = render(<KudosMessage value={md} />);
    expect(container.querySelector('ol')).toBeInTheDocument();
    const items = container.querySelectorAll('li');
    expect(items.length).toBe(2);
    expect(items[0].textContent?.trim()).toBe('First');
    expect(items[1].textContent?.trim()).toBe('Second');
  });

  it('renders blockquote', () => {
    const doc: TiptapNode = {
      type: 'doc',
      content: [
        {
          type: 'blockquote',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'quote me' }],
            },
          ],
        },
      ],
    };
    const md = tiptapDocToMarkdown(doc);
    const { container } = render(<KudosMessage value={md} />);
    expect(container.querySelector('blockquote')).toBeInTheDocument();
    expect(container.querySelector('blockquote')?.textContent).toContain(
      'quote me',
    );
  });
});

describe('KudosMessage — link sanitisation (constitution §IV)', () => {
  it('preserves an http link', () => {
    const { container } = render(
      <KudosMessage value="[ok](http://example.com)" />,
    );
    const a = container.querySelector('a');
    expect(a?.getAttribute('href')).toBe('http://example.com');
    expect(a?.textContent).toBe('ok');
  });

  it('preserves an https link', () => {
    const { container } = render(
      <KudosMessage value="[ok](https://example.com)" />,
    );
    expect(container.querySelector('a')?.getAttribute('href')).toBe(
      'https://example.com',
    );
  });

  it('strips href when scheme is javascript:', () => {
    const { container } = render(
      <KudosMessage value="[click](javascript:alert(1))" />,
    );
    const a = container.querySelector('a');
    // rehype-sanitize drops the href attribute for non-allowlisted protocols.
    expect(a?.getAttribute('href')).toBeFalsy();
    // The link text is still present.
    expect(a?.textContent).toBe('click');
  });

  it('strips href when scheme is data:', () => {
    const { container } = render(
      <KudosMessage value="[click](data:text/html,<script>alert(1)</script>)" />,
    );
    expect(container.querySelector('a')?.getAttribute('href')).toBeFalsy();
  });

  it('strips href when scheme is vbscript:', () => {
    const { container } = render(
      <KudosMessage value="[click](vbscript:msgbox(1))" />,
    );
    expect(container.querySelector('a')?.getAttribute('href')).toBeFalsy();
  });
});

describe('KudosMessage — HTML sanitisation (no raw HTML escapes)', () => {
  it('does NOT render a <script> tag from raw HTML in the markdown source', () => {
    const { container } = render(
      <KudosMessage value={'<script>window.__pwn=1</script>'} />,
    );
    expect(container.querySelector('script')).toBeNull();
    expect((window as unknown as { __pwn?: number }).__pwn).toBeUndefined();
  });

  it('does NOT render an <img onerror> handler from raw HTML', () => {
    const { container } = render(
      <KudosMessage
        value={'<img src="x" onerror="window.__pwn=2" />'}
      />,
    );
    const img = container.querySelector('img');
    if (img) {
      expect(img.getAttribute('onerror')).toBeNull();
    }
    expect((window as unknown as { __pwn?: number }).__pwn).toBeUndefined();
  });

  it('renders raw HTML literally as text (remark-rehype default — no allowDangerousHtml)', () => {
    const { container } = render(
      <KudosMessage value={'<b>not bold</b> *real italic*'} />,
    );
    // The literal `<b>not bold</b>` is dropped by remark-rehype's default
    // safe behaviour (raw HTML becomes nothing). `*real italic*` parses
    // as a real italic.
    expect(container.querySelector('em')?.textContent).toBe('real italic');
    expect(container.querySelector('b')).toBeNull();
  });
});

describe('KudosMessage — mention rendering (FR-013 + edge 25m)', () => {
  const MENTION_ID = '11111111-1111-4111-9111-111111111111';
  const mentionMd = `Cảm ơn @[Đỗ Hoàng Hiệp](user:${MENTION_ID}) nhiều!`;

  it('renders the mention atom as a span.kudos-mention with the encoded label by default', () => {
    const { container } = render(<KudosMessage value={mentionMd} />);
    const mention = container.querySelector('span.kudos-mention');
    expect(mention).not.toBeNull();
    expect(mention?.textContent).toBe('@Đỗ Hoàng Hiệp');
    expect(mention?.getAttribute('data-mention-id')).toBe(MENTION_ID);
  });

  it('uses the resolver to override the displayed label', () => {
    const resolveMention = (ref: KudosMentionRef): string | null => {
      if (ref.id === MENTION_ID) return 'Resolved Name';
      return ref.label;
    };
    const { container } = render(
      <KudosMessage value={mentionMd} resolveMention={resolveMention} />,
    );
    expect(container.querySelector('span.kudos-mention')?.textContent).toBe(
      '@Resolved Name',
    );
  });

  it('renders `@<deleted user>` when the resolver returns null (edge case 25m)', () => {
    const resolveMention = (): null => null;
    const { container } = render(
      <KudosMessage value={mentionMd} resolveMention={resolveMention} />,
    );
    expect(container.querySelector('span.kudos-mention')?.textContent).toBe(
      '@<deleted user>',
    );
  });

  it('the `@` prefix is consumed exactly once (no double-`@` rendering)', () => {
    const { container } = render(<KudosMessage value={mentionMd} />);
    // The paragraph wrapping the mention must not start with a literal
    // `@` text node — that would be a sign the transformer didn't strip
    // the preceding `@` from the text node.
    const para = container.querySelector('p');
    expect(para?.textContent).toBe('Cảm ơn @Đỗ Hoàng Hiệp nhiều!');
  });

  it('does NOT render mention syntax with a non-UUID user: scheme as a span (sanitiser strips the bad href, falls back to text)', () => {
    const { container } = render(
      <KudosMessage value="ping @[Bad](user:not-a-uuid)" />,
    );
    expect(container.querySelector('span.kudos-mention')).toBeNull();
    // The label text is still present even after the href was stripped.
    expect(container.textContent).toContain('Bad');
  });
});

describe('KudosMessage — empty + edge inputs', () => {
  it('renders an empty wrapper for an empty string', () => {
    render(<KudosMessage value="" />);
    expect(screen.getByTestId('kudos-message')).toBeInTheDocument();
    expect(screen.getByTestId('kudos-message').textContent).toBe('');
  });

  it('threads className through to the wrapping div', () => {
    const { container } = render(
      <KudosMessage value="hi" className="custom-class" />,
    );
    expect(container.querySelector('.custom-class')).not.toBeNull();
  });
});
