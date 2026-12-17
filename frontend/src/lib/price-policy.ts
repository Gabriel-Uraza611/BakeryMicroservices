const WORKDAY_START_MINUTES = 6 * 60;
const WORKDAY_END_MINUTES = 20 * 60;

export function isPriceChangeAllowed(now = new Date()) {
  const timeParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const hour = Number(timeParts.find((part) => part.type === 'hour')?.value);
  const minute = Number(timeParts.find((part) => part.type === 'minute')?.value);
  const currentMinutes = hour * 60 + minute;

  return currentMinutes < WORKDAY_START_MINUTES || currentMinutes >= WORKDAY_END_MINUTES;
}
