'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { kudosKeys } from '@/lib/kudos/query-keys';
import type { KudosCreateInput } from '@/lib/kudos/validation';
import type { KudosCard } from '@/types/kudos';

/**
 * `POST /api/kudos` client-side mutation wrapper (T036).
 *
 * Wraps the route handler defined in `app/api/kudos/route.ts` with
 * TanStack Query's `useMutation`. The mutation function performs a
 * single JSON POST; the route handler runs the auth check, the
 * event-closed gate, the Zod validation, then delegates to
 * `lib/kudos/mutations.sendKudos` for the 6-step submit pipeline.
 *
 * **Cache invalidation on success**: per plan.md §State Management,
 * a single prefix-match invalidation via `kudosKeys.all()` covers
 * every read surface the new Kudos affects (list / highlight /
 * spotlight / activity / mystats). The Live board's TanStack Query
 * consumers re-fetch on next mount.
 *
 * **Error envelope translation**: the route handler returns a
 * uniform `{ error: { code, message } }` shape per `lib/api/respond.ts`
 * for every 4xx/5xx. We surface the `code` to the consumer (via
 * `error.code`) so the reducer can dispatch the matching SUBMIT_ERROR
 * action with the right `lastErrorCode`. The HTTP status is preserved
 * for `429 rate_limited` so the consumer can pull the `Retry-After`
 * header and set up the cooldown.
 */

export interface CreateKudosError {
  /** Code from the route handler's envelope ('invalid_payload',
   *  'kudos_self_send', 'recipient_unknown', etc.) or 'network_error'
   *  when the fetch itself failed. */
  code: string;
  message: string;
  status: number;
  /** Retry-After seconds when status === 429, else undefined. */
  retryAfter?: number;
}

interface KudosResponseEnvelope {
  data: KudosCard;
}

interface ErrorResponseEnvelope {
  error: { code: string; message: string };
}

async function postKudos(payload: KudosCreateInput): Promise<KudosCard> {
  const response = await fetch('/api/kudos', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (response.ok) {
    const body = (await response.json()) as KudosResponseEnvelope;
    return body.data;
  }

  // Failure — parse the envelope, attach the status + retryAfter so
  // the reducer can branch on the spec's error codes. Fall back to a
  // generic envelope if the body isn't JSON (e.g. an upstream proxy
  // returned plain text).
  let envelope: ErrorResponseEnvelope | null = null;
  try {
    envelope = (await response.json()) as ErrorResponseEnvelope;
  } catch {
    envelope = null;
  }
  const code = envelope?.error?.code ?? 'kudos_create_failed';
  const message = envelope?.error?.message ?? 'Failed to send Kudos.';
  const retryAfter =
    response.status === 429
      ? Number.parseInt(response.headers.get('Retry-After') ?? '0', 10) ||
        undefined
      : undefined;
  const err: CreateKudosError = {
    code,
    message,
    status: response.status,
    retryAfter,
  };
  throw err;
}

export interface UseCreateKudosOptions {
  /** Called with the inserted KudosCard on success — typically dispatches
   *  SUBMIT_OK on the form reducer + closes the modal. */
  onSuccess?: (card: KudosCard) => void;
  /** Called with the parsed error tuple on failure — typically dispatches
   *  SUBMIT_ERROR on the form reducer with the matching code. */
  onError?: (error: CreateKudosError) => void;
}

export function useCreateKudos(options: UseCreateKudosOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<KudosCard, CreateKudosError, KudosCreateInput>({
    mutationFn: postKudos,
    onSuccess: (card) => {
      // Single prefix-match — covers list/highlight/spotlight/activity/
      // mystats per plan.md §State Management. The Live board picks up
      // the new Kudos on its next refetch.
      queryClient.invalidateQueries({ queryKey: kudosKeys.all() });
      options.onSuccess?.(card);
    },
    onError: (err) => {
      options.onError?.(err);
    },
  });
}
