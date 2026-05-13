import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Avatar } from '@/components/ui/avatar';
import { KudosCardActions } from './kudos-card-actions';
import { KudosCardImageStrip } from './kudos-card-image-strip';
import { KudosMessage } from './kudos-message';
import { formatKudosTimestamp } from '@/lib/kudos/format';
import type { KudosCard as KudosCardData, UserSummary } from '@/types/kudos';
import type { StarLevel } from '@/lib/kudos/star-levels';

interface KudosCardProps {
  kudos: KudosCardData;
}

const MAX_HASHTAGS_VISIBLE = 5;

/** Maps star level to the hero badge image filename in public/assets/sun-kudos/labels/. */
const HERO_BADGE_SRC: Record<Exclude<StarLevel, 0>, string> = {
  1: '/assets/sun-kudos/labels/new-hero.png',
  2: '/assets/sun-kudos/labels/rising-hero.png',
  3: '/assets/sun-kudos/labels/super-hero.png',
};

/** Hero badge label names for accessible alt text. */
const HERO_BADGE_LABEL: Record<Exclude<StarLevel, 0>, string> = {
  1: 'New Hero',
  2: 'Rising Hero',
  3: 'Super Hero',
};

/**
 * Sender / recipient user block — C.3.1 / C.3.3 in Figma.
 *
 * Layout (column, centered):
 *   - 64×64 circular avatar with white ring
 *   - Name (16px bold, #00101a)
 *   - Department name (14px bold, #999) + dot separator + hero badge image
 *
 * Dimensions per Figma: 235×123.
 */
function UserInfo({ user }: { user: UserSummary }) {
  const heroSrc = user.starLevel > 0
    ? HERO_BADGE_SRC[user.starLevel as Exclude<StarLevel, 0>]
    : null;
  const heroLabel = user.starLevel > 0
    ? HERO_BADGE_LABEL[user.starLevel as Exclude<StarLevel, 0>]
    : null;

  return (
    <Link
      href={user.anonymous ? '#' : `/users/${user.id}`}
      className="group inline-flex w-[235px] flex-col items-center gap-[13px] rounded p-1 transition-colors duration-150 ease-in-out hover:bg-[var(--color-button-secondary-bg)]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
    >
      {/* Avatar — 64×64 with white border ring */}
      <span className="block h-16 w-16 flex-shrink-0 overflow-hidden rounded-full ring-[1.869px] ring-white">
        <Avatar src={user.avatarUrl} name={user.fullName} size="lg" className="!rounded-none" />
      </span>

      {/* Name + badge row */}
      <span className="flex w-full flex-col items-center gap-0.5">
        <span className="w-full text-center text-base font-bold leading-6 tracking-[0.15px] text-[var(--color-kudos-card-fg)] group-hover:underline">
          {user.fullName}
        </span>

        {/* Department code + separator + hero badge */}
        <span className="flex items-center justify-center gap-[10px]">
          {user.department ? (
            <span className="text-[14px] font-bold leading-5 tracking-[0.1px] text-[#999]">
              {user.department.name}
            </span>
          ) : null}

          {user.department && heroSrc ? (
            <span
              aria-hidden="true"
              className="h-1 w-1 rounded-full bg-[#999] opacity-40"
            />
          ) : null}

          {heroSrc && heroLabel ? (
            <Image
              src={heroSrc}
              alt={heroLabel}
              width={109}
              height={19}
              className="rounded-[48px] border-[0.5px] border-[#FFEA9E]"
            />
          ) : null}
        </span>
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
      className="flex flex-col gap-4 rounded-[24px] bg-[var(--color-kudos-card)] pt-10 pr-10 pb-4 pl-10 text-[var(--color-kudos-card-fg)] shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
    >
      {/* Sender / send icon / recipient — C.3.1, C.3.2, C.3.3 */}
      <header className="flex items-start justify-between gap-6">
        <UserInfo user={kudos.sender} />

        {/* C.3.2 — 32×32 paper-plane icon, vertically centered */}
        <div
          className="flex h-[123px] w-8 flex-shrink-0 items-center justify-center py-4"
          aria-hidden="true"
        >
          <Image
            src="/assets/sun-kudos/icons/send.svg"
            alt=""
            width={32}
            height={32}
          />
        </div>

        <UserInfo user={kudos.recipient} />
      </header>

      {/* Gold separator — Rectangle 14 in Figma */}
      <div className="h-px w-full bg-[#FFEA9E]" aria-hidden="true" />

      {/* C.3.4_Time */}
      <time
        dateTime={kudos.createdAt}
        className="text-base font-bold leading-6 tracking-[0.5px] text-[#999]"
      >
        {formatKudosTimestamp(kudos.createdAt)}
      </time>

      {/* Message body — wrapped in a styled box matching Frame 425 */}
      <Link
        href={`/sun-kudos/${kudos.id}`}
        className="block rounded-[12px] border border-[#FFEA9E] bg-[rgba(255,234,158,0.40)] px-6 py-4 text-[var(--color-kudos-card-fg)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        aria-label={tCard('viewDetails')}
      >
        <KudosMessage
          value={kudos.message}
          className="text-[20px] font-bold leading-8 line-clamp-5"
        />
      </Link>

      {kudos.images.length > 0 ? (
        <KudosCardImageStrip
          images={kudos.images}
          ariaLabel={`Kudos image from ${kudos.sender.fullName} to ${kudos.recipient.fullName}`}
        />
      ) : null}

      {/* C.3.7 hashtag row — plain red bold text, like Figma */}
      {visibleHashtags.length > 0 ? (
        <p className="text-base font-bold leading-6 tracking-[0.5px] text-[#D4271D]">
          {visibleHashtags.map((tag) => (
            <Link
              key={tag.id}
              href={`/sun-kudos?hashtag=${encodeURIComponent(tag.id)}`}
              className="mr-2 inline-block hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              aria-label={`Filter by ${tag.name}`}
            >
              {tag.name}
            </Link>
          ))}
          {overflowCount > 0 ? (
            <span aria-hidden="true" className="text-[var(--color-kudos-card-muted)]">
              …
            </span>
          ) : null}
        </p>
      ) : null}

      {/* Gold separator — Rectangle 15 in Figma */}
      <div className="h-px w-full bg-[#FFEA9E]" aria-hidden="true" />

      <KudosCardActions kudos={kudos} />
    </article>
  );
}
