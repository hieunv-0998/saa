import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Avatar } from '@/components/ui/avatar';
import { KudosCardActions } from './kudos-card-actions';
import { KudosMessage } from './kudos-message';
import { formatKudosTimestamp } from '@/lib/kudos/format';
import type { KudosCard as KudosCardData, UserSummary } from '@/types/kudos';

interface HighlightCardProps {
  kudos: KudosCardData;
  /** When true, the card renders centred + emphasised (active slide). */
  isActive?: boolean;
}

const MAX_HASHTAGS_VISIBLE = 5;

/**
 * Sender / recipient block used inside the Highlight card. Mirrors
 * the `C.3.1 / C.3.3` block in the full KudosCard — 64×64 avatar with
 * a white ring, 16px bold name, 14px department text. Larger than the
 * old `MiniUser` so the typography is proportional to the 528×525
 * highlight slot.
 */
function HeroUser({ user }: { user: UserSummary }) {
  return (
    <Link
      href={`/users/${user.id}`}
      className="group flex flex-1 items-center gap-3 rounded p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
    >
      <Avatar
        src={user.avatarUrl}
        name={user.fullName}
        size="lg"
        className="ring-[1.869px] ring-white"
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-base font-bold leading-6 text-[var(--color-kudos-card-fg)] group-hover:underline">
          {user.fullName}
        </span>
        <span className="truncate text-sm leading-5 text-[var(--color-kudos-card-muted)]">
          {user.department?.name ?? '—'}
        </span>
      </div>
    </Link>
  );
}

/**
 * `B.3_KUDO - Highlight` — the Highlight carousel slot card. Same
 * visual family as the full All-Kudos card but constrained to the
 * 525px Figma slot and clamped so longer messages don't overflow.
 * Inactive flanking slides receive `aria-hidden="true"` and a faded
 * visual treatment so the active middle slide dominates.
 *
 * Typography scale matches `kudos-card.tsx` so the Figma 528×525 frame
 * doesn't end up with under-sized 12-14px text — names are 16px, the
 * message body is 20px, hashtags are 14px, and the heart count is the
 * 24px tabular-nums coming from `KudosCardActions`.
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
        // Figma node 2940:13464 — 528×525 cream card, 4px gold border,
        // 24px radius, padding 24px 24px 16px 24px. Cards stay at 100%
        // opacity and natural scale on both active and inactive states;
        // the visual focus on the middle card comes from the parent
        // gradient overlays (Frame 528 / Frame 527) covering the side
        // cards' inner edges, not from dimming the cards themselves.
        // Card internal gap 16px per Figma node 2940:13464 (gap: 16px).
        'flex h-[525px] w-full flex-col gap-4 overflow-hidden rounded-2xl border-4 border-[var(--color-primary)] bg-[var(--color-kudos-card)] px-6 pt-6 pb-4 text-[var(--color-kudos-card-fg)] shadow-[0_4px_12px_rgba(0,0,0,0.18)]',
        isActive ? '' : 'pointer-events-none',
      ].join(' ')}
    >
      {/* Sender + send icon + recipient — same shape as kudos-card.tsx
          C.3, just compressed to fit the 480px content width. */}
      <header className="flex items-center justify-between gap-3">
        <HeroUser user={kudos.sender} />
        <Image
          src="/assets/sun-kudos/icons/send.svg"
          alt=""
          width={32}
          height={32}
          className="shrink-0"
        />
        <HeroUser user={kudos.recipient} />
      </header>

      {/* Gold separator + date row — match the full card's pattern. */}
      <hr className="m-0 border-0 border-t border-[var(--color-primary)]" />
      <time
        dateTime={kudos.createdAt}
        className="text-base font-bold leading-6 text-[#999999]"
      >
        {formatKudosTimestamp(kudos.createdAt)}
      </time>

      {/* Message: rendered in the yellow-bordered cream box like the
          full card; clamped to 3 lines so the card stays at 525px even
          when the message is long. */}
      <Link
        href={`/sun-kudos/${kudos.id}`}
        className="block rounded-[12px] border border-[var(--color-primary)] bg-[rgba(255,234,158,0.40)] px-4 py-3 text-[var(--color-kudos-card-fg)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        aria-label={tCard('viewDetails')}
      >
        <KudosMessage
          value={kudos.message}
          className="text-lg font-bold leading-7 line-clamp-3"
        />
      </Link>

      {visibleHashtags.length > 0 ? (
        <ul className="flex flex-wrap gap-x-3 gap-y-1">
          {visibleHashtags.map((tag) => (
            <li key={tag.id}>
              <Link
                href={`/sun-kudos?hashtag=${encodeURIComponent(tag.id)}`}
                className="text-sm font-bold leading-5 text-[#D4271D] hover:underline"
              >
                {tag.name}
              </Link>
            </li>
          ))}
          {overflowCount > 0 ? (
            <li
              aria-hidden="true"
              className="self-center text-sm font-bold text-[var(--color-kudos-card-muted)]"
            >
              …
            </li>
          ) : null}
        </ul>
      ) : null}

      <hr className="mt-auto border-0 border-t border-[var(--color-primary)]" />
      <div className="flex items-center justify-between gap-2">
        <KudosCardActions kudos={kudos} className="flex-1 border-t-0 pt-0" />
      </div>
    </article>
  );
}
