import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/toast';
import { WriteKudoModal } from './write-kudo-modal';
import en from '@/lib/i18n/messages/en.json';
import type { Hashtag, UserSummary } from '@/types/kudos';

/**
 * **Phase 7 anonymous-flow integration test (T058)** — companion to
 * T038. Exercises the full US6 path: open → fill required fields →
 * check `Gửi ẩn danh` → fill anonymous display name → Gửi → submit
 * payload contains `anonymous: true` + `anonymousDisplayName` → modal
 * closes.
 *
 * The TipTap editor is mocked (same rationale as T038 — jsdom's
 * contentEditable input pipeline is flaky against ProseMirror; the
 * editor surface is exercised end-to-end via Playwright).
 */

const SAMPLE_RECIPIENT: UserSummary = {
  id: '11111111-1111-4111-9111-111111111111',
  fullName: 'Đỗ Hoàng Hiệp',
  avatarUrl: null,
  department: null,
  kudosReceivedCount: 0,
  starLevel: 0,
};
const HASHTAGS: Hashtag[] = [
  { id: 'h-1', name: '#TeamPlayer', slug: 'team-player' },
];

vi.mock('./rich-text-editor', () => ({
  RichTextEditor: ({
    onPlainTextChange,
    disabled,
  }: {
    onPlainTextChange: (text: string) => void;
    disabled?: boolean;
  }) => (
    <textarea
      data-testid="mock-editor"
      disabled={disabled}
      onChange={(e) => onPlainTextChange(e.target.value)}
      aria-label="Editor"
    />
  ),
}));

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <QueryClientProvider client={queryClient}>
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
  return { wrapper };
}

function setupFetchMock() {
  return vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.startsWith('/api/users/search')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ items: [SAMPLE_RECIPIENT] }),
        headers: new Headers(),
      };
    }
    if (url.startsWith('/api/hashtags')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ items: HASHTAGS }),
        headers: new Headers(),
      };
    }
    if (url === '/api/kudos') {
      return {
        ok: true,
        status: 201,
        json: async () => ({
          data: {
            id: '00000000-0000-4000-8000-0000000000a1',
            sender: {
              id: '<anonymous>',
              fullName: 'Người ẩn danh',
              avatarUrl: null,
              department: null,
              kudosReceivedCount: 0,
              starLevel: 0,
              anonymous: true,
            },
            recipient: SAMPLE_RECIPIENT,
            message: 'Thanks!',
            hashtags: [],
            images: [],
            likeCount: 0,
            createdAt: '2026-05-12T10:00:00Z',
            viewerHasLiked: false,
            viewerIsSender: false, // redacted Kudos: false regardless
          },
        }),
        headers: new Headers(),
      };
    }
    throw new Error(`Unexpected fetch: ${url}`);
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

async function fillRequiredFields(
  user: ReturnType<typeof userEvent.setup>,
) {
  await user.click(screen.getByTestId('recipient-trigger'));
  await user.type(screen.getByTestId('recipient-search'), 'Đỗ');
  await user.click(await screen.findByText('Đỗ Hoàng Hiệp'));

  const editor = screen.getByTestId('mock-editor');
  await user.type(editor, 'Thanks!');

  await user.click(screen.getByTestId('hashtag-add'));
  await user.click(
    await screen.findByTestId('hashtag-option-team-player'),
  );
}

describe('WriteKudoModal — anonymous send (T058, US6)', () => {
  it('US6 Scenario 1: anonymous checkbox is unchecked by default (ID-6)', () => {
    vi.stubGlobal('fetch', setupFetchMock());
    const { wrapper } = makeWrapper();
    render(<WriteKudoModal open onClose={vi.fn()} />, { wrapper });
    expect(
      screen.getByTestId('anonymous-toggle-checkbox'),
    ).not.toBeChecked();
    expect(screen.queryByTestId('anonymous-name-input')).toBeNull();
  });

  it('US6 Scenarios 2/3: checking reveals the name input + unchecking hides it (ID-43, ID-44)', async () => {
    vi.stubGlobal('fetch', setupFetchMock());
    const { wrapper } = makeWrapper();
    const user = userEvent.setup();
    render(<WriteKudoModal open onClose={vi.fn()} />, { wrapper });

    await user.click(screen.getByTestId('anonymous-toggle-checkbox'));
    expect(screen.getByTestId('anonymous-name-input')).toBeInTheDocument();

    await user.click(screen.getByTestId('anonymous-toggle-checkbox'));
    expect(screen.queryByTestId('anonymous-name-input')).toBeNull();
  });

  it('US6 Scenario 4: anonymous=true + empty name disables Gửi (FR-010 refine)', async () => {
    vi.stubGlobal('fetch', setupFetchMock());
    const { wrapper } = makeWrapper();
    const user = userEvent.setup();
    render(<WriteKudoModal open onClose={vi.fn()} />, { wrapper });

    await fillRequiredFields(user);
    // Pre-toggle: Gửi enabled.
    await waitFor(() => {
      expect(screen.getByTestId('submit-footer-submit')).not.toBeDisabled();
    });
    // Toggle anonymous on with NO name → Gửi disables.
    await user.click(screen.getByTestId('anonymous-toggle-checkbox'));
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
    // Fill the name → Gửi enables again.
    await user.type(
      screen.getByTestId('anonymous-name-input'),
      'Người ẩn danh',
    );
    expect(screen.getByTestId('submit-footer-submit')).not.toBeDisabled();
  });

  it('US6 Scenario 5: submit threads anonymous=true + display name into the payload', async () => {
    const fetchMock = setupFetchMock();
    vi.stubGlobal('fetch', fetchMock);
    const onClose = vi.fn();
    const { wrapper } = makeWrapper();
    const user = userEvent.setup();

    render(<WriteKudoModal open onClose={onClose} />, { wrapper });
    await fillRequiredFields(user);

    await user.click(screen.getByTestId('anonymous-toggle-checkbox'));
    await user.type(
      screen.getByTestId('anonymous-name-input'),
      'Người ẩn danh',
    );
    await user.click(screen.getByTestId('submit-footer-submit'));

    await waitFor(() => {
      const postCall = fetchMock.mock.calls.find(
        (call: unknown[]) => (call[0] as string) === '/api/kudos',
      );
      expect(postCall).toBeDefined();
    });
    const postCall = fetchMock.mock.calls.find(
      (call: unknown[]) => (call[0] as string) === '/api/kudos',
    );
    const body = JSON.parse(postCall?.[1].body as string);
    expect(body).toMatchObject({
      anonymous: true,
      anonymousDisplayName: 'Người ẩn danh',
    });

    // Modal closed on success.
    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('toggle-off after typing a name → next toggle-on starts with empty name (reducer invariant)', async () => {
    vi.stubGlobal('fetch', setupFetchMock());
    const { wrapper } = makeWrapper();
    const user = userEvent.setup();
    render(<WriteKudoModal open onClose={vi.fn()} />, { wrapper });

    // Toggle on + type a name
    await user.click(screen.getByTestId('anonymous-toggle-checkbox'));
    await user.type(
      screen.getByTestId('anonymous-name-input'),
      'A name',
    );
    expect(screen.getByTestId('anonymous-name-input')).toHaveValue('A name');
    // Toggle off (clears name per reducer)
    await user.click(screen.getByTestId('anonymous-toggle-checkbox'));
    // Toggle back on
    await user.click(screen.getByTestId('anonymous-toggle-checkbox'));
    expect(screen.getByTestId('anonymous-name-input')).toHaveValue('');
  });
});
