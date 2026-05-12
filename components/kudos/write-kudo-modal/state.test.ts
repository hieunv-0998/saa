import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserSummary } from '@/types/kudos';
import {
  cooldownSecondsRemaining,
  formReducer,
  hasFailedUploads,
  hasInFlightUploads,
  initialFormState,
  isSubmitDisabled,
  type FormState,
} from './state';

const RECIPIENT: UserSummary = {
  id: '11111111-1111-4111-9111-111111111111',
  fullName: 'Đỗ Hoàng Hiệp',
  avatarUrl: null,
  department: null,
  kudosReceivedCount: 0,
  starLevel: 0,
};
const TAG_A = '22222222-2222-4222-9222-222222222222';
const TAG_B = '33333333-3333-4333-9333-333333333333';

/** Returns a valid-everything form state — used as the baseline for
 *  `isSubmitDisabled` tests; each variant toggles one field. */
const valid = (): FormState => ({
  ...initialFormState,
  recipientId: RECIPIENT.id,
  recipientLabel: RECIPIENT.fullName,
  message: 'Thanks!',
  hashtagIds: [TAG_A],
});

describe('formReducer — SET_RECIPIENT', () => {
  it('captures id + display name', () => {
    const next = formReducer(initialFormState, {
      type: 'SET_RECIPIENT',
      recipient: RECIPIENT,
    });
    expect(next.recipientId).toBe(RECIPIENT.id);
    expect(next.recipientLabel).toBe(RECIPIENT.fullName);
  });

  it('clears both fields on null', () => {
    const next = formReducer(valid(), {
      type: 'SET_RECIPIENT',
      recipient: null,
    });
    expect(next.recipientId).toBeNull();
    expect(next.recipientLabel).toBe('');
  });
});

describe('formReducer — hashtags (US8)', () => {
  it('adds the first hashtag', () => {
    const next = formReducer(initialFormState, {
      type: 'ADD_HASHTAG',
      hashtagId: TAG_A,
    });
    expect(next.hashtagIds).toEqual([TAG_A]);
  });

  it('ignores duplicate adds (spec edge: duplicate hashtag)', () => {
    let s = formReducer(initialFormState, { type: 'ADD_HASHTAG', hashtagId: TAG_A });
    s = formReducer(s, { type: 'ADD_HASHTAG', hashtagId: TAG_A });
    expect(s.hashtagIds).toEqual([TAG_A]);
  });

  it('caps at 5 hashtags (spec ID-17 / ID-53)', () => {
    const tags = Array.from(
      { length: 6 },
      (_, i) => `0000000${i}-1111-4111-9111-111111111111`,
    );
    let s = initialFormState;
    for (const id of tags) {
      s = formReducer(s, { type: 'ADD_HASHTAG', hashtagId: id });
    }
    expect(s.hashtagIds.length).toBe(5);
  });

  it('removes a chip by id (spec ID-36)', () => {
    let s = formReducer(initialFormState, { type: 'ADD_HASHTAG', hashtagId: TAG_A });
    s = formReducer(s, { type: 'ADD_HASHTAG', hashtagId: TAG_B });
    s = formReducer(s, { type: 'REMOVE_HASHTAG', hashtagId: TAG_A });
    expect(s.hashtagIds).toEqual([TAG_B]);
  });
});

describe('formReducer — image lifecycle', () => {
  const controller = () => new AbortController();

  it('starts an upload', () => {
    const ctrl = controller();
    const next = formReducer(initialFormState, {
      type: 'IMAGE_UPLOAD_START',
      id: 'a',
      controller: ctrl,
    });
    expect(next.images).toHaveLength(1);
    expect(next.images[0]).toMatchObject({ id: 'a', status: 'uploading' });
    expect(next.images[0].controller).toBe(ctrl);
  });

  it('refuses a 6th upload (FR-007 / spec ID-20 / ID-54)', () => {
    let s = initialFormState;
    for (let i = 0; i < 5; i++) {
      s = formReducer(s, {
        type: 'IMAGE_UPLOAD_START',
        id: `img-${i}`,
        controller: controller(),
      });
    }
    const next = formReducer(s, {
      type: 'IMAGE_UPLOAD_START',
      id: 'img-6',
      controller: controller(),
    });
    expect(next).toBe(s); // unchanged
  });

  it('transitions uploading → ready on OK', () => {
    let s = formReducer(initialFormState, {
      type: 'IMAGE_UPLOAD_START',
      id: 'a',
      controller: controller(),
    });
    s = formReducer(s, {
      type: 'IMAGE_UPLOAD_OK',
      id: 'a',
      storagePath: 'sender/a.png',
    });
    expect(s.images[0].status).toBe('ready');
    expect(s.images[0].storagePath).toBe('sender/a.png');
  });

  it('transitions uploading → failed on FAIL', () => {
    let s = formReducer(initialFormState, {
      type: 'IMAGE_UPLOAD_START',
      id: 'a',
      controller: controller(),
    });
    s = formReducer(s, { type: 'IMAGE_UPLOAD_FAIL', id: 'a' });
    expect(s.images[0].status).toBe('failed');
  });

  it('removes an image by id (spec ID-39)', () => {
    let s = formReducer(initialFormState, {
      type: 'IMAGE_UPLOAD_START',
      id: 'a',
      controller: controller(),
    });
    s = formReducer(s, {
      type: 'IMAGE_UPLOAD_START',
      id: 'b',
      controller: controller(),
    });
    s = formReducer(s, { type: 'IMAGE_REMOVE', id: 'a' });
    expect(s.images).toHaveLength(1);
    expect(s.images[0].id).toBe('b');
  });
});

describe('formReducer — anonymous toggle (US6 / FR-010)', () => {
  it('toggles on then off', () => {
    let s = formReducer(initialFormState, { type: 'TOGGLE_ANONYMOUS' });
    expect(s.anonymous).toBe(true);
    s = formReducer(s, { type: 'TOGGLE_ANONYMOUS' });
    expect(s.anonymous).toBe(false);
  });

  it('clears the name when toggling off (so re-toggling on starts fresh)', () => {
    let s = formReducer(initialFormState, { type: 'TOGGLE_ANONYMOUS' });
    s = formReducer(s, { type: 'SET_ANON_NAME', name: 'A name' });
    s = formReducer(s, { type: 'TOGGLE_ANONYMOUS' });
    expect(s.anonymousDisplayName).toBe('');
  });

  it('truncates names beyond ANON_DISPLAY_NAME_MAX_LENGTH', () => {
    const long = 'x'.repeat(60);
    const s = formReducer(initialFormState, { type: 'SET_ANON_NAME', name: long });
    expect(s.anonymousDisplayName.length).toBe(50);
  });
});

describe('formReducer — submit lifecycle', () => {
  it('SUBMIT_START flips to pending and clears the previous error', () => {
    const s = formReducer(
      { ...valid(), lastErrorCode: 'mention_unknown' },
      { type: 'SUBMIT_START' },
    );
    expect(s.submitStatus).toBe('pending');
    expect(s.lastErrorCode).toBeNull();
  });

  it('SUBMIT_OK resets the entire form', () => {
    const s = formReducer(valid(), { type: 'SUBMIT_OK' });
    expect(s).toEqual(initialFormState);
  });

  it('SUBMIT_ERROR returns to idle + records the code (non-rate-limit)', () => {
    const s = formReducer(
      { ...valid(), submitStatus: 'pending' },
      { type: 'SUBMIT_ERROR', code: 'recipient_unknown' },
    );
    expect(s.submitStatus).toBe('idle');
    expect(s.lastErrorCode).toBe('recipient_unknown');
  });

  it('SUBMIT_ERROR with code=rate_limited enters cooldown', () => {
    const until = Date.now() + 60_000;
    const s = formReducer(
      { ...valid(), submitStatus: 'pending' },
      { type: 'SUBMIT_ERROR', code: 'rate_limited', cooldownUntil: until },
    );
    expect(s.submitStatus).toBe('cooldown');
    expect(s.cooldownUntil).toBe(until);
  });
});

describe('formReducer — COOLDOWN_TICK', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-12T10:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('exits cooldown once cooldownUntil has passed', () => {
    const past = Date.now() - 1000;
    const s = formReducer(
      { ...valid(), submitStatus: 'cooldown', cooldownUntil: past },
      { type: 'COOLDOWN_TICK' },
    );
    expect(s.submitStatus).toBe('idle');
    expect(s.cooldownUntil).toBeNull();
  });

  it('no-op while cooldown is still active', () => {
    const future = Date.now() + 30_000;
    const state: FormState = {
      ...valid(),
      submitStatus: 'cooldown',
      cooldownUntil: future,
    };
    const next = formReducer(state, { type: 'COOLDOWN_TICK' });
    expect(next).toBe(state);
  });
});

describe('isSubmitDisabled selector', () => {
  it('disables when any required field is missing', () => {
    expect(isSubmitDisabled(initialFormState)).toBe(true);
    expect(isSubmitDisabled({ ...valid(), recipientId: null })).toBe(true);
    expect(isSubmitDisabled({ ...valid(), message: '' })).toBe(true);
    expect(isSubmitDisabled({ ...valid(), hashtagIds: [] })).toBe(true);
  });

  it('enables when all 3 required fields are filled', () => {
    expect(isSubmitDisabled(valid())).toBe(false);
  });

  it('disables while submit is pending', () => {
    expect(isSubmitDisabled({ ...valid(), submitStatus: 'pending' })).toBe(true);
  });

  it('disables while in cooldown', () => {
    expect(isSubmitDisabled({ ...valid(), submitStatus: 'cooldown' })).toBe(true);
  });

  it('disables while any image is still uploading', () => {
    const ctrl = new AbortController();
    expect(
      isSubmitDisabled({
        ...valid(),
        images: [{ id: 'a', storagePath: '', status: 'uploading', controller: ctrl }],
      }),
    ).toBe(true);
  });

  it('disables while any image is in failed state', () => {
    expect(
      isSubmitDisabled({
        ...valid(),
        images: [{ id: 'a', storagePath: 'sender/a.png', status: 'failed' }],
      }),
    ).toBe(true);
  });

  it('enables with images all in ready state', () => {
    expect(
      isSubmitDisabled({
        ...valid(),
        images: [{ id: 'a', storagePath: 'sender/a.png', status: 'ready' }],
      }),
    ).toBe(false);
  });

  it('disables when anonymous=true but name is empty (FR-010 refine)', () => {
    expect(
      isSubmitDisabled({ ...valid(), anonymous: true, anonymousDisplayName: '' }),
    ).toBe(true);
  });

  it('enables when anonymous=true with a non-empty name', () => {
    expect(
      isSubmitDisabled({
        ...valid(),
        anonymous: true,
        anonymousDisplayName: 'Anon',
      }),
    ).toBe(false);
  });
});

describe('hasInFlightUploads / hasFailedUploads', () => {
  it('returns true while any image is in `uploading` status', () => {
    const ctrl = new AbortController();
    const s: FormState = {
      ...initialFormState,
      images: [
        { id: 'a', storagePath: '', status: 'uploading', controller: ctrl },
      ],
    };
    expect(hasInFlightUploads(s)).toBe(true);
    expect(hasFailedUploads(s)).toBe(false);
  });

  it('returns true while any image is in `failed` status', () => {
    const s: FormState = {
      ...initialFormState,
      images: [{ id: 'a', storagePath: 'x', status: 'failed' }],
    };
    expect(hasFailedUploads(s)).toBe(true);
    expect(hasInFlightUploads(s)).toBe(false);
  });
});

describe('cooldownSecondsRemaining', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-12T10:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('returns 0 when not in cooldown', () => {
    expect(cooldownSecondsRemaining(valid())).toBe(0);
  });

  it('returns ceil((cooldownUntil - now) / 1000)', () => {
    const s: FormState = {
      ...valid(),
      submitStatus: 'cooldown',
      cooldownUntil: Date.now() + 45_500,
    };
    expect(cooldownSecondsRemaining(s)).toBe(46);
  });

  it('clamps to 0 when cooldownUntil has passed', () => {
    const s: FormState = {
      ...valid(),
      submitStatus: 'cooldown',
      cooldownUntil: Date.now() - 1000,
    };
    expect(cooldownSecondsRemaining(s)).toBe(0);
  });
});
