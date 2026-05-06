import { z } from 'zod';

export const loginCallbackSchema = z.object({
  code: z.string().min(1).optional(),
  error: z.string().min(1).optional(),
  error_description: z.string().optional(),
  next: z.string().optional(),
});

export type LoginCallbackParams = z.infer<typeof loginCallbackSchema>;

export const ERROR_CODES = [
  'access_denied',
  'invalid_oauth',
  'domain_not_allowed',
  'server_error',
  'network_error',
  'unknown_error',
] as const;

export type LoginErrorCode = (typeof ERROR_CODES)[number];

export function normalizeErrorCode(raw: unknown): LoginErrorCode | null {
  if (typeof raw !== 'string') return null;
  if (raw === 'access_denied') return 'access_denied';
  return (ERROR_CODES as readonly string[]).includes(raw)
    ? (raw as LoginErrorCode)
    : 'unknown_error';
}
