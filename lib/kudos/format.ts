/**
 * Pure timestamp formatters for the Sun* Kudos board.
 *
 * `formatKudosTimestamp` matches the spec's card timestamp format
 * (`HH:mm - MM/DD/YYYY`, e.g. `10:00 - 10/30/2025`).
 * `formatTickerTimestamp` matches the activity ticker row format
 * (`HH:MMPM`, e.g. `08:30PM`).
 */

const TWO = (n: number) => n.toString().padStart(2, '0');

export function formatKudosTimestamp(input: Date | string | number): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  const hours = TWO(date.getHours());
  const minutes = TWO(date.getMinutes());
  const month = TWO(date.getMonth() + 1);
  const day = TWO(date.getDate());
  const year = date.getFullYear();
  return `${hours}:${minutes} - ${month}/${day}/${year}`;
}

export function formatTickerTimestamp(input: Date | string | number): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  const rawHours = date.getHours();
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const hours12 = rawHours % 12 === 0 ? 12 : rawHours % 12;
  return `${TWO(hours12)}:${TWO(date.getMinutes())}${period}`;
}
