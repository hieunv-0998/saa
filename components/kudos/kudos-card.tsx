import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { KudosCardActions } from './kudos-card-actions';
import { KudosCardImageStrip } from './kudos-card-image-strip';
import { formatKudosTimestamp } from '@/lib/kudos/format';
import type { KudosCard as KudosCardData, UserSummary } from '@/types/kudos';

interface KudosCardProps {
  kudos: KudosCardData;
}

const MAX_HASHTAGS_VISIBLE = 5;
const CONTENT_LINE_CLAMP = 5;

function UserInfo({ user }: { user: UserSummary }) {
  return (
    <Link
      href={`/users/${user.id}`}
      className="group inline-flex items-center gap-3 rounded p-1 transition-colors duration-150 ease-in-out hover:bg-[var(--color-button-secondary-bg)]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
    >
      <Avatar src={user.avatarUrl} name={user.fullName} size="md" />
      <span className="flex flex-col">
        <span className="text-sm font-bold text-[var(--color-kudos-card-fg)] group-hover:underline">
          {user.fullName}
        </span>
        <span className="text-xs text-[var(--color-kudos-card-muted)]">
          {user.department?.name ?? '—'}
        </span>
        {user.starLevel > 0 ? (
          <span className="mt-1 inline-flex">
            <Badge variant="star" aria-label={`${user.starLevel} star tier`}>
              {'★'.repeat(user.starLevel)}
            </Badge>
          </span>
        ) : null}
      </span>
    </Link>
  );
}

/**
 * `C.3_KUDO Post` card. Composes sender/recipient header, timestamp,
 * message body (5-line clamp), hashtag row (5 max + …), optional image
 * strip, and the actions bar. Card body and "Xem chi tiết" navigate to
 * the Kudos detail route `/sun-kudos/<id>`; sender/recipient avatars
 * and names route to `/users/<id>` (US6 / US7).
 */
export function KudosCard({ kudos }: KudosCardProps) {
  const tCard = useTranslations('kudosBoard.card');
  const visibleHashtags = kudos.hashtags.slice(0, MAX_HASHTAGS_VISIBLE);
  const overflowCount = kudos.hashtags.length - visibleHashtags.length;

  return (
    <article
      aria-label={`Kudos from ${kudos.sender.fullName} to ${kudos.recipient.fullName}`}
      className="flex flex-col gap-4 rounded-[var(--radius-kudos-card,16px)] bg-[var(--color-kudos-card)] p-6 text-[var(--color-kudos-card-fg)] shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
    >
      <header className="flex items-start justify-between gap-3">
        <UserInfo user={kudos.sender} />
        <div className="self-center pt-2" aria-hidden="true">
          <Image
            src="/assets/sun-kudos/icons/send.svg"
            alt=""
            width={32}
            height={32}
          />
        </div>
        <UserInfo user={kudos.recipient} />
      </header>

      <time
        dateTime={kudos.createdAt}
        className="text-xs uppercase tracking-wide text-[var(--color-kudos-card-muted)]"
      >
        {formatKudosTimestamp(kudos.createdAt)}
      </time>

      <Link
        href={`/sun-kudos/${kudos.id}`}
        className="block rounded text-[var(--color-kudos-card-fg)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        aria-label={tCard('viewDetails')}
      >
        <p
          className="text-base leading-relaxed"
          style={{
            display: '-webkit-box',
            WebkitLineClamp: CONTENT_LINE_CLAMP,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {kudos.message}
        </p>
      </Link>

      {kudos.images.length > 0 ? (
        <KudosCardImageStrip
          images={kudos.images}
          ariaLabel={`Kudos image from ${kudos.sender.fullName} to ${kudos.recipient.fullName}`}
        />
      ) : null}

      {visibleHashtags.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {visibleHashtags.map((tag) => (
            <li key={tag.id}>
              <Link
                href={`/sun-kudos?hashtag=${encodeURIComponent(tag.id)}`}
                className="inline-flex"
              >
                <Badge variant="hashtag" aria-label={`Filter by ${tag.name}`}>
                  {tag.name}
                </Badge>
              </Link>
            </li>
          ))}
          {overflowCount > 0 ? (
            <li
              aria-hidden="true"
              className="self-center text-sm text-[var(--color-kudos-card-muted)]"
            >
              …
            </li>
          ) : null}
        </ul>
      ) : null}

      <KudosCardActions kudos={kudos} />
    </article>
  );
}
