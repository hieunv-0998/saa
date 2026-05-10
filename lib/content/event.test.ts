import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const ENV_KEY = 'NEXT_PUBLIC_EVENT_STARTS_AT';

async function loadModule() {
  // Re-import on every call so process.env changes take effect.
  vi.resetModules();
  return await import('./event');
}

describe('lib/content/event.ts', () => {
  const original = process.env[ENV_KEY];

  beforeEach(() => {
    delete process.env[ENV_KEY];
  });

  afterEach(() => {
    if (original === undefined) delete process.env[ENV_KEY];
    else process.env[ENV_KEY] = original;
  });

  it('returns null startsAt when the env var is missing', async () => {
    const { getEventConfig } = await loadModule();
    const cfg = getEventConfig();
    expect(cfg.startsAt).toBeNull();
    expect(cfg.dateValue).toBeNull();
  });

  it('parses a valid ISO-8601 string with timezone offset', async () => {
    process.env[ENV_KEY] = '2026-12-26T18:30:00+07:00';
    const { getEventConfig } = await loadModule();
    const cfg = getEventConfig();
    expect(cfg.startsAt).toBeInstanceOf(Date);
    // 2026-12-26 18:30 Asia/Bangkok is 11:30 UTC.
    expect(cfg.startsAt?.toISOString()).toBe('2026-12-26T11:30:00.000Z');
  });

  it('formats dateValue as dd/MM/yyyy in local time', async () => {
    process.env[ENV_KEY] = '2026-12-26T18:30:00+07:00';
    const { getEventConfig } = await loadModule();
    const cfg = getEventConfig();
    expect(cfg.dateValue).toBe('26/12/2026');
  });

  it('zero-pads single-digit days and months', async () => {
    process.env[ENV_KEY] = '2026-01-05T00:00:00Z';
    const { getEventConfig } = await loadModule();
    const cfg = getEventConfig();
    expect(cfg.dateValue).toBe('05/01/2026');
  });

  it('returns null startsAt for malformed ISO strings', async () => {
    process.env[ENV_KEY] = 'not-a-date';
    const { getEventConfig } = await loadModule();
    const cfg = getEventConfig();
    expect(cfg.startsAt).toBeNull();
    expect(cfg.dateValue).toBeNull();
  });

  it('returns null startsAt for ISO strings without timezone offset', async () => {
    // The Zod schema requires `offset: true`.
    process.env[ENV_KEY] = '2026-12-26T18:30:00';
    const { getEventConfig } = await loadModule();
    const cfg = getEventConfig();
    expect(cfg.startsAt).toBeNull();
  });

  it('exposes the i18n keys callers will use to render labels', async () => {
    const { getEventConfig } = await loadModule();
    const cfg = getEventConfig();
    expect(cfg.dateLabelKey).toBe('event.timeLabel');
    expect(cfg.venueLabelKey).toBe('event.venueLabel');
    expect(cfg.venueValueKey).toBe('event.venue');
    expect(cfg.liveStreamKey).toBe('event.liveStreamNote');
  });
});
