import { describe, expect, it } from 'vitest';
import {
  createKudosCard,
  createPaginatedKudos,
  createUserSummary,
  resetFactoryCounter,
} from './kudos';

describe('factories/kudos', () => {
  it('produces a KudosCard with a sender and recipient by default', () => {
    resetFactoryCounter();
    const card = createKudosCard();
    expect(card.sender.fullName).toBe('Sender');
    expect(card.recipient.fullName).toBe('Recipient');
    expect(card.likeCount).toBe(0);
    expect(card.viewerHasLiked).toBe(false);
  });

  it('lets callers override any field via the partial argument', () => {
    const card = createKudosCard({
      message: 'thanks!',
      likeCount: 7,
      viewerHasLiked: true,
    });
    expect(card.message).toBe('thanks!');
    expect(card.likeCount).toBe(7);
    expect(card.viewerHasLiked).toBe(true);
  });

  it('derives starLevel from kudosReceivedCount', () => {
    const user = createUserSummary({ kudosReceivedCount: 25 });
    expect(user.starLevel).toBe(2);
  });

  it('returns a cursor-paginated batch with nextCursor=null by default', () => {
    const page = createPaginatedKudos({
      items: [createKudosCard(), createKudosCard()],
      limit: 20,
    });
    expect(page.items).toHaveLength(2);
    expect(page.limit).toBe(20);
    expect(page.nextCursor).toBeNull();
  });

  it('lets callers signal more pages via an explicit nextCursor override', () => {
    const page = createPaginatedKudos({
      items: [createKudosCard()],
      limit: 1,
      nextCursor: 'cursor-2',
    });
    expect(page.nextCursor).toBe('cursor-2');
  });
});
