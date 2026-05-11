'use client';

import { useTranslations } from 'next-intl';
import { AWARDS } from '@/lib/content/awards';
import { Icon } from '@/components/ui/icon';

// AwardsMenuRail (Figma node 313:8459 "C_Menu list")
// - Desktop: 178px sticky column, 16 gap between items, target icon + label per item
// - Active item: underlined gold text with text-shadow glow (per 186:1501 variant)
// - Inactive: default white text (per 186:1433 variant)
// - Mobile: horizontal sticky pill scroller below the hero

interface AwardsMenuRailProps {
  activeSlug: string;
  onSelect: (slug: string) => void;
}

export function AwardsMenuRail({ activeSlug, onSelect }: AwardsMenuRailProps) {
  const tMenu = useTranslations('awardsInformation.menuItems');

  return (
    <nav
      aria-label="Awards Information categories"
      className="
        sticky top-24 z-20
        flex w-full shrink-0 flex-row gap-2 overflow-x-auto
        rounded-2xl
        lg:top-32 lg:flex-col lg:w-[178px] lg:gap-4 lg:overflow-visible
      "
    >
      {AWARDS.map((award) => {
        const isActive = activeSlug === award.slug;
        return (
          <a
            key={award.id}
            href={`#${award.slug}`}
            aria-current={isActive ? 'true' : undefined}
            onClick={(e) => {
              e.preventDefault();
              onSelect(award.slug);
            }}
            className={`
              inline-flex shrink-0 items-center gap-1 rounded-md p-4
              text-sm/5 font-bold tracking-[0.25px] whitespace-pre-line
              transition-colors duration-150
              hover:text-[var(--color-primary)]
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-[var(--color-primary)]
              ${
                isActive
                  ? 'border-b border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'text-[var(--color-text-on-dark)]'
              }
            `}
            style={
              isActive
                ? { textShadow: '0 4px 4px rgba(0, 0, 0, 0.25), 0 0 6px #FAE287' }
                : undefined
            }
          >
            <Icon name="target" size={24} />
            <span>{tMenu(award.id)}</span>
          </a>
        );
      })}
    </nav>
  );
}
