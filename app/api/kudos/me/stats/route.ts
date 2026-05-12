import { createClient } from '@/lib/supabase/server';
import { getMyStats } from '@/lib/kudos/queries';
import { respond } from '@/lib/api/respond';

export async function GET() {
  let viewerId: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    viewerId = data.user?.id ?? null;
  } catch {
    // fall through; mock body tolerates null viewerId
  }
  if (!viewerId) {
    return respond.error('unauthorized', 'Authentication required.', 401);
  }
  try {
    const stats = await getMyStats({ viewerId });
    return respond.ok(stats);
  } catch (error) {
    console.error('[GET /api/kudos/me/stats] failed', error);
    return respond.error('stats_failed', 'Failed to load stats.', 500);
  }
}
