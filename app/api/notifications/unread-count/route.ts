import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUnreadCount } from '@/lib/notifications/repository';

// GET /api/notifications/unread-count — { unreadCount: number } for the
// authed user. Drives the bell badge after page load (the initial value
// is server-prefetched in app/page.tsx, but this endpoint exists so the
// client can refresh after marking notifications read or via Realtime
// triggers later).
export async function GET() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  }

  const unreadCount = await getUnreadCount(userData.user.id);
  return NextResponse.json({ unreadCount });
}
