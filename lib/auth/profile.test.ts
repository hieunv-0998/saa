import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('server-only', () => ({}));

const queryBuilder = {
  select: vi.fn(() => queryBuilder),
  eq: vi.fn(() => queryBuilder),
  maybeSingle: vi.fn(),
};
const supabase = {
  from: vi.fn(() => queryBuilder),
};

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => supabase),
}));

import { getProfileRole } from './profile';

beforeEach(() => {
  queryBuilder.select.mockClear();
  queryBuilder.eq.mockClear();
  queryBuilder.maybeSingle.mockReset();
  supabase.from.mockClear();
});

describe('getProfileRole', () => {
  it('returns "admin" when the row has role=admin', async () => {
    queryBuilder.maybeSingle.mockResolvedValue({
      data: { role: 'admin' },
      error: null,
    });

    await expect(getProfileRole('user-123')).resolves.toBe('admin');

    expect(supabase.from).toHaveBeenCalledWith('profiles');
    expect(queryBuilder.select).toHaveBeenCalledWith('role');
    expect(queryBuilder.eq).toHaveBeenCalledWith('id', 'user-123');
  });

  it('returns "regular" when the row has role=regular', async () => {
    queryBuilder.maybeSingle.mockResolvedValue({
      data: { role: 'regular' },
      error: null,
    });

    await expect(getProfileRole('u')).resolves.toBe('regular');
  });

  it('returns "regular" when the row is missing (no profile yet)', async () => {
    queryBuilder.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    await expect(getProfileRole('u')).resolves.toBe('regular');
  });

  it('returns "regular" on Supabase query error (table missing, etc.)', async () => {
    queryBuilder.maybeSingle.mockResolvedValue({
      data: null,
      error: { message: 'relation does not exist' },
    });

    await expect(getProfileRole('u')).resolves.toBe('regular');
  });

  it('returns "regular" on thrown error (network down)', async () => {
    queryBuilder.maybeSingle.mockRejectedValue(new Error('boom'));

    await expect(getProfileRole('u')).resolves.toBe('regular');
  });

  it('coerces unexpected role values to "regular"', async () => {
    queryBuilder.maybeSingle.mockResolvedValue({
      data: { role: 'superadmin' },
      error: null,
    });

    await expect(getProfileRole('u')).resolves.toBe('regular');
  });
});
