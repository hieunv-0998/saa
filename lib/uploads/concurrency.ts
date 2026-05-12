/**
 * Concurrency limiter (T039).
 *
 * Wraps async work in a `pLimit`-style queue so at most `n` jobs run
 * in parallel. The Viết Kudo modal uses this to cap parallel image
 * uploads at 3 (spec edge case 25e) — picking 5 files at once
 * triggers 5 `useUploadKudosImage.mutate(...)` calls, but only 3
 * issue their `fetch` round-trips simultaneously; the rest queue.
 *
 * **Why hand-rolled vs the `p-limit` npm package**: ~20 LOC against
 * zero dependencies. The package's surface is well-known but a tiny
 * server- and client-friendly helper here keeps the bundle slim.
 */

export interface ConcurrencyLimiter {
  /** Enqueue `task`; resolves when it (eventually) completes. */
  run<T>(task: () => Promise<T>): Promise<T>;
  /** Currently-running + queued jobs. */
  readonly size: number;
  /** Maximum parallel jobs. */
  readonly limit: number;
}

export function createConcurrencyLimiter(limit: number): ConcurrencyLimiter {
  if (limit < 1) {
    throw new Error(`concurrency limit must be >= 1, got ${limit}`);
  }

  let inFlight = 0;
  const queue: Array<() => void> = [];

  function next() {
    if (inFlight >= limit) return;
    const startNext = queue.shift();
    if (startNext) startNext();
  }

  return {
    limit,
    get size() {
      return inFlight + queue.length;
    },
    run<T>(task: () => Promise<T>): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        const start = () => {
          inFlight++;
          task()
            .then(resolve, reject)
            .finally(() => {
              inFlight--;
              next();
            });
        };
        if (inFlight < limit) {
          start();
        } else {
          queue.push(start);
        }
      });
    },
  };
}
