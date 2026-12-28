import * as Astronomy from 'astronomy-engine';
import { getNakshatraInfo } from './ephemeris';
import { computeAyanamsa, dateToJulianDay, norm360 } from './timeAndAyanamsa';
import type { AyanamsaSystem, ClassicalPlanetId, PanchangResult } from './types';

const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasya',
];

const YOGA_NAMES = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula',
  'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyana',
  'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti',
];

const KARANA_REPEAT = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'];

const VARAS: Array<{ name: string; sanskrit: string; lord: ClassicalPlanetId }> = [
  { name: 'Sunday', sanskrit: 'Ravivara', lord: 'Sun' },
  { name: 'Monday', sanskrit: 'Somavara', lord: 'Moon' },
  { name: 'Tuesday', sanskrit: 'Mangalavara', lord: 'Mars' },
  { name: 'Wednesday', sanskrit: 'Budhavara', lord: 'Mercury' },
  { name: 'Thursday', sanskrit: 'Guruvara', lord: 'Jupiter' },
  { name: 'Friday', sanskrit: 'Shukravara', lord: 'Venus' },
  { name: 'Saturday', sanskrit: 'Shanivara', lord: 'Saturn' },
];

// 1-indexed 8th slot of daytime for Rahu Kaal, Yamaganda, Gulika Kaal by weekday (0=Sun..6=Sat)
const RAHU_SEGMENT = [8, 2, 7, 5, 6, 4, 3];
const YAMA_SEGMENT = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_SEGMENT = [7, 6, 5, 4, 3, 2, 1];

/** Compare fractions of daylight before clock rounding, with exclusive end times. */
export function overlapsCaution(weekday: number, index: number, divisions: number) {
  return [RAHU_SEGMENT[weekday], YAMA_SEGMENT[weekday]].some(segment =>
    index * 8 < segment * divisions && (index + 1) * 8 > (segment - 1) * divisions
  );
}

// Day Choghadiya starting ruler index per weekday (Sun=0..Sat=6)
const CHOG_NAMES: Array<{ name: string; quality: 'Auspicious' | 'Neutral' | 'Cautious' }> = [
  { name: 'Udveg', quality: 'Cautious' },
  { name: 'Char', quality: 'Neutral' },
  { name: 'Labh', quality: 'Auspicious' },
  { name: 'Amrit', quality: 'Auspicious' },
  { name: 'Kaal', quality: 'Cautious' },
  { name: 'Shubh', quality: 'Auspicious' },
  { name: 'Rog', quality: 'Cautious' },
];
const CHOG_DAY_START = [0, 3, 6, 2, 5, 1, 4];

function formatLocalTime(utcDate: Date, offsetMinutes: number): string {
  const local = new Date(utcDate.getTime() + offsetMinutes * 60_000);
  const h = local.getUTCHours();
  const m = local.getUTCMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
}

function formatRange(startMs: number, endMs: number, offsetMinutes: number): string {
  return `${formatLocalTime(new Date(startMs), offsetMinutes)} – ${formatLocalTime(new Date(endMs), offsetMinutes)}`;
}

/**
 * Compute real location-aware daily Panchang using astronomy-engine SearchRiseSet.
 */
export function computePanchang(
  dateYmd: string,
  latitude: number,
  longitude: number,
  utcOffsetMinutes: number,
  placeName: string,
  ayanamsaSystem: AyanamsaSystem = 'lahiri'
): PanchangResult {
  const [y, m, d] = dateYmd.split('-').map(Number);
  // Anchor search at local midnight converted to UTC
  const localMidnightUtcMs = Date.UTC(y, m - 1, d, 0, 0, 0) - utcOffsetMinutes * 60_000;
  const searchStart = new Date(localMidnightUtcMs);

  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const sunriseEv = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, searchStart, 1);
  const sunsetEv = Astronomy.SearchRiseSet(
    Astronomy.Body.Sun,
    observer,
    -1,
    sunriseEv ? sunriseEv.date : searchStart,
    1
  );

  // Use sunrise instant for Vedic day Panchang (or 06:00 local if polar day/night)
  const calcUtc = sunriseEv ? sunriseEv.date : new Date(localMidnightUtcMs + 6 * 3_600_000);
  const jd = dateToJulianDay(calcUtc);
  const ayanamsaDeg = computeAyanamsa(jd, ayanamsaSystem);

  const tAstro = Astronomy.MakeTime(calcUtc);
  const sunVec = Astronomy.GeoVector(Astronomy.Body.Sun, tAstro, true);
  const sunTrop = norm360(Astronomy.Ecliptic(sunVec).elon);
  const moonTrop = norm360(Astronomy.EclipticGeoMoon(tAstro).lon);

  const sunSidereal = norm360(sunTrop - ayanamsaDeg);
  const moonSidereal = norm360(moonTrop - ayanamsaDeg);

  // Tithi: elongation / 12°
  const elongation = norm360(moonTrop - sunTrop);
  const tithiIndex0 = Math.floor(elongation / 12); // 0..29
  const tithiPct = ((elongation % 12) / 12) * 100;

  // Nakshatra of Moon
  const nakshatra = getNakshatraInfo(moonSidereal);

  // Yoga: (sunSid + moonSid) / (360/27)
  const yogaSum = norm360(sunSidereal + moonSidereal);
  const yogaSpan = 360 / 27;
  const yogaIndex = Math.floor(yogaSum / yogaSpan);
  const yogaPct = ((yogaSum % yogaSpan) / yogaSpan) * 100;

  // Karana: half-tithi (60 per lunar month)
  const karanaNum = Math.floor(elongation / 6); // 0..59
  let karanaName: string;
  if (karanaNum === 0) karanaName = 'Kimstughna';
  else if (karanaNum === 57) karanaName = 'Shakuni';
  else if (karanaNum === 58) karanaName = 'Chatushpada';
  else if (karanaNum === 59) karanaName = 'Naga';
  else karanaName = KARANA_REPEAT[(karanaNum - 1) % 7];

  const localDayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const varaMeta = VARAS[localDayOfWeek];

  // Sunrise/sunset segment muhurats
  const srMs = sunriseEv ? sunriseEv.date.getTime() : localMidnightUtcMs + 6 * 3_600_000;
  const ssMs = sunsetEv ? sunsetEv.date.getTime() : localMidnightUtcMs + 18 * 3_600_000;
  const dayLen = Math.max(3_600_000, ssMs - srMs);
  const seg8 = dayLen / 8;
  const seg15 = dayLen / 15;

  const rIdx = RAHU_SEGMENT[localDayOfWeek] - 1;
  const yIdx = YAMA_SEGMENT[localDayOfWeek] - 1;
  const gIdx = GULIKA_SEGMENT[localDayOfWeek] - 1;

  const choghadiyaDay = Array.from({ length: 8 }, (_, idx) => {
    const ch = CHOG_NAMES[(CHOG_DAY_START[localDayOfWeek] + idx) % 7];
    return {
      name: ch.name,
      quality: ch.quality,
      timeRange: formatRange(srMs + idx * seg8, srMs + (idx + 1) * seg8, utcOffsetMinutes),
    };
  });

  return {
    dateLabel: dateYmd,
    placeName,
    latitude,
    longitude,
    ayanamsaDegrees: ayanamsaDeg,
    vara: { index: localDayOfWeek, ...varaMeta },
    tithi: {
      index: tithiIndex0 + 1,
      name: TITHI_NAMES[tithiIndex0],
      paksha: tithiIndex0 < 15 ? 'Shukla Paksha' : 'Krishna Paksha',
      percentElapsed: Number(tithiPct.toFixed(1)),
    },
    nakshatra,
    yoga: {
      index: yogaIndex + 1,
      name: YOGA_NAMES[yogaIndex % 27],
      percentElapsed: Number(yogaPct.toFixed(1)),
    },
    karana: {
      index: karanaNum + 1,
      name: karanaName,
      isVishti: karanaName === 'Vishti',
    },
    sunriseIso: sunriseEv ? sunriseEv.date.toISOString() : null,
    sunsetIso: sunsetEv ? sunsetEv.date.toISOString() : null,
    sunriseLocal: sunriseEv ? formatLocalTime(sunriseEv.date, utcOffsetMinutes) : 'Polar / N/A',
    sunsetLocal: sunsetEv ? formatLocalTime(sunsetEv.date, utcOffsetMinutes) : 'Polar / N/A',
    rahuKaal: formatRange(srMs + rIdx * seg8, srMs + (rIdx + 1) * seg8, utcOffsetMinutes),
    yamaganda: formatRange(srMs + yIdx * seg8, srMs + (yIdx + 1) * seg8, utcOffsetMinutes),
    gulikaKaal: formatRange(srMs + gIdx * seg8, srMs + (gIdx + 1) * seg8, utcOffsetMinutes),
    abhijitMuhurat: formatRange(srMs + 7 * seg15, srMs + 8 * seg15, utcOffsetMinutes),
    choghadiyaDay,
    sunSidereal,
    moonSidereal,
  };
}
