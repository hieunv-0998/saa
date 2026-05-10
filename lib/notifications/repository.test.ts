import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('server-only', () => ({}));

const fromMock = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({ from: fromMock })),
}));

import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  __test,
} from './repository';

beforeEach(() => {
  fromMock.mockReset();
});

describe('repository — cursor helpers', () => {
  it('encodeCursor returns "<created_at>_<id>"', () => {
    expect(
      __test.encodeCursor({ created_at: '2026-12-26T18:30:00.000Z', id: 42 }),
    ).toBe('2026-12-26T18:30:00.000Z_42');
  });

  it('decodeCursor parses "<created_at>_<id>" correctly', () => {
    expect(__test.decodeCursor('2026-12-26T18:30:00.000Z_42')).toEqual({
      createdAt: '2026-12-26T18:30:00.000Z',
      id: 42,
    });
  });

  it('decodeCursor rejects malformed strings', () => {
    expect(__test.decodeCursor('no-underscore')).toBeNull();
    expect(__test.decodeCursor('not-a-date_42')).toBeNull();
    expect(__test.decodeCursor('2026-12-26T18:30:00.000Z_abc')).toBeNull();
    expect(__test.decodeCursor('2026-12-26T18:30:00.000Z_-1')).toBeNull();
  });
});

describe('getUnreadCount', () => {
  it('returns the count from Supabase', async () => {
    const builder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      is: vi.fn().mockResolvedValue({ count: 7, error: null }),
    };
    fromMock.mockReturnValue(builder);

    await expect(getUnreadCount('user-1')).resolves.toBe(7);

    expect(fromMock).toHaveBeenCalledWith('notifications');
    expect(builder.select).toHaveBeenCalledWith('id', {
      count: 'exact',
      head: true,
    });
    expect(builder.eq).toHaveBeenCalledWith('user_id', 'user-1');
    expect(builder.is).toHaveBeenCalledWith('read_at', null);
  });

  it('returns 0 when Supabase reports an error', async () => {
    const builder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      is: vi.fn().mockResolvedValue({ count: null, error: { message: 'x' } }),
    };
    fromMock.mockReturnValue(builder);

    await expect(getUnreadCount('user-1')).resolves.toBe(0);
  });

  it('returns 0 when Supabase throws', async () => {
    fromMock.mockImplementation(() => {
      throw new Error('boom');
    });

    await expect(getUnreadCount('user-1')).resolves.toBe(0);
  });
});

describe('listNotifications', () => {
  function makeBuilder(rows: unknown[], error: unknown = null) {
    const builder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      then(resolve: (v: unknown) => unknown) {
        // The repository awaits the builder directly. Make it thenable.
        return Promise.resolve({ data: rows, error }).then(resolve);
      },
    };
    return builder;
  }

  it('returns items + null nextCursor when result fits within limit', async () => {
    const rows = [
      { id: 3, user_id: 'u', created_at: '2026-01-03T00:00:00Z', type: 'system', title: 't3', body: null, link_url: null, read_at: null },
      { id: 2, user_id: 'u', created_at: '2026-01-02T00:00:00Z', type: 'system', title: 't2', body: null, link_url: null, read_at: null },
    ];
    fromMock.mockReturnValue(makeBuilder(rows));

    const result = await listNotifications('u', { limit: 20 });
    expect(result.items).toHaveLength(2);
    expect(result.nextCursor).toBeNull();
  });

  it('produces a nextCursor when there are more rows than the limit', async () => {
    const rows = [
      { id: 3, user_id: 'u', created_at: '2026-01-03T00:00:00Z', type: 'system', title: 't3', body: null, link_url: null, read_at: null },
      { id: 2, user_id: 'u', created_at: '2026-01-02T00:00:00Z', type: 'system', title: 't2', body: null, link_url: null, read_at: null },
      // limit=1 → builder returns 2 rows; first is the page, second triggers nextCursor
    ];
    fromMock.mockReturnValue(makeBuilder(rows));

    const result = await listNotifications('u', { limit: 1 });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe(3);
    expect(result.nextCursor).toBe('2026-01-03T00:00:00Z_3');
  });

  it('clamps limit to [1, 100]', async () => {
    const builder = makeBuilder([]);
    fromMock.mockReturnValue(builder);

    await listNotifications('u', { limit: 0 });
    expect(builder.limit).toHaveBeenCalledWith(2); // safeLimit=1 + 1

    builder.limit.mockClear();
    await listNotifications('u', { limit: 1000 });
    expect(builder.limit).toHaveBeenCalledWith(101); // safeLimit=100 + 1
  });

  it('returns empty result on error', async () => {
    fromMock.mockReturnValue(makeBuilder([], { message: 'x' }));

    const result = await listNotifications('u');
    expect(result).toEqual({ items: [], nextCursor: null });
  });

  it('returns empty result when Supabase throws', async () => {
    fromMock.mockImplementation(() => {
      throw new Error('boom');
    });

    const result = await listNotifications('u');
    expect(result).toEqual({ items: [], nextCursor: null });
  });
});

describe('markAllNotificationsRead', () => {
  it('updates read_at on unread rows for the user', async () => {
    const builder = {
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      is: vi.fn().mockResolvedValue({ error: null }),
    };
    fromMock.mockReturnValue(builder);

    await markAllNotificationsRead('user-1');

    expect(fromMock).toHaveBeenCalledWith('notifications');
    expect(builder.update).toHaveBeenCalledWith(
      expect.objectContaining({ read_at: expect.any(String) }),
    );
    expect(builder.eq).toHaveBeenCalledWith('user_id', 'user-1');
    expect(builder.is).toHaveBeenCalledWith('read_at', null);
  });

  it('swallows errors silently', async () => {
    fromMock.mockImplementation(() => {
      throw new Error('boom');
    });

    await expect(markAllNotificationsRead('user-1')).resolves.toBeUndefined();
  });
});
