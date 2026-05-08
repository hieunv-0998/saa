// Static catalogue of the 6 SAA 2025 award categories.
// Slugs match plan.md Q6 defaults — the Awards Information page MUST mirror.
// `nameKey` and `descriptionKey` resolve under the `awards` next-intl namespace.
// `nameOverlaySrc` is the gold image-as-text overlay rendered inside the
// `336×336` picture frame; the dimensions vary per award (see public/assets/homepage/awards).

export interface Award {
  id:
    | 'topTalent'
    | 'topProject'
    | 'topProjectLeader'
    | 'bestManager'
    | 'signatureCreator'
    | 'mvp';
  slug: string;
  thumbnailSrc: string;
  nameOverlaySrc: string;
  nameOverlayWidth: number;
  nameOverlayHeight: number;
}

export const AWARDS: readonly Award[] = [
  {
    id: 'topTalent',
    slug: 'top-talent',
    thumbnailSrc: '/assets/homepage/awards/top-talent-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/top-talent-name.png',
    nameOverlayWidth: 222,
    nameOverlayHeight: 36,
  },
  {
    id: 'topProject',
    slug: 'top-project',
    thumbnailSrc: '/assets/homepage/awards/top-project-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/top-project-name.png',
    nameOverlayWidth: 232,
    nameOverlayHeight: 35,
  },
  {
    id: 'topProjectLeader',
    slug: 'top-project-leader',
    thumbnailSrc: '/assets/homepage/awards/top-project-leader-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/top-project-leader-name.png',
    nameOverlayWidth: 232,
    nameOverlayHeight: 64,
  },
  {
    id: 'bestManager',
    slug: 'best-manager',
    thumbnailSrc: '/assets/homepage/awards/best-manager-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/best-manager-name.png',
    nameOverlayWidth: 232,
    nameOverlayHeight: 30,
  },
  {
    id: 'signatureCreator',
    slug: 'signature-creator-2025',
    thumbnailSrc: '/assets/homepage/awards/signature-creator-2025-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/signature-creator-2025-name.png',
    nameOverlayWidth: 232,
    nameOverlayHeight: 54,
  },
  {
    id: 'mvp',
    slug: 'mvp',
    thumbnailSrc: '/assets/homepage/awards/mvp-thumb.png',
    nameOverlaySrc: '/assets/homepage/awards/mvp-name.png',
    nameOverlayWidth: 116,
    nameOverlayHeight: 52,
  },
];
