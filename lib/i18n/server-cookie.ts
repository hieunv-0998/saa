import 'server-only';
import { cookies } from 'next/headers';
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  isSupportedLocale,
  type Locale,
} from './config';

/**
 * Read the active locale from the saa_locale cookie. Falls back to
 * DEFAULT_LOCALE if the cookie is missing or holds an unsupported value.
 *
 * Server-only — protected by the `import 'server-only'` directive.
 */
export async function getLocaleFromCookie(): Promise<Locale> {
  const cookieStore = await cookies();
  const value = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  return isSupportedLocale(value) ? value : DEFAULT_LOCALE;
}
