import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { useTranslations } from 'next-intl';
import type { LeaderboardEntry } from '@/types/kudos';

interface LeaderboardProps {
  title: string;
  entries: readonly LeaderboardEntry[];
  /** When true (default), shows the localised "no data" empty state if entries is empty. */
  showEmptyState?: boolean;
}

/**
 * `D.3_10 SUNNER nhận quà` — list of up to 10 Sunners with avatar, name,
 * and a small description (e.g. "Just opened a Mystery Box"). Each row
 * is a `<Link>` to that user's profile.
 */
export function Leaderboard({
  title,
  entries,
  showEmptyState = true,
}: LeaderboardProps) {
  const t = useTranslations('kudosBoard.leaderboards');

  return (
    <section
      aria-labelledby={`leaderboard-${title.replace(/\s+/g, '-').toLowerCase()}`}
      className="flex flex-col gap-3"
    >
      <h3
        id={`leaderboard-${title.replace(/\s+/g, '-').toLowerCase()}`}
        className="text-xs font-bold uppercase tracking-wide text-[var(--color-primary)]"
      >
        {title}
      </h3>
      {entries.length === 0 ? (
        showEmptyState ? (
          <p
            className="rounded border border-dashed border-[var(--color-divider)] p-4 text-center text-sm text-[var(--color-text-on-dark)]/70"
            data-testid="leaderboard-empty"
          >
            {t('empty')}
          </p>
        ) : null
      ) : (
        <ul className="flex max-h-[360px] flex-col gap-2 overflow-y-auto">
          {entries.map((entry, i) => (
            <li key={entry.user.id}>
              <Link
                href={`/users/${entry.user.id}`}
                className="group flex items-center gap-3 rounded p-2 hover:bg-[var(--color-button-secondary-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                <span
                  aria-hidden="true"
                  className="w-6 text-right text-sm font-bold text-[var(--color-primary)] tabular-nums"
                >
                  #{i + 1}
                </span>
                <Avatar
                  src={entry.user.avatarUrl}
                  name={entry.user.fullName}
                  size="sm"
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-bold text-[var(--color-text-on-dark)] group-hover:underline">
                    {entry.user.fullName}
                  </span>
                  <span className="truncate text-xs text-[var(--color-text-on-dark)]/70">
                    {entry.description}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
