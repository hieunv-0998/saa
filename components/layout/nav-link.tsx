'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

// NavLink (per FR-008 active state + active-link click → scroll to top)
// Match rule: path-prefix on `pathname`, ignoring query + hash.

interface NavLinkProps {
  href: string;
  children: ReactNode;
  variant?: 'header' | 'footer';
}

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLink({ href, children, variant = 'header' }: NavLinkProps) {
  const pathname = usePathname() ?? '/';
  const active = isActive(pathname, href);

  const onClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (active) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const baseClasses =
    'inline-flex items-center px-4 py-4 text-base/6 font-bold tracking-[0.15px] transition-colors duration-150 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

  const headerActive =
    'border-b border-[var(--color-primary)] text-[var(--color-primary)]';
  const headerIdle =
    'rounded text-[var(--color-text-on-dark)] hover:bg-[var(--color-button-secondary-bg)]';

  const footerActive =
    'rounded bg-[var(--color-button-secondary-bg)] text-[var(--color-text-on-dark)]';
  const footerIdle =
    'rounded text-[var(--color-text-on-dark)] hover:bg-[var(--color-button-secondary-bg)]';

  const variantClasses =
    variant === 'header'
      ? active
        ? headerActive
        : headerIdle
      : active
        ? footerActive
        : footerIdle;

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      className={`${baseClasses} ${variantClasses}`}
    >
      {children}
    </Link>
  );
}
