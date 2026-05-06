function parseDomains(raw: string | undefined): readonly string[] {
  if (!raw) return ['sun-asterisk.com'];
  return raw
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter((d) => d.length > 0);
}

export const ALLOWED_EMAIL_DOMAINS = parseDomains(
  process.env.ALLOWED_EMAIL_DOMAINS,
);

export const POST_LOGIN_DEFAULT_PATH = '/';

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const lowered = email.toLowerCase();
  return ALLOWED_EMAIL_DOMAINS.some((domain) =>
    lowered.endsWith(`@${domain}`),
  );
}
