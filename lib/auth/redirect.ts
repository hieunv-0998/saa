import { z } from 'zod';
import { POST_LOGIN_DEFAULT_PATH } from './config';

const internalPathSchema = z
  .string()
  .min(1)
  .refine((v) => !/^\s|\s$/.test(v), 'leading/trailing whitespace')
  .refine((v) => v.startsWith('/'), 'must start with /')
  .refine((v) => !v.startsWith('//'), 'protocol-relative not allowed')
  .refine((v) => !v.includes('\\'), 'backslashes not allowed')
  .refine((v) => !/^\/[^/]*:/.test(v), 'scheme-like prefix not allowed');

/**
 * Validate a `?next=` redirect target. Accepts only same-origin internal
 * paths starting with `/`. Returns POST_LOGIN_DEFAULT_PATH on rejection.
 */
export function safeNextPath(input: unknown): string {
  if (typeof input !== 'string') return POST_LOGIN_DEFAULT_PATH;
  const result = internalPathSchema.safeParse(input);
  return result.success ? result.data : POST_LOGIN_DEFAULT_PATH;
}
