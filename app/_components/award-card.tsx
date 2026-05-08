import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { Award } from '@/lib/content/awards';
import { ROUTES } from '@/lib/routes';

// AwardCard (Figma node 2167:9075 template — applies to all 6 cards)
// - Outer 336×504, flex col items-start gap-6
// - Picture 336×336: rounded-3xl, border 1px gold, mix-blend-mode: screen,
//   box-shadow var(--shadow-card-glow). Two stacked layers:
//     • thumbnail rectangle (336×336 cover background)
//     • Awards-Name image overlay (gold image-as-text, centered, intrinsic dims)
// - Frame 490 (336×144 gap-1 col):
//     • Title 24/32 weight 400 gold (NOT 700 — per design-style.md note)
//     • Description 16/24 weight 400 ls 0.5 white, line-clamp-2
//     • Chi tiết link row 88×56 with arrow-up-right icon
// Click target: whole card → /awards-information#{slug}. Slug-less awards
// (data error) fall through to /awards-information without an anchor.

interface AwardCardProps {
  award: Award;
}

function ArrowUpRightIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

export function AwardCard({ award }: AwardCardProps) {
  const tAward = useTranslations(`awards.${award.id}`);
  const tAwards = useTranslations('awards');

  const href = award.slug
    ? `${ROUTES.awardsInformation}#${award.slug}`
    : ROUTES.awardsInformation;

  return (
    <Link
      href={href}
      className="
        group flex w-full max-w-[336px] flex-col items-start gap-6
        focus-visible:outline-2 focus-visible:outline-offset-4
        focus-visible:outline-[var(--color-primary)]
      "
    >
      {/* Picture with gold glow + mix-blend-mode */}
      <div
        className="
          relative flex aspect-square w-full items-center justify-center
          overflow-hidden rounded-3xl
          border border-[var(--color-primary)]
          [mix-blend-mode:screen]
          transition-transform duration-200 ease-out
          group-hover:scale-[1.02]
        "
        style={{ boxShadow: 'var(--shadow-card-glow)' }}
      >
        <Image
          src={award.thumbnailSrc}
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 336px"
          className="object-cover"
        />
        <Image
          src={award.nameOverlaySrc}
          alt={tAward('name')}
          width={award.nameOverlayWidth}
          height={award.nameOverlayHeight}
          className="relative z-10 max-w-[80%] object-contain"
        />
      </div>

      {/* Frame 490 — text block */}
      <div className="flex w-full max-w-[336px] flex-col items-start gap-1">
        <h3 className="text-2xl/8 font-normal text-[var(--color-primary)]">
          {tAward('name')}
        </h3>

        <p
          className="
            text-base/6 font-normal tracking-[0.5px]
            text-[var(--color-text-on-dark)]
            line-clamp-2
          "
        >
          {tAward('description')}
        </p>

        <span
          className="
            inline-flex items-center gap-1 py-4
            text-base/6 font-medium tracking-[0.15px]
            text-[var(--color-text-on-dark)]
            group-hover:text-[var(--color-primary)]
            transition-colors duration-150
          "
        >
          {tAwards('detailsCta')}
          <ArrowUpRightIcon />
        </span>
      </div>
    </Link>
  );
}
