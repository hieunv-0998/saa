import { AWARDS } from '@/lib/content/awards';

export const KNOWN_AWARD_SLUGS: readonly string[] = [...AWARDS]
  .sort((a, b) => a.displayOrder - b.displayOrder)
  .map((a) => a.slug);

const KNOWN_SET = new Set<string>(KNOWN_AWARD_SLUGS);

export function isKnownSlug(slug: string): boolean {
  if (typeof slug !== 'string' || slug.length === 0) return false;
  return KNOWN_SET.has(slug);
}
