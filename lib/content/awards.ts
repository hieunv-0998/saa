// Static catalogue of the 6 SAA 2025 award categories.
// Slugs match plan.md Q6 defaults — the Homepage cards and Awards Information
// page MUST both render entries from this single source of truth.
// `nameKey` and `descriptionKey` resolve under the `awards` next-intl namespace
// (e.g. `awards.topTalent.name`); long-form copy used on the Awards page lives
// under `awardsDetail.{id}.description` so the Homepage stays compact.
// `nameOverlaySrc` is the gold image-as-text overlay rendered inside the
// 336×336 picture frame; dimensions vary per award (see public/assets/homepage/awards).
//
// The page at `/awards` reads this array directly; no API endpoint is involved.
// See .momorph/specs/zFYDgyj_pD-he-thong-giai/plan.md for the rationale.

export type AwardId =
  | 'topTalent'
  | 'topProject'
  | 'topProjectLeader'
  | 'bestManager'
  | 'signatureCreator'
  | 'mvp';

export type PrizeAudience = 'individual' | 'team' | 'unit';

export interface PrizeTier {
  amount: number;
  currency: 'VND';
  audience: PrizeAudience;
}

export interface Award {
  id: AwardId;
  slug: string;
  thumbnailSrc: string;
  nameOverlaySrc: string;
  nameOverlayWidth: number;
  nameOverlayHeight: number;
  prizeCount: number;
  prizeAudience: PrizeAudience;
  prizeTiers: readonly PrizeTier[];
  layout: 'image-left' | 'image-right';
  displayOrder: number;
  hasAdditionalNotes: boolean;
}

export const AWARDS: readonly Award[] = [
  {
    id: 'topTalent',
    slug: 'top-talent',
    thumbnailSrc: '/assets/homepage/awards/top-talent-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/top-talent-name.png',
    nameOverlayWidth: 222,
    nameOverlayHeight: 36,
    prizeCount: 10,
    prizeAudience: 'unit',
    prizeTiers: [{ amount: 7_000_000, currency: 'VND', audience: 'unit' }],
    layout: 'image-left',
    displayOrder: 1,
    hasAdditionalNotes: false,
  },
  {
    id: 'topProject',
    slug: 'top-project',
    thumbnailSrc: '/assets/homepage/awards/top-project-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/top-project-name.png',
    nameOverlayWidth: 232,
    nameOverlayHeight: 35,
    prizeCount: 2,
    prizeAudience: 'team',
    prizeTiers: [{ amount: 15_000_000, currency: 'VND', audience: 'team' }],
    layout: 'image-right',
    displayOrder: 2,
    hasAdditionalNotes: false,
  },
  {
    id: 'topProjectLeader',
    slug: 'top-project-leader',
    thumbnailSrc: '/assets/homepage/awards/top-project-leader-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/top-project-leader-name.png',
    nameOverlayWidth: 232,
    nameOverlayHeight: 64,
    prizeCount: 3,
    prizeAudience: 'individual',
    prizeTiers: [{ amount: 7_000_000, currency: 'VND', audience: 'individual' }],
    layout: 'image-left',
    displayOrder: 3,
    hasAdditionalNotes: false,
  },
  {
    id: 'bestManager',
    slug: 'best-manager',
    thumbnailSrc: '/assets/homepage/awards/best-manager-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/best-manager-name.png',
    nameOverlayWidth: 232,
    nameOverlayHeight: 30,
    prizeCount: 1,
    prizeAudience: 'individual',
    prizeTiers: [{ amount: 10_000_000, currency: 'VND', audience: 'individual' }],
    layout: 'image-right',
    displayOrder: 4,
    hasAdditionalNotes: false,
  },
  {
    id: 'signatureCreator',
    slug: 'signature-creator-2025',
    thumbnailSrc: '/assets/homepage/awards/signature-creator-2025-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/signature-creator-2025-name.png',
    nameOverlayWidth: 232,
    nameOverlayHeight: 54,
    prizeCount: 1,
    prizeAudience: 'individual',
    prizeTiers: [
      { amount: 5_000_000, currency: 'VND', audience: 'individual' },
      { amount: 8_000_000, currency: 'VND', audience: 'team' },
    ],
    layout: 'image-left',
    displayOrder: 5,
    hasAdditionalNotes: true,
  },
  {
    id: 'mvp',
    slug: 'mvp',
    thumbnailSrc: '/assets/homepage/awards/mvp-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/mvp-name.png',
    nameOverlayWidth: 116,
    nameOverlayHeight: 52,
    prizeCount: 1,
    prizeAudience: 'individual',
    prizeTiers: [{ amount: 15_000_000, currency: 'VND', audience: 'individual' }],
    layout: 'image-right',
    displayOrder: 6,
    hasAdditionalNotes: false,
  },
];
