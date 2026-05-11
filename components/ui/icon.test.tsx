import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Icon, type IconName } from './icon';

describe('Icon', () => {
  const allNames: IconName[] = [
    'arrow-up-right',
    'bell',
    'chevron-down',
    'flag-vn',
    'kudos-glyph',
    'pen',
    'user-profile',
  ];

  it.each(allNames)('renders an <img> for "%s"', (name) => {
    const { container } = render(<Icon name={name} />);
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    // next/image rewrites PNG sources to `/_next/image?url=…` and leaves
    // SVG sources untouched. Decode both forms and assert the path embeds
    // either an /assets/ prefix or the encoded equivalent.
    const src = img?.getAttribute('src') ?? '';
    expect(decodeURIComponent(src)).toMatch(/\/assets\//);
    expect(img?.getAttribute('width')).toBe('24');
    expect(img?.getAttribute('height')).toBe('24');
  });

  it('respects the size prop', () => {
    const { container } = render(<Icon name="bell" size={32} />);
    const img = container.querySelector('img');
    expect(img?.getAttribute('width')).toBe('32');
    expect(img?.getAttribute('height')).toBe('32');
  });

  it('treats icons as decorative by default (alt="")', () => {
    const { container } = render(<Icon name="bell" />);
    const img = container.querySelector('img');
    expect(img?.getAttribute('alt')).toBe('');
  });

  it('allows overriding alt for icons that stand alone as labels', () => {
    const { container } = render(
      <Icon name="bell" alt="Notifications" />,
    );
    const img = container.querySelector('img');
    expect(img?.getAttribute('alt')).toBe('Notifications');
  });

  it('reuses Login icons (chevron-down, flag-vn) from /assets/login/icons/', () => {
    const { container: c1 } = render(<Icon name="chevron-down" />);
    expect(
      decodeURIComponent(c1.querySelector('img')?.getAttribute('src') ?? ''),
    ).toContain('/assets/login/icons/chevron-down');
    const { container: c2 } = render(<Icon name="flag-vn" />);
    expect(
      decodeURIComponent(c2.querySelector('img')?.getAttribute('src') ?? ''),
    ).toContain('/assets/login/icons/flag-vn');
  });

  it('passes through className', () => {
    const { container } = render(<Icon name="bell" className="text-red" />);
    const img = container.querySelector('img');
    expect(img?.className).toMatch(/text-red/);
  });
});
