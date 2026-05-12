import { getHashtags } from '@/lib/kudos/queries';
import { respond } from '@/lib/api/respond';

export async function GET() {
  try {
    const items = await getHashtags();
    return respond.ok({ items });
  } catch (error) {
    console.error('[GET /api/hashtags] failed', error);
    return respond.error('hashtags_failed', 'Failed to load hashtags.', 500);
  }
}
