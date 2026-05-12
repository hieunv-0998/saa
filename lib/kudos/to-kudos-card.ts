import { getStarLevel } from '@/lib/kudos/star-levels';
import type {
  Department,
  Hashtag,
  KudosCard,
  KudosImage,
  UserSummary,
} from '@/types/kudos';

/**
 * Server → client DTO transformer for a single Kudos card (T056).
 *
 * **Anonymity redaction (spec FR-018 — security-critical)**: when
 * `row.is_anonymous === true`, the returned `sender` is redacted —
 * the real `sender_id` is NEVER threaded into the DTO. The opaque
 * `<anonymous>` id + the user-provided `anonymous_display_name` are
 * what every read surface (Live board feed, Highlight, Spotlight,
 * leaderboard, notification, copy-link landing) sees. Read paths
 * MUST go through this helper rather than constructing KudosCard
 * objects directly — the redaction lives in exactly one place so
 * future read endpoints can't accidentally leak the identity.
 *
 * `viewerIsSender` is intentionally `false` for anonymous Kudos
 * regardless of whether the real `sender_id` matches `viewerId`.
 * Otherwise the heart-disable rule (FR-014: own Kudos can't be
 * liked) would let a viewer infer they were the anonymous sender of
 * a card they're looking at.
 */
export interface KudosRowForCard {
  id: string;
  sender_id: string;
  recipient_id: string;
  message: string;
  like_count: number;
  has_attachments: boolean;
  is_anonymous: boolean;
  anonymous_display_name: string | null;
  created_at: string;
}

export interface ToKudosCardOpts {
  /** Joined Sunner data for both sides. The `senderSummary` is the
   *  real sender's `UserSummary` (only used when `is_anonymous` is
   *  false). The `recipientSummary` is always used as-is. */
  senderSummary: UserSummary;
  recipientSummary: UserSummary;
  hashtags?: Hashtag[];
  images?: KudosImage[];
  /** Has the current viewer liked this Kudos? Resolved by the
   *  caller via a join on `likes`. */
  viewerHasLiked?: boolean;
  /** auth.users.id of the current viewer — used to derive
   *  `viewerIsSender` for non-anonymous Kudos. */
  viewerId?: string | null;
}

/**
 * Opaque sender id for anonymous Kudos. Read surfaces should branch
 * on `sender.anonymous === true`, NOT on this literal string.
 */
export const ANONYMOUS_SENDER_ID = '<anonymous>';

function anonymousSender(displayName: string): UserSummary {
  return {
    id: ANONYMOUS_SENDER_ID,
    fullName: displayName,
    avatarUrl: null,
    department: null as Department | null,
    kudosReceivedCount: 0,
    starLevel: getStarLevel(0),
    anonymous: true,
  };
}

export function toKudosCard(
  row: KudosRowForCard,
  opts: ToKudosCardOpts,
): KudosCard {
  const sender: UserSummary = row.is_anonymous
    ? anonymousSender(row.anonymous_display_name ?? 'Anonymous')
    : opts.senderSummary;

  // viewerIsSender: false for anonymous Kudos so the UI can't reverse-
  // engineer the redaction by checking the heart-disable state on
  // viewer's own anonymous Kudos.
  const viewerIsSender = row.is_anonymous
    ? false
    : opts.viewerId !== null &&
      opts.viewerId !== undefined &&
      opts.viewerId === row.sender_id;

  return {
    id: row.id,
    sender,
    recipient: opts.recipientSummary,
    message: row.message,
    hashtags: opts.hashtags ?? [],
    images: opts.images ?? [],
    likeCount: row.like_count,
    createdAt: row.created_at,
    viewerHasLiked: opts.viewerHasLiked ?? false,
    viewerIsSender,
  };
}
