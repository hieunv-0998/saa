import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { searchUsers } from '@/lib/users/search';
import { userSearchQuerySchema } from '@/lib/users/validation';
import { respond } from '@/lib/api/respond';

const SEARCH_LIMIT = 20;

export async function GET(req: NextRequest) {
  const parsed = userSearchQuerySchema.safeParse({
    q: req.nextUrl.searchParams.get('q') ?? '',
  });
  if (!parsed.success) {
    return respond.error(
      'invalid_query',
      parsed.error.issues.map((i) => i.message).join('; '),
      400,
    );
  }

  let viewerId: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    viewerId = data.user?.id ?? null;
  } catch {
    // Supabase unreachable — fall through with viewerId = null.
  }

  try {
    const items = await searchUsers({
      q: parsed.data.q,
      viewerId,
      limit: SEARCH_LIMIT,
    });
    return respond.ok({ items });
  } catch (error) {
    console.error('[GET /api/users/search] failed', error);
    return respond.error('search_failed', 'Failed to search users.', 500);
  }
}
