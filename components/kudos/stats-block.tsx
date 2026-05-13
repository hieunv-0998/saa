import { useTranslations } from 'next-intl';
import type { MyStats } from '@/types/kudos';

interface StatsBlockProps {
  stats: MyStats;
}

/**
 * `D.1_Thống kê tổng quat` — 5 personal stat rows + a horizontal divider
 * between the Kudos counts and the Secret Box counts (matches the design
 * `D.1.5_phân cách nội dung` divider).
 *
 * Each row: label white 22px/28 Montserrat bold (left) + value gold #FFEA9E
 * 32px/40 Montserrat bold (right), per Figma nodes D.1.2–D.1.7.
 * Gap between rows: 10px (Figma gap on `Nội dung` frame).
 */
export function StatsBlock({ stats }: StatsBlockProps) {
  const t = useTranslations('kudosBoard.stats');

  return (
    <dl className="flex flex-col gap-[10px]">
      <StatRow label={t('kudosReceived')} value={stats.kudosReceived} />
      <StatRow label={t('kudosSent')} value={stats.kudosSent} />
      <StatRow label={t('heartsReceived')} value={stats.heartsReceived} />
      {/* D.1.5_phân cách nội dung */}
      <hr
        aria-hidden="true"
        className="border-0 border-t border-[#2E3940]"
      />
      <StatRow label={t('secretBoxesOpened')} value={stats.secretBoxesOpened} />
      <StatRow
        label={t('secretBoxesUnopened')}
        value={stats.secretBoxesUnopened}
      />
    </dl>
  );
}

function StatRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-2">
      {/* Label: Montserrat 22px/28 bold white */}
      <dt className="font-['Montserrat'] text-[22px] font-bold leading-7 text-white">
        {label}
      </dt>
      {/* Value: Montserrat 32px/40 bold gold */}
      <dd className="font-['Montserrat'] text-[32px] font-bold leading-10 text-[#FFEA9E] tabular-nums">
        {value}
      </dd>
    </div>
  );
}
