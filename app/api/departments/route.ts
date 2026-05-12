import { getDepartments } from '@/lib/kudos/queries';
import { respond } from '@/lib/api/respond';

export async function GET() {
  try {
    const items = await getDepartments();
    return respond.ok({ items });
  } catch (error) {
    console.error('[GET /api/departments] failed', error);
    return respond.error('departments_failed', 'Failed to load departments.', 500);
  }
}
