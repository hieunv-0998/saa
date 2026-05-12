import { useTranslations } from 'next-intl';
import type { MyStats } from '@/types/kudos';

interface StatsBlockProps {
  stats: MyStats;
}

/**
 * `D.1_Thống kê tổng quat` — 5 personal stat rows + a horizontal divider
 * between the Kudos counts and the Secret Box counts (matches the design
 * `D.1.5_phân cách nội dung` divider).
 */
export function StatsBlock({ stats }: StatsBlockProps) {
  const t = useTranslations('kudosBoard.stats');

  return (
    <dl className="flex flex-col gap-3 text-sm text-[var(--color-text-on-dark)]">
      <StatRow label={t('kudosReceived')} value={stats.kudosReceived} />
      <StatRow label={t('kudosSent')} value={stats.kudosSent} />
      <StatRow label={t('heartsReceived')} value={stats.heartsReceived} />
      <hr
        aria-hidden="true"
        className="border-0 border-t border-[var(--color-divider)]"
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
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[var(--color-text-on-dark)]/80">{label}</dt>
      <dd className="text-base font-bold text-[var(--color-primary)] tabular-nums">
        {value}
      </dd>
    </div>
  );
}
