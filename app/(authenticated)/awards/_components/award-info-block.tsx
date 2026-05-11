import Image from 'next/image';
import { useTranslations } from 'next-intl';
import type { Award } from '@/lib/content/awards';
import { Icon } from '@/components/ui/icon';

// AwardInfoBlock (Figma nodes 313:8467 — 313:8510, variants 214:2554 / 214:2646)
// - 856×{variable} container, flex row gap 40 (image-left or image-right)
// - Picture-Award: 336×336 rounded-3xl, gold glow shadow, mix-blend-mode screen
//   - Stacked: 336×336 thumbnail rectangle + per-award name overlay (gold image-as-text)
// - Content column (480px wide):
//   - Row 1: target icon + name (24/32 weight 700 gold) + description (16/24 weight 700 justified white)
//   - Divider
//   - Row 2: diamond icon + "Số lượng giải thưởng:" (24/32 gold) + prize count (36/44 white) + audience label (14/20 weight 700 white)
//   - Divider
//   - Row 3+: license icon + "Giá trị giải thưởng:" (24/32 gold) + amount (36/44 white) + note (14/20 white)
//     • single-tier awards: one row + "cho mỗi giải thưởng"
//     • two-tier (signature creator): individual amount + "cho giải cá nhân", "Hoặc" divider, team amount + "cho giải tập thể"

const VND_FORMAT = new Intl.NumberFormat('vi-VN');

interface AwardInfoBlockProps {
  award: Award;
  priority?: boolean;
}

export function AwardInfoBlock({ award, priority = false }: AwardInfoBlockProps) {
  const tAward = useTranslations('awards');
  const tInfo = useTranslations('awardsInformation');
  const tDescriptions = useTranslations('awardsInformation.detailDescriptions');
  const tMenu = useTranslations('awardsInformation.menuItems');
  const tAudience = useTranslations('awards.prizeAudience');

  const layoutImageLeft = award.layout === 'image-left';
  const ariaLabel = tMenu(award.id).replace('\n', ' ');

  const picture = (
    <div
      className="
        relative flex h-[336px] w-[336px] shrink-0 items-center justify-center
        overflow-hidden rounded-3xl
        border border-[var(--color-primary)]
        [mix-blend-mode:screen]
      "
      style={{ boxShadow: 'var(--shadow-card-glow)' }}
    >
      <Image
        src={award.thumbnailSrc}
        alt=""
        fill
        sizes="336px"
        priority={priority}
        className="object-cover"
      />
      <Image
        src={award.nameOverlaySrc}
        alt={tAward(`${award.id}.name`)}
        width={award.nameOverlayWidth}
        height={award.nameOverlayHeight}
        className="relative z-10 max-w-[80%] object-contain"
      />
    </div>
  );

  const content = (
    <div className="flex w-full max-w-[480px] flex-col items-stretch gap-6">
      {/* Title + description */}
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <Icon name="target" size={24} />
          <h2
            id={award.slug}
            className="scroll-mt-32 text-2xl/8 font-bold text-[var(--color-primary)]"
          >
            {tAward(`${award.id}.name`)}
          </h2>
        </div>
        <p className="text-base/6 font-bold tracking-[0.5px] text-justify text-[var(--color-text-on-dark)] whitespace-pre-line">
          {tDescriptions(award.id)}
        </p>
      </div>

      <div className="h-px w-full bg-[var(--color-divider)]" />

      {/* Prize count row */}
      <div className="flex flex-wrap items-center gap-4">
        <Icon name="diamond" size={24} />
        <span className="text-2xl/8 font-bold text-[var(--color-primary)]">
          {tInfo('prizeCountLabel')}
        </span>
        <span className="ml-auto flex items-baseline gap-2">
          <span className="text-[36px] leading-[44px] font-bold text-[var(--color-text-on-dark)]">
            {String(award.prizeCount).padStart(2, '0')}
          </span>
          <span className="text-sm/5 font-bold tracking-[0.1px] text-[var(--color-text-on-dark)]">
            {tAudience(award.prizeAudience)}
          </span>
        </span>
      </div>

      <div className="h-px w-full bg-[var(--color-divider)]" />

      {/* Prize value rows (one or two tiers) */}
      {award.prizeTiers.length === 1 ? (
        <PrizeTierRow
          amount={award.prizeTiers[0].amount}
          note={tInfo('prizeNotePerAward')}
        />
      ) : (
        <>
          <PrizeTierRow
            amount={award.prizeTiers[0].amount}
            note={tInfo('prizeNoteIndividual')}
          />
          <div className="flex items-center gap-2">
            <span className="text-sm/5 font-bold text-[var(--color-divider)]">
              {tInfo('prizeOr')}
            </span>
            <div className="h-px flex-1 bg-[var(--color-divider)]" />
          </div>
          <PrizeTierRow
            amount={award.prizeTiers[1].amount}
            note={tInfo('prizeNoteTeam')}
          />
        </>
      )}
    </div>
  );

  return (
    <article
      aria-label={ariaLabel}
      className="
        flex w-full max-w-[856px] flex-col gap-10
        scroll-mt-32
        lg:flex-row lg:items-start
      "
    >
      {layoutImageLeft ? (
        <>
          {picture}
          {content}
        </>
      ) : (
        <>
          <div className="lg:order-2">{picture}</div>
          <div className="lg:order-1">{content}</div>
        </>
      )}
    </article>
  );
}

function PrizeTierRow({ amount, note }: { amount: number; note: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Icon name="license" size={24} />
        <span className="text-2xl/8 font-bold text-[var(--color-primary)]">
          Giá trị giải thưởng:
        </span>
      </div>
      <p className="text-[36px] leading-[44px] font-bold text-[var(--color-text-on-dark)]">
        {VND_FORMAT.format(amount)} VNĐ
      </p>
      <p className="text-sm/5 font-bold tracking-[0.1px] text-[var(--color-text-on-dark)]">
        {note}
      </p>
    </div>
  );
}
