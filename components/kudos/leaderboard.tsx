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
 * and a small description (e.g. "Nhận được 1 áo phông SAA"). Each row
 * is a `<Link>` to that user's profile.
 *
 * Figma specs per `D.3.2_Thông tin Sunner nhận quà` (node 2940:13516):
 *   Row: 364×64, gap 8px (internal avatar→text), flex-row items-center; rows container gap 16px
 *   Avatar: 64×64 round, border 1.869px solid white
 *   Name: Montserrat 22px/28 bold gold #FFEA9E, left-aligned
 *   Description: Montserrat 16px/24 bold white, right-aligned
 *   Title `D.3.1_title`: Montserrat 22px/28 bold gold, center, 2 lines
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
      className="flex flex-col gap-4"
    >
      {/* D.3.1_title — 22px/28 gold bold, center-aligned, allows 2 lines */}
      <h3
        id={`leaderboard-${title.replace(/\s+/g, '-').toLowerCase()}`}
        className="font-['Montserrat'] text-[22px] font-bold leading-7 text-[#FFEA9E] text-center"
      >
        {title}
      </h3>
      {entries.length === 0 ? (
        showEmptyState ? (
          <p
            className="rounded border border-dashed border-[#2E3940] p-4 text-center text-sm text-white/70"
            data-testid="leaderboard-empty"
          >
            {t('empty')}
          </p>
        ) : null
      ) : (
        <div
          role="list"
          className="flex max-h-[420px] flex-col gap-4 overflow-y-auto"
        >
          {entries.map((entry) => (
            <div role="listitem" key={entry.user.id}>
              {/* Row: 364×64 — avatar + name/description (per design,
                  no rank prefix; uses <div role="list"> instead of
                  <ul>/<li> by spec). */}
              <Link
                href={`/users/${entry.user.id}`}
                className="group flex min-h-[64px] items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFEA9E]"
              >
                {/* Avatar: 64×64, round, white border */}
                <div className="shrink-0 overflow-hidden rounded-full border-[1.869px] border-white">
                  <Avatar
                    src={entry.user.avatarUrl}
                    name={entry.user.fullName}
                    size="lg"
                  />
                </div>
                {/* Text column: name + description */}
                <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
                  {/* Name: Montserrat 22px/28 bold gold, left */}
                  <div className="truncate font-['Montserrat'] text-[22px] font-bold leading-7 text-[#FFEA9E] group-hover:underline">
                    {entry.user.fullName}
                  </div>
                  {/* Description: Montserrat 16px/24 bold white, left */}
                  <div className="truncate text-left font-['Montserrat'] text-[16px] font-bold leading-6 tracking-[0.15px] text-white">
                    {entry.description}
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
