import { z } from 'zod';

const EventStartSchema = z
  .string()
  .datetime({ offset: true })
  .pipe(z.coerce.date());

export interface EventConfig {
  startsAt: Date | null;
  dateLabelKey: 'event.timeLabel';
  dateValue: string | null;
  venueLabelKey: 'event.venueLabel';
  venueValueKey: 'event.venue';
  liveStreamKey: 'event.liveStreamNote';
}

export function getEventConfig(): EventConfig {
  const raw = process.env.NEXT_PUBLIC_EVENT_STARTS_AT;
  const parsed = raw ? EventStartSchema.safeParse(raw) : null;
  const startsAt = parsed?.success ? parsed.data : null;

  return {
    startsAt,
    dateLabelKey: 'event.timeLabel',
    dateValue: startsAt
      ? `${String(startsAt.getDate()).padStart(2, '0')}/${String(
          startsAt.getMonth() + 1,
        ).padStart(2, '0')}/${startsAt.getFullYear()}`
      : null,
    venueLabelKey: 'event.venueLabel',
    venueValueKey: 'event.venue',
    liveStreamKey: 'event.liveStreamNote',
  };
}
