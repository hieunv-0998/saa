import type { NextRequest } from 'next/server';
import { getActivityTicker } from '@/lib/kudos/queries';
import { respond } from '@/lib/api/respond';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('limit');
  let limit = DEFAULT_LIMIT;
  if (raw) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= MAX_LIMIT) {
      limit = parsed;
    }
  }
  try {
    const items = await getActivityTicker({ limit });
    return respond.ok({ items });
  } catch (error) {
    console.error('[GET /api/kudos/activity] failed', error);
    return respond.error('activity_failed', 'Failed to load activity.', 500);
  }
}
