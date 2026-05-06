import { z } from 'zod';

export const SUPPORTED_LOCALES = ['vi', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'vi';

export const LOCALE_COOKIE_NAME = 'saa_locale';
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export const LOCALE_META: Record<
  Locale,
  { label: string; flagAsset: string }
> = {
  vi: { label: 'VN', flagAsset: '/assets/login/icons/flag-vn.svg' },
  en: { label: 'EN', flagAsset: '/assets/login/icons/flag-en.svg' },
};

export const localeSchema = z.enum(SUPPORTED_LOCALES);

export function isSupportedLocale(value: unknown): value is Locale {
  return localeSchema.safeParse(value).success;
}
