import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { KudosCard } from './kudos-card';
import { ToastProvider } from '@/components/ui/toast';
import {
  createHashtag,
  createKudosCard,
  createKudosImage,
  createUserSummary,
} from '@/tests/factories/kudos';
import en from '@/lib/i18n/messages/en.json';

function renderCard(...args: Parameters<typeof createKudosCard>) {
  const kudos = createKudosCard(...args);
  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ToastProvider>
        <KudosCard kudos={kudos} />
      </ToastProvider>
    </NextIntlClientProvider>,
  );
  return kudos;
}

describe('KudosCard', () => {
  it('renders sender + recipient links to /users/<id>', () => {
    renderCard({
      sender: createUserSummary({ id: 'sender-1', fullName: 'Sender One' }),
      recipient: createUserSummary({
        id: 'recipient-1',
        fullName: 'Recipient One',
      }),
    });
    const senderLink = screen.getByRole('link', { name: /Sender One/i });
    const recipientLink = screen.getByRole('link', { name: /Recipient One/i });
    expect(senderLink).toHaveAttribute('href', '/users/sender-1');
    expect(recipientLink).toHaveAttribute('href', '/users/recipient-1');
  });

  it('renders the formatted timestamp', () => {
    renderCard({ createdAt: '2025-10-30T10:00:00.000Z' });
    expect(screen.getByText(/10\/30\/2025/)).toBeInTheDocument();
  });

  it('renders the body wrapped in a link to /sun-kudos/<id>', () => {
    const kudos = renderCard({
      id: 'kudos-abc',
      message: 'Heartfelt thanks for your hard work!',
    });
    const detailLink = screen.getByRole('link', { name: /view details/i });
    expect(detailLink).toHaveAttribute('href', `/sun-kudos/${kudos.id}`);
    expect(
      within(detailLink).getByText(/Heartfelt thanks/i),
    ).toBeInTheDocument();
  });

  it('clamps hashtags to 5 with an overflow ellipsis', () => {
    const hashtags = Array.from({ length: 7 }, (_, i) =>
      createHashtag({ name: `#tag${i}`, slug: `tag-${i}` }),
    );
    renderCard({ hashtags });
    const chips = screen
      .getAllByRole('link')
      .filter((el) => el.textContent?.startsWith('#'));
    expect(chips).toHaveLength(5);
    expect(screen.getByText('…')).toBeInTheDocument();
  });

  it('omits the image strip when there are no images', () => {
    renderCard({ images: [] });
    expect(screen.queryByRole('button', { name: /Open image/i })).toBeNull();
  });

  it('renders the image strip when images exist', () => {
    renderCard({
      images: [
        createKudosImage({ position: 0 }),
        createKudosImage({ position: 1 }),
      ],
    });
    const thumbs = screen
      .getAllByRole('button')
      .filter((btn) => btn.getAttribute('aria-label')?.startsWith('Open image'));
    expect(thumbs).toHaveLength(2);
  });
});
