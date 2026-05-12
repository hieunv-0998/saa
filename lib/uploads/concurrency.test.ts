import { describe, expect, it } from 'vitest';
import { createConcurrencyLimiter } from './concurrency';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('createConcurrencyLimiter', () => {
  it('rejects limit < 1', () => {
    expect(() => createConcurrencyLimiter(0)).toThrow(/>= 1/);
    expect(() => createConcurrencyLimiter(-3)).toThrow(/>= 1/);
  });

  it('runs tasks serially when limit=1 (preserves submission order)', async () => {
    const limiter = createConcurrencyLimiter(1);
    const order: number[] = [];
    const tasks = [0, 1, 2, 3].map((i) =>
      limiter.run(async () => {
        await wait(5);
        order.push(i);
        return i;
      }),
    );
    const results = await Promise.all(tasks);
    expect(results).toEqual([0, 1, 2, 3]);
    expect(order).toEqual([0, 1, 2, 3]);
  });

  it('caps in-flight count at the limit (3-parallel from a 5-job submission)', async () => {
    const limiter = createConcurrencyLimiter(3);
    let active = 0;
    let peak = 0;
    const tasks = Array.from({ length: 5 }, () =>
      limiter.run(async () => {
        active++;
        peak = Math.max(peak, active);
        await wait(10);
        active--;
      }),
    );
    await Promise.all(tasks);
    expect(peak).toBeLessThanOrEqual(3);
    expect(peak).toBeGreaterThan(0);
  });

  it('drains the queue after each completion (no deadlock)', async () => {
    const limiter = createConcurrencyLimiter(2);
    const tasks = Array.from({ length: 10 }, (_, i) =>
      limiter.run(async () => {
        await wait(2);
        return i;
      }),
    );
    const results = await Promise.all(tasks);
    expect(results.sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('propagates errors without stalling subsequent tasks', async () => {
    const limiter = createConcurrencyLimiter(2);
    const ok = limiter.run(async () => 'a');
    const bad = limiter.run(async () => {
      throw new Error('boom');
    });
    const trailing = limiter.run(async () => 'b');
    await expect(ok).resolves.toBe('a');
    await expect(bad).rejects.toThrow('boom');
    await expect(trailing).resolves.toBe('b');
  });

  it('reports size accurately', async () => {
    const limiter = createConcurrencyLimiter(1);
    expect(limiter.size).toBe(0);
    const p1 = limiter.run(async () => {
      await wait(20);
    });
    const p2 = limiter.run(async () => {
      await wait(20);
    });
    expect(limiter.size).toBe(2);
    await Promise.all([p1, p2]);
    expect(limiter.size).toBe(0);
  });
});
