import type { NextRequest } from 'next/server';
import { getSpotlight } from '@/lib/kudos/queries';
import { filterParamsSchema } from '@/lib/kudos/validation';
import { respond } from '@/lib/api/respond';

const SPOTLIGHT_LIMIT = 500;

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const filter = filterParamsSchema.safeParse({
    hashtag: params.get('hashtag') ?? undefined,
    department: params.get('department') ?? undefined,
  });
  if (!filter.success) {
    return respond.error(
      'invalid_filter',
      filter.error.issues.map((i) => i.message).join('; '),
      400,
    );
  }
  try {
    const board = await getSpotlight({
      hashtagId: filter.data.hashtag ?? null,
      departmentId: filter.data.department ?? null,
      limit: SPOTLIGHT_LIMIT,
    });
    return respond.ok(board);
  } catch (error) {
    console.error('[GET /api/kudos/spotlight] failed', error);
    return respond.error('spotlight_failed', 'Failed to load Spotlight.', 500);
  }
}
