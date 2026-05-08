import { AwardCard } from './award-card';
import { AWARDS } from '@/lib/content/awards';

// C2 Awards grid (Figma node 5005:14974 mms_C2_Award list)
// - 1224×1144, two rows of 3 cards each
// - Frame 491 (row 1): gap 80 horizontal, justify-between
// - Frame 493 (row 2): gap 80 horizontal, justify-between
// - Vertical row gap: 80px
// - Each card: 336×504 (or up to 536 when title wraps)
//
// Implemented as CSS Grid (3-col desktop, 2-col tablet, 1-col mobile per FR-017).
export function AwardsGrid() {
  return (
    <div
      className="
        grid w-full max-w-[1224px] gap-12
        grid-cols-1 sm:grid-cols-2 lg:grid-cols-3
        sm:gap-x-12 sm:gap-y-16
        lg:gap-x-20 lg:gap-y-20
      "
    >
      {AWARDS.map((award) => (
        <AwardCard key={award.id} award={award} />
      ))}
    </div>
  );
}
