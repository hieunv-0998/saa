'use client';

import { useCallback, useEffect } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { EditorContent, useEditor } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { Link } from '@tiptap/extension-link';
import { Placeholder } from '@tiptap/extension-placeholder';
import { useToast } from '@/components/ui/toast';
import { validateUrl } from './url-validator';

/**
 * `C_Chức năng` + `D_text filed` — the toolbar + textarea combo for
 * the Viết Kudo modal (T031, US4 base).
 *
 * **Scope of this base implementation**:
 *   - StarterKit configured to expose ONLY the marks/nodes the spec
 *     allows: bold, italic, strike, blockquote, ordered list,
 *     paragraph, hard break. Heading / codeBlock / bulletList /
 *     horizontal rule are turned off.
 *   - The C.1 Bold toolbar button is wired and exercises the
 *     editor's bold mark + reflects active state via `aria-pressed`.
 *   - The remaining toolbar buttons (italic / strike / number list /
 *     link / quote) are rendered DISABLED in this base — T044–T048
 *     (Phase 5 / US4 toolbar extensions) wire them up. Decorative
 *     icons remain so the layout matches the Figma spec from day one.
 *   - The mention popover (Phase 6 / US5) plugs in via a separate
 *     extension — see T051. Not in this base.
 *   - The textarea's plain-text shadow is propagated up via
 *     `onPlainTextChange` so the form reducer can drive its
 *     `KUDOS_MESSAGE_MIN_LENGTH..MAX_LENGTH` gate.
 *
 * The whole editor is `'use client'` — TipTap needs the browser DOM.
 * The parent `WriteKudoModal` (T035) loads this component via
 * `dynamic(() => import(...), { ssr: false })` so the TipTap bundle
 * never enters the Live-board initial chunk.
 */
export interface RichTextEditorProps {
  /** Initial Markdown / plain-text content (typically empty when the
   *  modal opens; set when restoring a draft, which is out of scope
   *  per spec). */
  initialContent?: string;
  /** Plain-text shadow callback — fires on every keystroke so the
   *  reducer can drive `KUDOS_MESSAGE_MIN_LENGTH..MAX_LENGTH` checks. */
  onPlainTextChange: (text: string) => void;
  /** Surface as disabled when submit is in flight. */
  disabled?: boolean;
}

export function RichTextEditor({
  initialContent = '',
  onPlainTextChange,
  disabled = false,
}: RichTextEditorProps) {
  const t = useTranslations('kudosBoard.writeDialog');
  const tToolbar = useTranslations('kudosBoard.writeDialog.toolbar');
  const tErrors = useTranslations('kudosBoard.writeDialog.errors');
  const { show } = useToast();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Headings are out — the Kudos message body is paragraph + the
        // 6 toolbar marks, nothing else.
        heading: false,
        codeBlock: false,
        // We expose only the ordered list — bullet list is not in the
        // Figma toolbar.
        bulletList: false,
        horizontalRule: false,
        // StarterKit ships its own Link mark via "link"; we disable it
        // and use @tiptap/extension-link directly so we can configure
        // the protocol allowlist + autolink behaviour explicitly (US4
        // Scenario 5).
        link: false,
      }),
      Link.configure({
        // Constitution §IV XSS: only http/https; the editor will
        // strip any href that doesn't match.
        protocols: ['http', 'https'],
        // No auto-detection of pasted URLs as links — the user
        // explicitly chooses via the C.5 toolbar prompt. Avoids
        // accidentally linkifying `https://...` text that the user
        // typed as plain reference.
        autolink: false,
        openOnClick: false,
      }),
      Placeholder.configure({
        placeholder: t('editorPlaceholder'),
        showOnlyWhenEditable: true,
      }),
    ],
    content: initialContent,
    editable: !disabled,
    editorProps: {
      attributes: {
        // Match the textarea visual contract from the static shell.
        class:
          'kudos-editor-content min-h-[200px] w-full px-6 py-4 text-base font-bold leading-6 text-[var(--color-kudos-card-fg)] focus:outline-none',
        'aria-label': t('editorPlaceholder'),
      },
      // T048: paste-strip-unsupported-marks (spec edge 25g). The
      // editor's schema already drops every mark/node not in the
      // configured extensions, but we additionally scrub raw HTML
      // pasted from clipboard sources (Slack / Google Docs / Word):
      //   - <script> tags and on* event handlers (XSS defence)
      //   - embedded <style> tags (CSS injection)
      //   - <img>, <iframe>, <object>, <embed>, <svg> (no images in
      //     the message body — they go through the F section)
      transformPastedHTML(html) {
        return html
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
          .replace(/<(img|iframe|object|embed|svg)\b[^>]*>/gi, '')
          .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
      },
    },
    immediatelyRender: false,
    // The editor's internal state is the source of truth; sync the
    // plain-text shadow up to the reducer on every transaction.
    onUpdate: ({ editor: nextEditor }) => {
      onPlainTextChange(nextEditor.getText());
    },
  });

  // T045 — Link button handler. Opens a URL prompt; validates via
  // url-validator (which mirrors the markdown serialiser's allowlist
  // exactly); on success, wraps the current selection in a link mark.
  // If no selection exists, inserts the URL as link text at the cursor.
  const handleLinkClick = useCallback(() => {
    if (!editor) return;
    // window.prompt is the canonical browser URL prompt — adequate
    // for v1. A native modal/popover is a Phase 9 polish item.
    const raw = window.prompt(tToolbar('link'), '');
    if (raw === null) return; // user dismissed
    const result = validateUrl(raw);
    if (!result.ok) {
      show(tErrors('urlInvalid'), { tone: 'error' });
      return;
    }
    const url = result.url;
    const { from, to, empty } = editor.state.selection;
    if (empty) {
      // No text selected — insert the URL as both text and href.
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'text',
          text: url,
          marks: [{ type: 'link', attrs: { href: url } }],
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .setTextSelection({ from, to })
        .extendMarkRange('link')
        .setLink({ href: url })
        .run();
    }
  }, [editor, show, tErrors, tToolbar]);

  // Mirror the disabled prop into the editor's editable state if it
  // toggles after mount (e.g. submit goes pending).
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  const isBoldActive = editor?.isActive('bold') ?? false;

  return (
    <div
      className="w-full overflow-hidden rounded-lg border border-[var(--color-kudos-input-border,#998C5F)] bg-white"
      data-testid="rich-text-editor"
    >
      {/* C — Toolbar */}
      <div
        role="toolbar"
        aria-label={tToolbar('label')}
        className="flex w-full items-center divide-x divide-[var(--color-kudos-input-border,#998C5F)] border-b border-[var(--color-kudos-input-border,#998C5F)]"
      >
        <ToolbarButton
          icon="bold"
          ariaLabel={tToolbar('bold')}
          active={isBoldActive}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          disabled={!editor || disabled}
          testId="toolbar-bold"
        />
        <ToolbarButton
          icon="italic"
          ariaLabel={tToolbar('italic')}
          active={editor?.isActive('italic') ?? false}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          // Italic is wired in T044 (Phase 5); base button is rendered
          // active-aware but no-ops if the editor's italic isn't
          // wired yet (StarterKit ships it, so this works).
          disabled={!editor || disabled}
          testId="toolbar-italic"
        />
        <ToolbarButton
          icon="strikethrough"
          ariaLabel={tToolbar('strikethrough')}
          active={editor?.isActive('strike') ?? false}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
          disabled={!editor || disabled}
          testId="toolbar-strike"
        />
        <ToolbarButton
          icon="number-list"
          ariaLabel={tToolbar('orderedList')}
          active={editor?.isActive('orderedList') ?? false}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          disabled={!editor || disabled}
          testId="toolbar-orderedList"
        />
        <ToolbarButton
          icon="link"
          ariaLabel={tToolbar('link')}
          active={editor?.isActive('link') ?? false}
          onClick={handleLinkClick}
          disabled={!editor || disabled}
          testId="toolbar-link"
        />
        <ToolbarButton
          icon="quote"
          ariaLabel={tToolbar('quote')}
          active={editor?.isActive('blockquote') ?? false}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          disabled={!editor || disabled}
          testId="toolbar-quote"
        />
        <div className="ml-auto flex h-10 items-center px-4">
          <span className="text-base font-bold leading-6 text-[#E46060]">
            {t('communityStandards')}
          </span>
        </div>
      </div>

      {/* D — Editor body */}
      <EditorContent editor={editor} />
    </div>
  );
}

function ToolbarButton({
  icon,
  ariaLabel,
  active,
  onClick,
  disabled = false,
  testId,
}: {
  icon: string;
  ariaLabel: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  testId: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={active}
      disabled={disabled}
      className={[
        'flex h-10 items-center justify-center px-4 py-2.5',
        active
          ? 'bg-[var(--color-kudos-card)]'
          : 'bg-transparent hover:bg-[var(--color-kudos-card)]/40',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
      ].join(' ')}
      data-testid={testId}
    >
      <Image
        src={`/assets/sun-kudos/icons/write-kudo-modal/${icon}.svg`}
        alt=""
        width={24}
        height={24}
      />
    </button>
  );
}
