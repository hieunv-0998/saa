'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

// Notification panel — popover anchored under the bell. Fetches
// /api/notifications on mount; renders loading / empty / error / list
// states. "Load more" pages with cursor (per plan Q20).
//
// Styling: dark dropdown surface (similar to AccountMenu) with a header
// row, the list, and a paginate button.

interface NotificationItem {
  id: number;
  type: 'award_announcement' | 'kudos_received' | 'system';
  title: string;
  body: string | null;
  link_url: string | null;
  read_at: string | null;
  created_at: string;
}

interface ListResult {
  items: NotificationItem[];
  nextCursor: string | null;
}

interface NotificationPanelProps {
  onMarkedRead?: () => void;
}

export function NotificationPanel({ onMarkedRead }: NotificationPanelProps) {
  const t = useTranslations('notifications');
  const tBell = useTranslations('header.bell');
  const [state, setState] = useState<{
    status: 'loading' | 'ready' | 'error';
    items: NotificationItem[];
    nextCursor: string | null;
  }>({ status: 'loading', items: [], nextCursor: null });

  const load = useCallback(
    async (cursor: string | null) => {
      try {
        const url = new URL('/api/notifications', window.location.origin);
        if (cursor) url.searchParams.set('cursor', cursor);
        const res = await fetch(url.toString());
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json: ListResult = await res.json();
        setState((prev) => ({
          status: 'ready',
          items: cursor ? [...prev.items, ...json.items] : json.items,
          nextCursor: json.nextCursor,
        }));
      } catch (err) {
        console.error('[NotificationPanel] fetch failed:', err);
        setState((prev) => ({
          status: 'error',
          items: prev.items,
          nextCursor: prev.nextCursor,
        }));
      }
    },
    [],
  );

  useEffect(() => {
    // load() is async — its setState happens inside a .then() after the
    // network round-trip, NOT synchronously in this effect's body. The
    // lint rule is conservative and can't statically prove that, so
    // suppress for this canonical "subscribe to external system" pattern.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(null);
    onMarkedRead?.();
  }, [load, onMarkedRead]);

  return (
    <div
      role="menu"
      aria-label={tBell('label')}
      className="
        absolute right-0 top-[calc(100%+8px)] z-40
        max-h-[480px] w-[360px] overflow-y-auto rounded-lg
        border border-[var(--color-border)]
        bg-[var(--color-container,#101417)]
        py-2 shadow-lg
      "
    >
      <header className="border-b border-[var(--color-divider)] px-4 py-2 text-base font-bold text-[var(--color-text-on-dark)]">
        {tBell('label')}
      </header>

      {state.status === 'loading' && state.items.length === 0 && (
        <p className="px-4 py-6 text-center text-sm text-[var(--color-text-secondary,#999)]">
          {t('loading')}
        </p>
      )}

      {state.status === 'error' && state.items.length === 0 && (
        <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
          <p className="text-sm text-[var(--color-text-secondary,#999)]">
            {t('errorTitle')}
          </p>
          <button
            type="button"
            onClick={() => load(null)}
            className="
              text-sm font-medium text-[var(--color-primary)]
              hover:underline
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-[var(--color-primary)]
            "
          >
            {t('retry')}
          </button>
        </div>
      )}

      {state.status === 'ready' && state.items.length === 0 && (
        <p className="px-4 py-6 text-center text-sm text-[var(--color-text-secondary,#999)]">
          {t('empty')}
        </p>
      )}

      {state.items.length > 0 && (
        <ul role="none" className="divide-y divide-[var(--color-divider)]">
          {state.items.map((item) => (
            <li role="none" key={item.id}>
              <NotificationRow item={item} />
            </li>
          ))}
        </ul>
      )}

      {state.nextCursor && (
        <div className="px-4 py-2 text-center">
          <button
            type="button"
            onClick={() => load(state.nextCursor)}
            className="
              text-sm font-medium text-[var(--color-primary)]
              hover:underline
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-[var(--color-primary)]
            "
          >
            {t('loadMore')}
          </button>
        </div>
      )}
    </div>
  );
}

function NotificationRow({ item }: { item: NotificationItem }) {
  const isUnread = item.read_at === null;
  const baseClass =
    'block px-4 py-3 text-sm hover:bg-[var(--color-button-secondary-bg)]';
  const titleClass = isUnread
    ? 'font-bold text-[var(--color-text-on-dark)]'
    : 'text-[var(--color-text-on-dark)]';

  const content = (
    <>
      <p className={titleClass}>{item.title}</p>
      {item.body && (
        <p className="mt-1 text-xs text-[var(--color-text-secondary,#999)] line-clamp-2">
          {item.body}
        </p>
      )}
    </>
  );

  if (item.link_url) {
    return (
      <Link href={item.link_url} role="menuitem" className={baseClass}>
        {content}
      </Link>
    );
  }
  return (
    <div role="menuitem" className={baseClass}>
      {content}
    </div>
  );
}
