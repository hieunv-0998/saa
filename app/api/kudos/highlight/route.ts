import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getHighlight } from '@/lib/kudos/queries';
import { filterParamsSchema } from '@/lib/kudos/validation';
import { respond } from '@/lib/api/respond';

const HIGHLIGHT_LIMIT = 5;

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

  let viewerId: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    viewerId = data.user?.id ?? null;
  } catch {
    // viewerId stays null
  }

  try {
    const items = await getHighlight({
      hashtagId: filter.data.hashtag ?? null,
      departmentId: filter.data.department ?? null,
      viewerId,
      limit: HIGHLIGHT_LIMIT,
    });
    return respond.ok({ items });
  } catch (error) {
    console.error('[GET /api/kudos/highlight] failed', error);
    return respond.error(
      'highlight_failed',
      'Failed to load Highlight Kudos.',
      500,
    );
  }
}
