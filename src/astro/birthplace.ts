import lookupTimezone from '@photostructure/tz-lookup';
import { formatUtcOffset } from './timeAndAyanamsa';

export interface Birthplace {
  placeName: string;
  latitude: number;
  longitude: number;
  manualOffset?: number;
}

export function validCoordinates(latitude: number, longitude: number) {
  return Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
    Number.isFinite(longitude) && Math.abs(longitude) <= 180;
}

// A local birth time is a wall clock reading, not a UTC instant. Check the offsets
// on either side of a possible clock change and verify which one maps back to it.
function offsetAtBirth(timeZone: string, date: string, time: string) {
  const wallTime = Date.parse(`${date}T${time || '12:00'}Z`);
  if (!Number.isFinite(wallTime)) return NaN;

  const formatter = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' });
  function offsetAt(instant: number) {
    const zone = formatter.formatToParts(instant).find(part => part.type === 'timeZoneName')?.value;
    if (zone === 'GMT') return 0;
    const match = zone?.match(/^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (!match) return NaN;
    return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 3600 + Number(match[3]) * 60 + Number(match[4] || 0));
  }

  const day = 86_400_000;
  const candidates = new Set([offsetAt(wallTime - day), offsetAt(wallTime + day)]);
  const matches = [...candidates].filter(offset =>
    Number.isFinite(offset) && offsetAt(wallTime - offset * 1000) === offset
  );
  // A skipped or repeated local time needs an explicit offset from the user.
  return matches.length === 1 ? Math.round(matches[0] / 60) : NaN;
}

export function birthplaceTimezone(place: Birthplace, date: string, time: string) {
  let timezoneId = '';
  let utcOffsetMinutes = place.manualOffset ?? NaN;
  if (validCoordinates(place.latitude, place.longitude)) {
    try {
      timezoneId = lookupTimezone(place.latitude, place.longitude);
      if (place.manualOffset === undefined) utcOffsetMinutes = offsetAtBirth(timezoneId, date, time);
    } catch {
      // A browser may not know a recently introduced zone. Keep manual entry available.
    }
  }

  const timezoneLabel = Number.isFinite(utcOffsetMinutes)
    ? `${place.manualOffset !== undefined ? 'Manual' : timezoneId} (${formatUtcOffset(utcOffsetMinutes)})`
    : 'Check the birth date and time or enter the UTC offset manually.';
  return { timezoneId: timezoneId || 'Manual', utcOffsetMinutes, timezoneLabel };
}
