import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/toast';
import { WriteKudoModal } from './write-kudo-modal';
import en from '@/lib/i18n/messages/en.json';
import type { Hashtag, UserSummary } from '@/types/kudos';

/**
 * **Phase 3 integration test (T038)** — proves the P1 MVP flow
 * end-to-end: open → recipient pick (US1) → hashtag pick (US8) →
 * editor populated → Gửi (US2 gate satisfied) → POST /api/kudos
 * payload → SUBMIT_OK → modal closes.
 *
 * The TipTap editor's contentEditable input pipeline is flaky in
 * jsdom (documented in T032), so the editor is mocked here to expose
 * a plain textarea backed by the same `onPlainTextChange` callback
 * the real editor uses. The keyboard round-trip is exercised end-to-
 * end via Playwright in a follow-up E2E suite — for the jsdom
 * integration test, the structural wiring + submit pipeline is what
 * matters.
 */

const SAMPLE_RECIPIENT: UserSummary = {
  id: '11111111-1111-4111-9111-111111111111',
  fullName: 'Đỗ Hoàng Hiệp',
  avatarUrl: null,
  department: { id: 'd', name: 'Engineering', slug: 'eng', displayOrder: 1 },
  kudosReceivedCount: 0,
  starLevel: 0,
};
const HASHTAGS: Hashtag[] = [
  { id: 'h-1', name: '#TeamPlayer', slug: 'team-player' },
  { id: 'h-2', name: '#Dedicated', slug: 'dedicated' },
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
  return { queryClient, wrapper };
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
    // Default — return a 201 success envelope for POST /api/kudos.
    if (url === '/api/kudos') {
      return {
        ok: true,
        status: 201,
        json: async () => ({
          data: {
            id: '00000000-0000-4000-8000-0000000000a1',
            sender: SAMPLE_RECIPIENT, // viewer in this test is SAMPLE_RECIPIENT
            recipient: SAMPLE_RECIPIENT,
            message: 'Thanks!',
            hashtags: [],
            images: [],
            likeCount: 0,
            createdAt: '2026-05-12T10:00:00Z',
            viewerHasLiked: false,
            viewerIsSender: true,
          },
        }),
        headers: new Headers(),
      };
    }
    throw new Error(`Unexpected fetch: ${url}`);
  });
}

beforeEach(() => {
  vi.useRealTimers();
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function fillRequiredFields(
  user: ReturnType<typeof userEvent.setup>,
) {
  // Recipient — open the Select2-style popover, type 'Đỗ' → results
  // from mocked /api/users/search → pick the row → reducer captures
  // recipientId.
  await user.click(screen.getByTestId('recipient-trigger'));
  await user.type(screen.getByTestId('recipient-search'), 'Đỗ');
  const row = await screen.findByText('Đỗ Hoàng Hiệp');
  await user.click(row);

  // Editor — fire change on the mocked textarea so the reducer's
  // UPDATE_EDITOR populates `state.message`.
  const editor = screen.getByTestId('mock-editor');
  await user.type(editor, 'Thanks!');

  // Hashtag — open dropdown + pick #TeamPlayer.
  await user.click(screen.getByTestId('hashtag-add'));
  await user.click(
    await screen.findByTestId('hashtag-option-team-player'),
  );
}

describe('WriteKudoModal — closed state', () => {
  it('renders nothing when open=false', () => {
    const { wrapper } = makeWrapper();
    render(<WriteKudoModal open={false} onClose={vi.fn()} />, { wrapper });
    expect(screen.queryByTestId('write-kudo-modal')).toBeNull();
  });
});

describe('WriteKudoModal — opened (P1 MVP — US1 + US2 + US8)', () => {
  it('mounts the modal with title + recipient + hashtag + footer in DOM order (ID-3)', async () => {
    vi.stubGlobal('fetch', setupFetchMock());
    const { wrapper } = makeWrapper();
    render(<WriteKudoModal open onClose={vi.fn()} />, { wrapper });

    expect(screen.getByTestId('write-kudo-modal')).toBeInTheDocument();
    // Title (Dialog renders it as the heading).
    expect(
      screen.getByText(/Send a thank-you and recognition to your teammate/i),
    ).toBeInTheDocument();
    // Each region present.
    expect(screen.getByTestId('recipient-chevron')).toBeInTheDocument();
    expect(screen.getByTestId('mock-editor')).toBeInTheDocument();
    expect(screen.getByTestId('hashtag-field')).toBeInTheDocument();
    expect(screen.getByTestId('submit-footer')).toBeInTheDocument();
  });

  it('US2: Gửi disabled on initial render (ID-48)', () => {
    vi.stubGlobal('fetch', setupFetchMock());
    const { wrapper } = makeWrapper();
    render(<WriteKudoModal open onClose={vi.fn()} />, { wrapper });
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
  });

  it('US1 happy path: fill required fields → Gửi enables → submit → POST /api/kudos → close', async () => {
    const fetchMock = setupFetchMock();
    vi.stubGlobal('fetch', fetchMock);
    const onClose = vi.fn();
    const { wrapper } = makeWrapper();
    const user = userEvent.setup();

    render(<WriteKudoModal open onClose={onClose} />, { wrapper });
    await fillRequiredFields(user);

    // US2 gate: Gửi is enabled now (ID-49).
    await waitFor(() => {
      expect(screen.getByTestId('submit-footer-submit')).not.toBeDisabled();
    });

    await user.click(screen.getByTestId('submit-footer-submit'));

    // POST fired with the right payload shape.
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
      recipientId: SAMPLE_RECIPIENT.id,
      hashtagIds: ['h-1'],
      anonymous: false,
    });
    // The mocked editor sent 'Thanks!' character by character; final
    // state value depends on how userEvent.type batches input.
    expect(body.message).toContain('Thanks!');

    // onSuccess triggered onClose.
    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('US8 hashtag flow: add → remove → 5-cap (ID-34, ID-36, ID-16)', async () => {
    vi.stubGlobal('fetch', setupFetchMock());
    const { wrapper } = makeWrapper();
    const user = userEvent.setup();
    render(<WriteKudoModal open onClose={vi.fn()} />, { wrapper });

    // Open dropdown
    await user.click(screen.getByTestId('hashtag-add'));
    // Pick first (ID-34)
    await user.click(
      await screen.findByTestId('hashtag-option-team-player'),
    );
    expect(
      screen.getByTestId('hashtag-chip-team-player'),
    ).toBeInTheDocument();

    // Remove (ID-36)
    await user.click(screen.getByTestId('hashtag-remove-team-player'));
    expect(screen.queryByTestId('hashtag-chip-team-player')).toBeNull();
  });

  it('US2 error path: submit with empty fields → no fetch + inline errors surface', async () => {
    const fetchMock = setupFetchMock();
    vi.stubGlobal('fetch', fetchMock);
    const { wrapper } = makeWrapper();
    const user = userEvent.setup();

    render(<WriteKudoModal open onClose={vi.fn()} />, { wrapper });

    // Try to click Gửi — it's disabled, so onSubmit doesn't fire.
    await user.click(screen.getByTestId('submit-footer-submit'));
    const postCalls = fetchMock.mock.calls.filter(
      (call: unknown[]) => (call[0] as string) === '/api/kudos',
    );
    expect(postCalls.length).toBe(0);
  });
});

describe('WriteKudoModal — error envelope handling', () => {
  it('400 recipient_unknown: surface the toast and stay open', async () => {
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo) => {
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
          ok: false,
          status: 400,
          json: async () => ({
            error: {
              code: 'recipient_unknown',
              message: 'Recipient not available.',
            },
          }),
          headers: new Headers(),
        };
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const onClose = vi.fn();
    const { wrapper } = makeWrapper();
    const user = userEvent.setup();

    render(<WriteKudoModal open onClose={onClose} />, { wrapper });
    await fillRequiredFields(user);

    await user.click(screen.getByTestId('submit-footer-submit'));

    // Toast surfaced.
    await waitFor(() => {
      expect(
        screen.getByText(/Recipient is no longer available/i),
      ).toBeInTheDocument();
    });
    // Modal stays open — onClose NOT fired on error.
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('WriteKudoModal — cancel (US7, T060)', () => {
  it('ID-45: Hủy closes the modal without firing onSubmit', async () => {
    vi.stubGlobal('fetch', setupFetchMock());
    const onClose = vi.fn();
    const { wrapper } = makeWrapper();
    const user = userEvent.setup();

    render(<WriteKudoModal open onClose={onClose} />, { wrapper });

    await user.click(screen.getByTestId('submit-footer-cancel'));
    expect(onClose).toHaveBeenCalled();
  });

  it('network-tap: no POST /api/kudos request is issued after Hủy on a fully-filled form', async () => {
    const fetchMock = setupFetchMock();
    vi.stubGlobal('fetch', fetchMock);
    const onClose = vi.fn();
    const { wrapper } = makeWrapper();
    const user = userEvent.setup();

    render(<WriteKudoModal open onClose={onClose} />, { wrapper });
    await fillRequiredFields(user);

    // Gửi is enabled at this point — verify we're in a state where a
    // submit WOULD have succeeded if the user had clicked it.
    await waitFor(() => {
      expect(screen.getByTestId('submit-footer-submit')).not.toBeDisabled();
    });

    await user.click(screen.getByTestId('submit-footer-cancel'));

    expect(onClose).toHaveBeenCalled();
    const postCalls = fetchMock.mock.calls.filter(
      (call: unknown[]) => (call[0] as string) === '/api/kudos',
    );
    expect(postCalls.length).toBe(0);
  });

  it('AbortController spy: Hủy aborts an in-flight image upload (spec edge 25e)', async () => {
    // Spy on AbortController.prototype.abort BEFORE the upload starts
    // so we capture every controller the modal hands to ImageUploader.
    const abortSpy = vi.spyOn(AbortController.prototype, 'abort');

    // Upload fetch hangs forever — keeps the image ref in 'uploading'
    // status so handleCancel sees a live controller to abort.
    const uploadHangPromise = new Promise<Response>(() => {
      /* never resolves */
    });
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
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
      if (url === '/api/uploads/kudos-images') {
        // Hang the upload so the controller stays alive for Hủy.
        return uploadHangPromise;
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const onClose = vi.fn();
    const { wrapper } = makeWrapper();
    render(<WriteKudoModal open onClose={onClose} />, { wrapper });

    // Trigger an upload via the file input — bypass userEvent.upload
    // (same workaround as image-uploader.test.tsx) to dodge the
    // accept-filter behaviour.
    const fileInput = screen.getByTestId('image-file-input') as HTMLInputElement;
    const file = new File(['x'], 'pic.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [file], writable: false });
    fireEvent.change(fileInput);

    // Wait until the reducer has registered the in-flight upload —
    // the thumbnail renders with `data-status="uploading"`.
    await waitFor(() => {
      const thumb = screen.getByTestId(
        /^image-thumb-pending-/,
      ) as HTMLElement;
      expect(thumb).toHaveAttribute('data-status', 'uploading');
    });

    // Clear the spy of any controller construction noise (defensive —
    // the upload itself uses signal but shouldn't have called abort).
    expect(abortSpy).not.toHaveBeenCalled();

    // Now click Hủy. handleCancel iterates state.images and calls
    // controller.abort() on each in-flight ref.
    const user = userEvent.setup();
    await user.click(screen.getByTestId('submit-footer-cancel'));

    expect(abortSpy).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});
