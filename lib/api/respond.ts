import { NextResponse } from 'next/server';

/**
 * Tiny response helper used by route handlers to keep error payloads
 * uniform and to strip internals from production (per constitution §IV
 * — "no stack-trace leakage"). Always returns `NextResponse.json` with
 * the same shape so the client can rely on `error.code`/`error.message`.
 */

export interface ApiErrorPayload {
  error: { code: string; message: string };
}

export function ok<T>(data: T, init?: ResponseInit): NextResponse<T> {
  return NextResponse.json(data, init);
}

export function error(
  code: string,
  message: string,
  status: number,
): NextResponse<ApiErrorPayload> {
  return NextResponse.json({ error: { code, message } }, { status });
}

export const respond = { ok, error };
