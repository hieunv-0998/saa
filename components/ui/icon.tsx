import Image from 'next/image';

// Centralised icon registry — per the project frontend guideline
// "All icons MUST be in Icon Component instead of svg files or img tags".
// Maps a stable name to its public asset path; consumers pass a name +
// size and get an accessible <Image>. New icons must be added here, not
// imported as <Image src=...> ad-hoc.

export type IconName =
  | 'arrow-up-right'
  | 'bell'
  | 'chevron-down'
  | 'diamond'
  | 'flag-vn'
  | 'kudos-glyph'
  | 'license'
  | 'pen'
  | 'target'
  | 'user-profile';

const ICON_REGISTRY: Record<IconName, { src: string; alt: string }> = {
  'arrow-up-right': {
    src: '/assets/homepage/icons/arrow-up-right.svg',
    alt: '',
  },
  bell: {
    src: '/assets/homepage/icons/bell.svg',
    alt: '',
  },
  'chevron-down': {
    src: '/assets/login/icons/chevron-down.svg',
    alt: '',
  },
  diamond: {
    src: '/assets/awards-information/icons/diamond.svg',
    alt: '',
  },
  'flag-vn': {
    src: '/assets/login/icons/flag-vn.svg',
    alt: '',
  },
  'kudos-glyph': {
    src: '/assets/homepage/icons/kudos-glyph.png',
    alt: '',
  },
  license: {
    src: '/assets/awards-information/icons/license.svg',
    alt: '',
  },
  pen: {
    src: '/assets/homepage/icons/pen.png',
    alt: '',
  },
  target: {
    src: '/assets/awards-information/icons/target.svg',
    alt: '',
  },
  'user-profile': {
    src: '/assets/homepage/icons/user-profile.svg',
    alt: '',
  },
};

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  /**
   * Override the default alt text. Most icons are decorative (`alt=""`);
   * pass a localised label when the icon stands alone as the only label
   * for an interactive element (e.g., when paired with `aria-hidden` text).
   */
  alt?: string;
}

export function Icon({ name, size = 24, className, alt }: IconProps) {
  const meta = ICON_REGISTRY[name];
  return (
    <Image
      src={meta.src}
      alt={alt ?? meta.alt}
      width={size}
      height={size}
      className={className}
    />
  );
}
