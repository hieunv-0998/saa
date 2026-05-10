import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { listNotifications } from '@/lib/notifications/repository';

// GET /api/notifications — cursor-paginated list for the authed user.
//
// Query params:
//   • cursor (optional) — opaque "${created_at}_${id}" string from a prior
//     response's `nextCursor`.
//   • limit  (optional) — 1..100, default 20.
//
// Response: { items: Notification[], nextCursor: string | null }
// 401 when unauthenticated. RLS enforces per-user scoping at the DB layer.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  }

  const url = new URL(request.url);
  const cursor = url.searchParams.get('cursor') ?? undefined;
  const limitParam = url.searchParams.get('limit');
  const limit = limitParam ? Number.parseInt(limitParam, 10) : undefined;

  const result = await listNotifications(userData.user.id, { cursor, limit });
  return NextResponse.json(result);
}
