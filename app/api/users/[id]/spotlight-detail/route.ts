import { getUserSpotlightDetail } from '@/lib/kudos/queries';
import { respond } from '@/lib/api/respond';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, { params }: RouteParams) {
  const { id } = await params;
  if (!id || typeof id !== 'string') {
    return respond.error('invalid_user_id', 'Missing user id.', 400);
  }
  try {
    const detail = await getUserSpotlightDetail({ userId: id });
    return respond.ok(detail);
  } catch (error) {
    console.error(`[GET /api/users/${id}/spotlight-detail] failed`, error);
    return respond.error(
      'spotlight_detail_failed',
      'Failed to load Spotlight detail.',
      500,
    );
  }
}
