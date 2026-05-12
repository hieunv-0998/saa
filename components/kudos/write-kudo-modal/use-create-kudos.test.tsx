import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { useCreateKudos } from './use-create-kudos';
import { kudosKeys } from '@/lib/kudos/query-keys';
import type { KudosCard } from '@/types/kudos';
import type { KudosCreateInput } from '@/lib/kudos/validation';

const VALID_PAYLOAD: KudosCreateInput = {
  recipientId: '11111111-1111-4111-9111-111111111111',
  message: 'Thanks!',
  hashtagIds: ['22222222-2222-4222-9222-222222222222'],
  imagePaths: [],
  anonymous: false,
  anonymousDisplayName: null,
};

const SAMPLE_CARD: KudosCard = {
  id: '00000000-0000-4000-8000-0000000000a1',
  sender: {
    id: 'sender',
    fullName: 'You',
    avatarUrl: null,
    department: null,
    kudosReceivedCount: 0,
    starLevel: 0,
  },
  recipient: {
    id: VALID_PAYLOAD.recipientId,
    fullName: '',
    avatarUrl: null,
    department: null,
    kudosReceivedCount: 0,
    starLevel: 0,
  },
  message: 'Thanks!',
  hashtags: [],
  images: [],
  likeCount: 0,
  createdAt: '2026-05-12T10:00:00Z',
  viewerHasLiked: false,
  viewerIsSender: true,
};

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useCreateKudos — happy path', () => {
  it('POSTs to /api/kudos and returns the inserted KudosCard', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ data: SAMPLE_CARD }),
      headers: new Headers(),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useCreateKudos(), { wrapper });

    result.current.mutate(VALID_PAYLOAD);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/kudos',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify(VALID_PAYLOAD),
      }),
    );
    expect(result.current.data).toEqual(SAMPLE_CARD);
  });

  it('invalidates `kudosKeys.all()` on success (single prefix invalidation)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({ data: SAMPLE_CARD }),
        headers: new Headers(),
      }),
    );

    const { queryClient, wrapper } = makeWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useCreateKudos(), { wrapper });

    result.current.mutate(VALID_PAYLOAD);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: kudosKeys.all(),
    });
  });

  it('fires onSuccess with the inserted card', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({ data: SAMPLE_CARD }),
        headers: new Headers(),
      }),
    );

    const onSuccess = vi.fn();
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useCreateKudos({ onSuccess }), {
      wrapper,
    });

    result.current.mutate(VALID_PAYLOAD);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(onSuccess).toHaveBeenCalledWith(SAMPLE_CARD);
  });
});

describe('useCreateKudos — error envelope translation', () => {
  it('parses 400 invalid_payload from the error envelope', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: { code: 'invalid_payload', message: 'Bad body.' },
        }),
        headers: new Headers(),
      }),
    );

    const onError = vi.fn();
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useCreateKudos({ onError }), { wrapper });

    result.current.mutate(VALID_PAYLOAD);
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'invalid_payload',
        status: 400,
      }),
    );
  });

  it('parses 429 rate_limited + reads Retry-After header', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({
          error: { code: 'rate_limited', message: 'Too many.' },
        }),
        headers: new Headers({ 'Retry-After': '120' }),
      }),
    );

    const onError = vi.fn();
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useCreateKudos({ onError }), { wrapper });

    result.current.mutate(VALID_PAYLOAD);
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'rate_limited',
        status: 429,
        retryAfter: 120,
      }),
    );
  });

  it('falls back to kudos_create_failed when the body is not JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error('not JSON');
        },
        headers: new Headers(),
      }),
    );

    const onError = vi.fn();
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useCreateKudos({ onError }), { wrapper });

    result.current.mutate(VALID_PAYLOAD);
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'kudos_create_failed',
        status: 500,
      }),
    );
  });

  it('does NOT invalidate cache on error (no stale-read churn)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: { code: 'mention_unknown', message: 'x' },
        }),
        headers: new Headers(),
      }),
    );

    const { queryClient, wrapper } = makeWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useCreateKudos(), { wrapper });

    result.current.mutate(VALID_PAYLOAD);
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(invalidateSpy).not.toHaveBeenCalled();
  });
});
