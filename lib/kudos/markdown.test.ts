import { Editor } from '@tiptap/core';
import { StarterKit } from '@tiptap/starter-kit';
import { Mention } from '@tiptap/extension-mention';
import { describe, expect, it } from 'vitest';
import { extractMentionUserIds } from './mention-tokens';
import { tiptapDocToMarkdown, type TiptapNode } from './markdown';

const USER_UUID = '11111111-1111-4111-9111-111111111111';

/** Tiny doc-builder helpers — keeps the test fixtures legible. */
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: 'doc', content });
const para = (...content: TiptapNode[]): TiptapNode => ({
  type: 'paragraph',
  content,
});
const t = (text: string, marks?: TiptapNode['marks']): TiptapNode => ({
  type: 'text',
  text,
  marks,
});
const mention = (id: string, label: string): TiptapNode => ({
  type: 'mention',
  attrs: { id, label },
});

describe('tiptapDocToMarkdown — plain text', () => {
  it('serialises empty doc to empty string', () => {
    expect(tiptapDocToMarkdown(doc())).toBe('');
  });

  it('serialises a single paragraph', () => {
    expect(tiptapDocToMarkdown(doc(para(t('Hello world'))))).toBe(
      'Hello world',
    );
  });

  it('escapes structural Markdown chars in plain text', () => {
    // Without escaping, `**bold**` inside user input would re-render
    // as bold on the read surface, letting users forge formatting
    // outside the toolbar. Constitution §IV.
    expect(tiptapDocToMarkdown(doc(para(t('**not bold**'))))).toBe(
      String.raw`\*\*not bold\*\*`,
    );
  });

  it('throws on non-"doc" root', () => {
    expect(() =>
      tiptapDocToMarkdown({ type: 'paragraph', content: [] } as TiptapNode),
    ).toThrow(/expected root type "doc"/);
  });
});

describe('tiptapDocToMarkdown — inline marks (toolbar items C.1-C.3, C.5)', () => {
  it('serialises bold', () => {
    expect(
      tiptapDocToMarkdown(doc(para(t('bold', [{ type: 'bold' }])))),
    ).toBe('**bold**');
  });

  it('serialises italic', () => {
    expect(
      tiptapDocToMarkdown(doc(para(t('italic', [{ type: 'italic' }])))),
    ).toBe('*italic*');
  });

  it('serialises strike', () => {
    expect(
      tiptapDocToMarkdown(doc(para(t('strike', [{ type: 'strike' }])))),
    ).toBe('~~strike~~');
  });

  it('combines bold + italic on the same text run', () => {
    expect(
      tiptapDocToMarkdown(
        doc(
          para(t('both', [{ type: 'bold' }, { type: 'italic' }])),
        ),
      ),
    ).toBe('***both***');
  });

  it('serialises a safe http(s) link', () => {
    expect(
      tiptapDocToMarkdown(
        doc(
          para(
            t('Sun*', [
              { type: 'link', attrs: { href: 'https://sun-asterisk.com' } },
            ]),
          ),
        ),
      ),
    ).toBe('[Sun\\*](https://sun-asterisk.com)');
  });

  it('combines bold inside a link (link is the outer wrapper)', () => {
    expect(
      tiptapDocToMarkdown(
        doc(
          para(
            t('bold link', [
              { type: 'bold' },
              { type: 'link', attrs: { href: 'https://example.com' } },
            ]),
          ),
        ),
      ),
    ).toBe('[**bold link**](https://example.com)');
  });

  describe('link XSS allowlist (constitution §IV)', () => {
    const cases: Array<[string, string]> = [
      ['javascript:alert(1)', 'js'],
      ['data:text/html,<script>', 'data'],
      ['vbscript:msgbox(1)', 'vbscript'],
      ['file:///etc/passwd', 'file'],
      ['', 'empty'],
      ['not a url', 'malformed'],
    ];
    for (const [href, label] of cases) {
      it(`drops link wrapper for ${label} (${href || 'empty'})`, () => {
        const md = tiptapDocToMarkdown(
          doc(
            para(
              t('text', [{ type: 'link', attrs: { href } }]),
            ),
          ),
        );
        expect(md).toBe('text');
        expect(md).not.toContain('javascript:');
        expect(md).not.toContain('data:');
        expect(md).not.toContain('vbscript:');
        expect(md).not.toContain('file:');
      });
    }
  });
});

describe('tiptapDocToMarkdown — ordered list (toolbar item C.4)', () => {
  it('serialises an ordered list with two items', () => {
    const list: TiptapNode = {
      type: 'orderedList',
      content: [
        { type: 'listItem', content: [para(t('First'))] },
        { type: 'listItem', content: [para(t('Second'))] },
      ],
    };
    expect(tiptapDocToMarkdown(doc(list))).toBe('1. First\n2. Second');
  });
});

describe('tiptapDocToMarkdown — blockquote (toolbar item C.6)', () => {
  it('serialises a single-line blockquote', () => {
    expect(
      tiptapDocToMarkdown(
        doc({
          type: 'blockquote',
          content: [para(t('A quote'))],
        }),
      ),
    ).toBe('> A quote');
  });

  it('serialises a multi-line blockquote', () => {
    expect(
      tiptapDocToMarkdown(
        doc({
          type: 'blockquote',
          content: [para(t('Line 1')), para(t('Line 2'))],
        }),
      ),
    ).toBe('> Line 1\n> \n> Line 2');
  });
});

describe('tiptapDocToMarkdown — mention atom (plan.md OQ-3 shape)', () => {
  it('serialises a mention atom to the canonical user: URI form', () => {
    expect(
      tiptapDocToMarkdown(
        doc(
          para(
            t('Thanks '),
            mention(USER_UUID, 'Đỗ Hoàng Hiệp'),
            t('!'),
          ),
        ),
      ),
    ).toBe(`Thanks @[Đỗ Hoàng Hiệp](user:${USER_UUID})!`);
  });

  it('drops malformed mention atoms (missing id or label) without emitting partial markdown', () => {
    expect(
      tiptapDocToMarkdown(
        doc(
          para(
            t('A '),
            { type: 'mention', attrs: { id: USER_UUID } }, // no label
            t(' B '),
            { type: 'mention', attrs: { label: 'X' } }, // no id
            t(' C'),
          ),
        ),
      ),
    ).toBe('A  B  C');
  });

  it('the serialised output round-trips through the mention-token parser', async () => {
    // This is the gating test from tasks.md T024 — proves the mention
    // atom's storage shape stays stable through the
    // tiptap-doc → markdown → extractMentionUserIds round-trip.
    const { extractMentionUserIds } = await import('./mention-tokens');
    const md = tiptapDocToMarkdown(
      doc(
        para(
          t('Hi '),
          mention(USER_UUID, 'Đỗ Hoàng Hiệp'),
          t(', also '),
          mention('22222222-2222-4222-9222-222222222222', 'Mai'),
        ),
      ),
    );
    expect(extractMentionUserIds(md)).toEqual([
      USER_UUID,
      '22222222-2222-4222-9222-222222222222',
    ]);
  });
});

describe('tiptapDocToMarkdown — editor-driven round-trip (T052)', () => {
  // Spin up a real TipTap editor (headless — no DOM) to exercise the
  // canonical write path: editor.commands.insertContent({ type: 'mention',
  // attrs: { id, label } }) → editor.getJSON() → tiptapDocToMarkdown →
  // extractMentionUserIds round-trip. Proves the storage shape stays
  // stable from the editor's mention node all the way through to the
  // server-side mention-token parser.
  function makeEditor() {
    return new Editor({
      extensions: [
        StarterKit.configure({
          heading: false,
          codeBlock: false,
          bulletList: false,
          horizontalRule: false,
        }),
        Mention.configure({
          suggestion: { char: '@' },
        }),
      ],
      content: '',
    });
  }

  it('mention atom inserted via editor.commands.insertContent round-trips identity', () => {
    const editor = makeEditor();
    try {
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'mention',
          attrs: { id: USER_UUID, label: 'Đỗ Hoàng Hiệp' },
        })
        .run();

      const doc = editor.getJSON() as TiptapNode;
      const markdown = tiptapDocToMarkdown(doc);

      // The serialised form is the canonical user: URI shape.
      expect(markdown).toContain(`@[Đỗ Hoàng Hiệp](user:${USER_UUID})`);

      // Round-trip through the server-side parser must find the same id.
      const ids = extractMentionUserIds(markdown);
      expect(ids).toEqual([USER_UUID]);
    } finally {
      editor.destroy();
    }
  });

  it('two mentions inserted sequentially both round-trip', () => {
    const editor = makeEditor();
    const otherId = '22222222-2222-4222-9222-222222222222';
    try {
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'mention',
          attrs: { id: USER_UUID, label: 'Đỗ Hoàng Hiệp' },
        })
        .insertContent(' and ')
        .insertContent({
          type: 'mention',
          attrs: { id: otherId, label: 'Mai Phương Thúy' },
        })
        .run();
      const doc = editor.getJSON() as TiptapNode;
      const markdown = tiptapDocToMarkdown(doc);
      const ids = extractMentionUserIds(markdown);
      expect(ids).toEqual([USER_UUID, otherId]);
    } finally {
      editor.destroy();
    }
  });

  it('mention atom survives reparse via tiptapDocToMarkdown a second time (no drift)', () => {
    const editor = makeEditor();
    try {
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'mention',
          attrs: { id: USER_UUID, label: 'Đỗ Hoàng Hiệp' },
        })
        .run();
      const md1 = tiptapDocToMarkdown(editor.getJSON() as TiptapNode);
      // Serialising twice yields the same output — the walker is
      // idempotent against its own output shape.
      const md2 = tiptapDocToMarkdown(editor.getJSON() as TiptapNode);
      expect(md1).toBe(md2);
      expect(md1).toContain(`user:${USER_UUID}`);
    } finally {
      editor.destroy();
    }
  });
});

describe('tiptapDocToMarkdown — combined scenarios', () => {
  it('handles a realistic Kudos: greeting + bold + mention + link + list', () => {
    const docNode = doc(
      para(
        t('Cảm ơn '),
        mention(USER_UUID, 'Đỗ Hoàng Hiệp'),
        t(' đã '),
        t('nỗ lực', [{ type: 'bold' }]),
        t(' để giúp team!'),
      ),
      {
        type: 'orderedList',
        content: [
          { type: 'listItem', content: [para(t('Code review'))] },
          {
            type: 'listItem',
            content: [
              para(
                t('Pair programming with '),
                t('Sun*', [
                  {
                    type: 'link',
                    attrs: { href: 'https://sun-asterisk.com' },
                  },
                ]),
              ),
            ],
          },
        ],
      },
    );
    const md = tiptapDocToMarkdown(docNode);
    expect(md).toContain(`@[Đỗ Hoàng Hiệp](user:${USER_UUID})`);
    expect(md).toContain('**nỗ lực**');
    expect(md).toContain('1. Code review');
    expect(md).toContain(
      '[Sun\\*](https://sun-asterisk.com)',
    );
  });
});
