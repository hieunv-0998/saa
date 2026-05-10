import 'server-only';
import { createClient } from '@/lib/supabase/server';

// Notifications repository (Homepage US4).
// Wraps the Supabase queries so that route handlers + page.tsx call a
// stable shape regardless of the underlying schema state. Both functions
// tolerate missing rows / missing tables / transient errors and fall back
// to safe empty states (count=0, items=[]) — the bell badge stays at 0
// and the panel shows the "no notifications" copy from i18n.
//
// RLS scopes every read to the calling user via auth.uid(). The repository
// does NOT reach into auth.uid() itself; callers MUST be running under an
// authenticated Supabase session (Server Component / Route Handler with
// the SSR client). Mismatched user_id → empty results, by design.

export interface Notification {
  id: number;
  user_id: string;
  type: 'award_announcement' | 'kudos_received' | 'system';
  title: string;
  body: string | null;
  link_url: string | null;
  read_at: string | null;
  created_at: string;
}

export interface ListNotificationsOptions {
  cursor?: string;
  limit?: number;
}

export interface ListNotificationsResult {
  items: Notification[];
  nextCursor: string | null;
}

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// Cursor encodes the last seen row's (created_at, id) tuple as
// `<created_at>_<id>`. Anchored on a unique pair so repeated created_at
// values don't cause skipped rows.
function encodeCursor(row: Pick<Notification, 'created_at' | 'id'>): string {
  return `${row.created_at}_${row.id}`;
}

function decodeCursor(
  cursor: string,
): { createdAt: string; id: number } | null {
  const idx = cursor.lastIndexOf('_');
  if (idx === -1) return null;
  const createdAt = cursor.slice(0, idx);
  const id = Number(cursor.slice(idx + 1));
  if (Number.isNaN(id) || id <= 0) return null;
  if (Number.isNaN(Date.parse(createdAt))) return null;
  return { createdAt, id };
}

export async function getUnreadCount(userId: string): Promise<number> {
  try {
    const supabase = await createClient();
    const { count, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('read_at', null);

    if (error || count === null) return 0;
    return count;
  } catch (err) {
    console.error('[getUnreadCount] threw:', err);
    return 0;
  }
}

export async function listNotifications(
  userId: string,
  { cursor, limit = DEFAULT_LIMIT }: ListNotificationsOptions = {},
): Promise<ListNotificationsResult> {
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), MAX_LIMIT);

  try {
    const supabase = await createClient();
    let query = supabase
      .from('notifications')
      .select('id, user_id, type, title, body, link_url, read_at, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      // Fetch one extra row so we can tell if there's a next page.
      .limit(safeLimit + 1);

    if (cursor) {
      const decoded = decodeCursor(cursor);
      if (decoded) {
        // (created_at, id) < (cursor.createdAt, cursor.id) in DESC order =
        // "everything strictly older than the cursor row".
        query = query.or(
          `created_at.lt.${decoded.createdAt},and(created_at.eq.${decoded.createdAt},id.lt.${decoded.id})`,
        );
      }
    }

    const { data, error } = await query;
    if (error || !data) return { items: [], nextCursor: null };

    const hasMore = data.length > safeLimit;
    const items = (hasMore ? data.slice(0, safeLimit) : data) as Notification[];
    const nextCursor = hasMore ? encodeCursor(items[items.length - 1]) : null;
    return { items, nextCursor };
  } catch (err) {
    console.error('[listNotifications] threw:', err);
    return { items: [], nextCursor: null };
  }
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('read_at', null);
  } catch (err) {
    console.error('[markAllNotificationsRead] threw:', err);
  }
}

// Test seam — exposes cursor helpers for unit tests without re-importing
// the whole repository.
export const __test = { encodeCursor, decodeCursor };
