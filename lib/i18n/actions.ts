'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import {
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
  localeSchema,
  type Locale,
} from './config';

/**
 * Server Action that persists the active locale to the `saa_locale` cookie
 * and triggers a Server Component re-render at the layout level so the new
 * messages are picked up immediately.
 *
 * Client Components MUST call this action rather than writing the cookie
 * directly via `document.cookie` — that way Server Components see the
 * change on the next request and the `<html lang>` updates correctly.
 */
export async function setLocaleAction(code: Locale): Promise<void> {
  const parsed = localeSchema.parse(code);

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE_NAME, parsed, {
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: 'lax',
    path: '/',
  });

  revalidatePath('/', 'layout');
}
