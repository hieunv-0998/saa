import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { KudosCardActions } from './kudos-card-actions';
import { formatKudosTimestamp } from '@/lib/kudos/format';
import type { KudosCard as KudosCardData, UserSummary } from '@/types/kudos';

interface HighlightCardProps {
  kudos: KudosCardData;
  /** When true, the card renders centred + emphasised (active slide). */
  isActive?: boolean;
}

const MAX_HASHTAGS_VISIBLE = 5;
const HIGHLIGHT_LINE_CLAMP = 3;

function MiniUser({ user }: { user: UserSummary }) {
  return (
    <Link
      href={`/users/${user.id}`}
      className="group inline-flex items-center gap-2 rounded p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
    >
      <Avatar src={user.avatarUrl} name={user.fullName} size="sm" />
      <span className="flex flex-col text-left">
        <span className="text-xs font-bold text-[var(--color-kudos-card-fg)] group-hover:underline">
          {user.fullName}
        </span>
        <span className="text-[10px] text-[var(--color-kudos-card-muted)]">
          {user.department?.name ?? '—'}
        </span>
      </span>
      {user.starLevel > 0 ? (
        <Badge variant="star" aria-label={`${user.starLevel} star tier`}>
          {'★'.repeat(user.starLevel)}
        </Badge>
      ) : null}
    </Link>
  );
}

/**
 * `B.3_KUDO - Highlight` — compact variant of the All Kudos card used
 * inside the Highlight carousel. Three-line content clamp (vs 5 on the
 * full card), reduced padding, and a `Xem chi tiết` link in the action
 * bar. Inactive flanking slides receive `aria-hidden="true"` and a
 * faded visual treatment so the active slide visually dominates.
 */
export function HighlightCard({ kudos, isActive = true }: HighlightCardProps) {
  const tCard = useTranslations('kudosBoard.card');
  const visibleHashtags = kudos.hashtags.slice(0, MAX_HASHTAGS_VISIBLE);
  const overflowCount = kudos.hashtags.length - visibleHashtags.length;

  return (
    <article
      aria-hidden={isActive ? undefined : 'true'}
      aria-label={`Highlight Kudos from ${kudos.sender.fullName} to ${kudos.recipient.fullName}`}
      className={[
        'flex flex-col gap-3 rounded-[var(--radius-kudos-card,16px)] bg-[var(--color-kudos-card)] p-5 text-[var(--color-kudos-card-fg)] shadow-[0_4px_12px_rgba(0,0,0,0.18)] transition-opacity duration-200 ease-in-out',
        isActive ? 'opacity-100 scale-100' : 'opacity-50 scale-95 pointer-events-none',
      ].join(' ')}
    >
      <header className="flex items-center justify-between gap-2">
        <MiniUser user={kudos.sender} />
        <Image
          src="/assets/sun-kudos/icons/send.svg"
          alt=""
          width={20}
          height={20}
          className="opacity-70"
        />
        <MiniUser user={kudos.recipient} />
      </header>

      <time
        dateTime={kudos.createdAt}
        className="text-[10px] uppercase tracking-wide text-[var(--color-kudos-card-muted)]"
      >
        {formatKudosTimestamp(kudos.createdAt)}
      </time>

      <Link
        href={`/sun-kudos/${kudos.id}`}
        className="block rounded text-[var(--color-kudos-card-fg)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        aria-label={tCard('viewDetails')}
      >
        <p
          className="text-sm leading-relaxed"
          style={{
            display: '-webkit-box',
            WebkitLineClamp: HIGHLIGHT_LINE_CLAMP,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {kudos.message}
        </p>
      </Link>

      {visibleHashtags.length > 0 ? (
        <ul className="flex flex-wrap gap-1">
          {visibleHashtags.map((tag) => (
            <li key={tag.id}>
              <Link
                href={`/sun-kudos?hashtag=${encodeURIComponent(tag.id)}`}
                className="inline-flex"
              >
                <Badge variant="hashtag">{tag.name}</Badge>
              </Link>
            </li>
          ))}
          {overflowCount > 0 ? (
            <li
              aria-hidden="true"
              className="self-center text-xs text-[var(--color-kudos-card-muted)]"
            >
              …
            </li>
          ) : null}
        </ul>
      ) : null}

      <div className="flex items-center justify-between gap-2 pt-1">
        <KudosCardActions kudos={kudos} className="flex-1 border-t-0 pt-0" />
        <Link
          href={`/sun-kudos/${kudos.id}`}
          className="rounded px-3 py-1 text-xs font-bold text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          {tCard('viewDetails')}
        </Link>
      </div>
    </article>
  );
}
