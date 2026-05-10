// Pure path-prefix matcher for active-state navigation links (FR-008).
// Strips query and hash from the input URL before comparison so the rule
// works whether `usePathname()` is passed in (already path-only) or a full
// URL pulled off `window.location.href`.

export function stripPathOnly(input: string): string {
  if (!input) return '/';
  const idx = Math.min(
    ...['?', '#'].map((c) => {
      const i = input.indexOf(c);
      return i === -1 ? Infinity : i;
    }),
  );
  const path = idx === Infinity ? input : input.slice(0, idx);
  return path || '/';
}

export function isActive(currentPath: string, navHref: string): boolean {
  const path = stripPathOnly(currentPath);
  const href = stripPathOnly(navHref);
  if (href === '/') return path === '/';
  if (path === href) return true;
  return path.startsWith(`${href}/`);
}
