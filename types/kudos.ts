/**
 * Shared frontend types for the Sun* Kudos Live board.
 *
 * NOTE: these types are hand-authored to match the schema in
 * `supabase/migrations/<timestamp>_kudos_board.sql`. Once the migration is
 * applied and `supabase gen types typescript --local > types/database.types.ts`
 * is rerun, the per-row types should be derived from the generated
 * `Database['public']['Tables'][…]` instead of duplicated here.
 */

import type { StarLevel } from '@/lib/kudos/star-levels';

// ---------------------------------------------------------------------------
// Reference entities
// ---------------------------------------------------------------------------

export interface Department {
  id: string;
  name: string;
  slug: string;
  displayOrder: number;
}

export interface Hashtag {
  id: string;
  name: string;
  slug: string;
}

export interface SpecialDay {
  id: string;
  startsAt: string;
  endsAt: string;
  likeCreditAmount: 1 | 2;
  note?: string | null;
}

// ---------------------------------------------------------------------------
// User-facing shapes (joins onto auth.users via profiles)
// ---------------------------------------------------------------------------

export interface UserSummary {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  department: Department | null;
  /** Cached count used to derive `starLevel`. */
  kudosReceivedCount: number;
  starLevel: StarLevel;
  /**
   * True iff this is the redacted form of an anonymous Kudos sender
   * (spec US6 / FR-018). When `true`, `id` is an opaque placeholder
   * (e.g. `<anonymous>`), `fullName` carries the
   * `anonymous_display_name` the sender provided, and `avatarUrl` /
   * `department` are nulled.
   *
   * Read surfaces (Live board feed, Highlight, Spotlight, leaderboard,
   * notification, copy-link landing) MUST branch on this flag instead
   * of `id === '<anonymous>'` — the placeholder string is an
   * implementation detail.
   */
  anonymous?: boolean;
}

// ---------------------------------------------------------------------------
// Kudos card payload
// ---------------------------------------------------------------------------

export interface KudosImage {
  id: string;
  /** Path within the `kudos-images` Supabase Storage bucket. */
  storagePath: string;
  /** Public URL — populated by the service layer via `createSignedUrl`. */
  url: string;
  position: number;
}

export interface KudosCard {
  id: string;
  sender: UserSummary;
  recipient: UserSummary;
  message: string;
  hashtags: Hashtag[];
  images: KudosImage[];
  likeCount: number;
  createdAt: string;
  /** True iff the current viewer has liked this Kudos (server-resolved). */
  viewerHasLiked: boolean;
  /** True iff the current viewer is the sender (heart disabled in UI). */
  viewerIsSender: boolean;
}

// ---------------------------------------------------------------------------
// Lists + paged responses (API shapes)
// ---------------------------------------------------------------------------

export interface PaginatedKudos {
  items: KudosCard[];
  /** Page size requested for this batch (server may cap). */
  limit: number;
  /**
   * Opaque cursor for the NEXT batch — pass it back as `cursor` on the
   * subsequent GET /api/kudos call. `null` means the feed is exhausted
   * (no more rows after the last item in `items`).
   *
   * The token is server-allocated and opaque to the client: do not
   * parse, sort, or compare it. The current implementation encodes the
   * next start position in the underlying ordered stream.
   */
  nextCursor: string | null;
}

export interface SpotlightNode {
  userId: string;
  name: string;
  /** Pre-computed canvas coordinates (server-allocated for deterministic layout). */
  x: number;
  y: number;
  /** Visual emphasis variant chosen by the server (e.g. by Kudos-received count). */
  variant: 'sm' | 'md' | 'lg';
}

export interface SpotlightBoard {
  totalKudos: number;
  nodes: SpotlightNode[];
}

export interface ActivityRow {
  id: string;
  kudosId: string;
  recipientName: string;
  occurredAt: string;
}

/**
 * Lazy detail payload for a Spotlight node — fetched on hover via
 * GET /api/users/:id/spotlight-detail (TR-004 eager vs lazy split).
 */
export interface UserSpotlightDetail {
  user: UserSummary;
  latestKudos: {
    id: string;
    senderName: string;
    message: string;
    /** ISO timestamp when the latest Kudos was received. */
    receivedAt: string;
  } | null;
}

export interface MyStats {
  kudosReceived: number;
  kudosSent: number;
  heartsReceived: number;
  secretBoxesOpened: number;
  secretBoxesUnopened: number;
}

export interface LeaderboardEntry {
  user: UserSummary;
  /** "Gifted at" / "Promoted at" — interpreted by the consumer. */
  occurredAt: string;
  description: string;
}

// ---------------------------------------------------------------------------
// Filter / pagination params (mirrored on the client + server)
// ---------------------------------------------------------------------------

export interface KudosFilter {
  hashtagId?: string | null;
  departmentId?: string | null;
}

export interface KudosPageParams extends KudosFilter {
  /** Opaque cursor returned by the previous batch (`nextCursor`), or
   *  `null` to fetch the first batch. */
  cursor: string | null;
  limit: number;
}

// ---------------------------------------------------------------------------
// Mutation responses
// ---------------------------------------------------------------------------

export interface ToggleLikeResult {
  liked: boolean;
  likeCount: number;
  /** The credit_amount applied (1 normal, 2 special-day) — needed for refund. */
  creditAmount: 1 | 2;
}

export interface SecretBoxOpened {
  id: string;
  rewardPayload: Record<string, unknown>;
  openedAt: string;
}
