import { createClient } from '@/lib/supabase/server';
import { toggleLike } from '@/lib/kudos/mutations';
import { likeToggleParamsSchema } from '@/lib/kudos/validation';
import { respond } from '@/lib/api/respond';

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function resolveViewerId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

async function handle(
  context: RouteContext,
  action: 'like' | 'unlike',
) {
  const { id } = await context.params;
  const parsed = likeToggleParamsSchema.safeParse({ id });
  if (!parsed.success) {
    return respond.error('invalid_id', 'Invalid kudos id.', 400);
  }
  const viewerId = await resolveViewerId();
  if (!viewerId) {
    return respond.error('unauthorized', 'Authentication required.', 401);
  }
  try {
    const result = await toggleLike({
      kudosId: parsed.data.id,
      viewerId,
      action,
    });
    return respond.ok(result);
  } catch (error) {
    console.error(
      `[${action.toUpperCase()} /api/kudos/${parsed.data.id}/like] failed`,
      error,
    );
    return respond.error(
      'like_failed',
      action === 'like' ? 'Failed to like Kudos.' : 'Failed to unlike Kudos.',
      500,
    );
  }
}

export async function POST(_req: Request, context: RouteContext) {
  return handle(context, 'like');
}

export async function DELETE(_req: Request, context: RouteContext) {
  return handle(context, 'unlike');
}
