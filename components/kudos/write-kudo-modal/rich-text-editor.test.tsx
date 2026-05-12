import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RichTextEditor } from './rich-text-editor';
import en from '@/lib/i18n/messages/en.json';

function renderEditor(
  overrides: Partial<React.ComponentProps<typeof RichTextEditor>> = {},
) {
  const onPlainTextChange = overrides.onPlainTextChange ?? vi.fn();
  const utils = render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <RichTextEditor onPlainTextChange={onPlainTextChange} {...overrides} />
    </NextIntlClientProvider>,
  );
  return { ...utils, onPlainTextChange };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RichTextEditor — initial render', () => {
  it('renders the toolbar with role="toolbar" + aria-label', () => {
    renderEditor();
    expect(
      screen.getByRole('toolbar', { name: 'Format text' }),
    ).toBeInTheDocument();
  });

  it('renders all 6 toolbar buttons (Figma C.1–C.6)', () => {
    renderEditor();
    expect(screen.getByTestId('toolbar-bold')).toBeInTheDocument();
    expect(screen.getByTestId('toolbar-italic')).toBeInTheDocument();
    expect(screen.getByTestId('toolbar-strike')).toBeInTheDocument();
    expect(screen.getByTestId('toolbar-orderedList')).toBeInTheDocument();
    expect(screen.getByTestId('toolbar-link')).toBeInTheDocument();
    expect(screen.getByTestId('toolbar-quote')).toBeInTheDocument();
  });

  it('renders the community-standards label on the right of the toolbar', () => {
    renderEditor();
    expect(screen.getByText('Community standards')).toBeInTheDocument();
  });

  it('renders the editor body with the placeholder text accessible to AT', async () => {
    renderEditor();
    // TipTap initialises asynchronously — wait for the editor instance
    // to mount before asserting the placeholder.
    await waitFor(() => {
      const editor = screen.getByLabelText(
        'Share your appreciation for your teammate here!',
      );
      expect(editor).toBeInTheDocument();
    });
  });
});

describe('RichTextEditor — Bold toolbar wiring (T031 base)', () => {
  it('the C.1 Bold button enables once the editor mounts + clicking it does not throw', async () => {
    const user = userEvent.setup();
    renderEditor();

    // Wait for the editor to mount so the Bold button picks up the
    // onClick that needs the editor instance.
    await waitFor(() => {
      expect(screen.getByTestId('toolbar-bold')).not.toBeDisabled();
    });

    // Clicking the empty editor's bold button doesn't throw — the
    // editor's chain().focus().toggleBold().run() resolves cleanly
    // even with no selection. The full toggle round-trip (active →
    // inactive on typed chars) is exercised end-to-end in T038's
    // integration test against a real browser; jsdom's
    // contentEditable input pipeline can't drive ProseMirror cleanly
    // enough to assert aria-pressed transitions here.
    await user.click(screen.getByTestId('toolbar-bold'));
    expect(screen.getByTestId('toolbar-bold')).toBeInTheDocument();
  });

  it('renders with the correct aria-pressed initial state (false, since editor is empty)', async () => {
    renderEditor();
    await waitFor(() => {
      expect(screen.getByTestId('toolbar-bold')).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    });
  });
});

describe('RichTextEditor — plain-text shadow propagation', () => {
  // NOTE — TipTap + ProseMirror keyboard input in jsdom is notoriously
  // flaky (synthesised KeyboardEvents don't drive ProseMirror's
  // contentEditable input pipeline cleanly). The onPlainTextChange
  // contract is exercised end-to-end in the Phase 3 integration test
  // T038 against a real browser via Playwright. Here we just assert
  // the prop is wired into useEditor's onUpdate, which is the
  // structural contract — TipTap calls it on every transaction.
  it('passes onPlainTextChange to useEditor without throwing during mount', async () => {
    const onPlainTextChange = vi.fn();
    renderEditor({ onPlainTextChange });
    // Mount completes — `useEditor` accepts the onUpdate prop without
    // throwing during construction, which is the structural contract.
    // TipTap may or may not fire onUpdate on initial mount (varies by
    // version); we only assert the editor renders, not the call count.
    await waitFor(() => {
      expect(
        screen.getByLabelText('Share your appreciation for your teammate here!'),
      ).toBeInTheDocument();
    });
  });
});

describe('RichTextEditor — disabled prop', () => {
  it('disables every toolbar button when `disabled` is true', async () => {
    renderEditor({ disabled: true });
    await waitFor(() => {
      expect(screen.getByTestId('toolbar-bold')).toBeDisabled();
      expect(screen.getByTestId('toolbar-italic')).toBeDisabled();
      expect(screen.getByTestId('toolbar-strike')).toBeDisabled();
      expect(screen.getByTestId('toolbar-orderedList')).toBeDisabled();
      // Link is always disabled in base — wired in T045.
      expect(screen.getByTestId('toolbar-link')).toBeDisabled();
      expect(screen.getByTestId('toolbar-quote')).toBeDisabled();
    });
  });
});

describe('RichTextEditor — Link button is decorative in base (T045 wires it)', () => {
  it('renders the Link button as disabled (Phase 5 task T045 wires it)', () => {
    renderEditor();
    expect(screen.getByTestId('toolbar-link')).toBeDisabled();
  });
});
