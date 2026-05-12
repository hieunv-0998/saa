import type { NextRequest } from 'next/server';
import { getGiftLeaderboard } from '@/lib/kudos/queries';
import { respond } from '@/lib/api/respond';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

export async function GET(req: NextRequest) {
  const limitParam = req.nextUrl.searchParams.get('limit');
  let limit = DEFAULT_LIMIT;
  if (limitParam) {
    const parsed = Number.parseInt(limitParam, 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= MAX_LIMIT) {
      limit = parsed;
    }
  }
  try {
    const items = await getGiftLeaderboard({ limit });
    return respond.ok({ items });
  } catch (error) {
    console.error('[GET /api/kudos/leaderboard/gifts] failed', error);
    return respond.error('leaderboard_failed', 'Failed to load leaderboard.', 500);
  }
}
