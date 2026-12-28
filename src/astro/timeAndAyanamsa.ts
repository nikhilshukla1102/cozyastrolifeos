import * as Astronomy from 'astronomy-engine';
import type { AyanamsaSystem, BirthProfile, HouseCusp, HouseSystem } from './types';
import { RASHIS } from './constants';

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

/** Normalize an angle into [0, 360) */
export function norm360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/** Shortest signed angular delta (a - b) in [-180, 180) */
export function signedDelta(a: number, b: number): number {
  const d = norm360(a - b + 180) - 180;
  return d;
}

/**
 * Convert local birth date/time + explicit historical UTC offset (in minutes)
 * to a UTC Date without silently substituting the browser's local timezone.
 */
export function birthProfileToUtcDate(profile: BirthProfile): Date {
  const [yStr, mStr, dStr] = profile.date.split('-');
  const timeParts = (profile.time || '12:00:00').split(':');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const hour = Number(timeParts[0] ?? 12);
  const minute = Number(timeParts[1] ?? 0);
  const second = Number(timeParts[2] ?? 0);

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    !Number.isFinite(hour) ||
    !Number.isFinite(minute) ||
    !Number.isFinite(second)
  ) {
    throw new Error('Invalid birth date or time format. Expected YYYY-MM-DD and HH:MM.');
  }

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error('Birth date or time values are out of range.');
  }

  // Date.UTC treats years 0..99 as 1900..1999; adjust explicitly
  const utcMs =
    Date.UTC(year, month - 1, day, hour, minute, second) - profile.utcOffsetMinutes * 60_000;
  const date = new Date(utcMs);
  if (year >= 0 && year < 100) {
    date.setUTCFullYear(year);
  }
  return date;
}

/** Julian Day (UT) from UTC Date (Meeus Astronomical Algorithms, Ch. 7) */
export function dateToJulianDay(date: Date): number {
  return date.getTime() / 86_400_000 + 2440587.5;
}

/** Format degrees into D° MM' SS" */
export function formatDms(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const d = Math.floor(normalized);
  const mFloat = (normalized - d) * 60;
  const m = Math.floor(mFloat);
  const s = Math.round((mFloat - m) * 60);
  const carryM = s === 60 ? 1 : 0;
  const finalS = s === 60 ? 0 : s;
  const finalM = (m + carryM) % 60;
  const finalD = d + (m + carryM === 60 ? 1 : 0);
  return `${finalD}° ${String(finalM).padStart(2, '0')}' ${String(finalS).padStart(2, '0')}"`;
}

/**
 * Compute Ayanamsa in degrees for a given Julian Day (UT).
 * References:
 * - Lahiri (Chitrapaksha / Indian Calendar Reform Committee): 23°51'25.5" at J2000.0 (JD 2451545.0),
 *   precession rate ~50.28796195"/yr (IAU 2006 / Lieske linear+quadratic approximation).
 * - Raman (B.V. Raman): ~22°27'58" at J2000.0 (offset -1.4487° from Lahiri).
 * - KP (Krishnamurti Paddhati): ~23°45'26" at J2000.0 (offset -0.101° from Lahiri).
 * - Fagan-Bradley: 24°44'12" at J2000.0.
 */
export function computeAyanamsa(jd: number, system: AyanamsaSystem): number {
  const t = (jd - 2451545.0) / 36525.0; // Julian centuries since J2000.0
  // General precession in longitude in degrees (Meeus Ch. 21)
  const precessionDeg = (5028.796195 * t + 1.1054348 * t * t) / 3600.0;

  let baseAtJ2000: number;
  switch (system) {
    case 'lahiri':
      // Official Indian Astronomical Ephemeris Chitrapaksha / Lahiri at J2000.0
      baseAtJ2000 = 23 + 51 / 60 + 11.4 / 3600;
      break;
    case 'raman':
      baseAtJ2000 = 22 + 24 / 60 + 20.0 / 3600;
      break;
    case 'kp':
      baseAtJ2000 = 23 + 45 / 60 + 26.0 / 3600;
      break;
    case 'fagan_bradley':
      baseAtJ2000 = 24 + 44 / 60 + 11.8 / 3600;
      break;
    default:
      baseAtJ2000 = 23 + 51 / 60 + 11.4 / 3600;
  }

  return baseAtJ2000 + precessionDeg;
}

/** True obliquity of the ecliptic in degrees (Meeus Ch. 22) */
export function meanObliquityDeg(jd: number): number {
  const t = (jd - 2451545.0) / 36525.0;
  const seconds = 21.448 - t * (46.815 + t * (0.00059 - t * 0.001813));
  return 23 + 26 / 60 + seconds / 3600;
}

/** Compute GMST (hours), LST (hours), Tropical Ascendant, and Midheaven (MC) */
export function computeAngles(
  utcDate: Date,
  latitudeDeg: number,
  longitudeDeg: number,
  ayanamsaDeg: number
): {
  jd: number;
  gmstHours: number;
  lstHours: number;
  ascendantTropical: number;
  ascendantSidereal: number;
  midheavenTropical: number;
  midheavenSidereal: number;
} {
  const astroTime = Astronomy.MakeTime(utcDate);
  const jd = dateToJulianDay(utcDate);
  const gmstHours = Astronomy.SiderealTime(astroTime); // 0..24 hours
  const lstHours = ((gmstHours + longitudeDeg / 15) % 24 + 24) % 24;
  const ramcRad = lstHours * 15 * DEG2RAD;
  const epsRad = meanObliquityDeg(jd) * DEG2RAD;
  const phiRad = latitudeDeg * DEG2RAD;

  // Midheaven (MC): tan(MC) = tan(RAMC) / cos(eps)
  const mcRad = Math.atan2(Math.sin(ramcRad), Math.cos(ramcRad) * Math.cos(epsRad));
  const midheavenTropical = norm360(mcRad * RAD2DEG);

  // Ascendant (Lagna): exact eastern horizon intersection with ecliptic
  // lambda_Asc = atan2(cos(RAMC), -(sin(eps)*tan(phi) + cos(eps)*sin(RAMC)))
  const y = Math.cos(ramcRad);
  const x = -(Math.sin(epsRad) * Math.tan(phiRad) + Math.cos(epsRad) * Math.sin(ramcRad));
  const ascRad = Math.atan2(y, x);
  const ascendantTropical = norm360(ascRad * RAD2DEG);

  return {
    jd,
    gmstHours,
    lstHours,
    ascendantTropical,
    ascendantSidereal: norm360(ascendantTropical - ayanamsaDeg),
    midheavenTropical,
    midheavenSidereal: norm360(midheavenTropical - ayanamsaDeg),
  };
}

/** Compute 12 house cusps for Whole Sign, Equal, or Sripati (Porphyry quadrant trisection) */
export function computeHouses(
  ascSidereal: number,
  mcSidereal: number,
  system: HouseSystem
): HouseCusp[] {
  const ascSign = Math.floor(ascSidereal / 30);
  const cusps: number[] = new Array(12).fill(0);

  if (system === 'whole_sign') {
    for (let i = 0; i < 12; i++) {
      cusps[i] = norm360((ascSign + i) * 30);
    }
  } else if (system === 'equal') {
    for (let i = 0; i < 12; i++) {
      cusps[i] = norm360(ascSidereal + i * 30);
    }
  } else {
    // Sripati (trisected quadrants between Asc/IC/Dsc/MC)
    const dsc = norm360(ascSidereal + 180);
    const ic = norm360(mcSidereal + 180);

    const arc1 = norm360(ic - ascSidereal) / 3;
    const arc2 = norm360(dsc - ic) / 3;
    const arc3 = norm360(mcSidereal - dsc) / 3;
    const arc4 = norm360(ascSidereal - mcSidereal) / 3;

    cusps[0] = ascSidereal;
    cusps[1] = norm360(ascSidereal + arc1);
    cusps[2] = norm360(ascSidereal + arc1 * 2);
    cusps[3] = ic;
    cusps[4] = norm360(ic + arc2);
    cusps[5] = norm360(ic + arc2 * 2);
    cusps[6] = dsc;
    cusps[7] = norm360(dsc + arc3);
    cusps[8] = norm360(dsc + arc3 * 2);
    cusps[9] = mcSidereal;
    cusps[10] = norm360(mcSidereal + arc4);
    cusps[11] = norm360(mcSidereal + arc4 * 2);
  }

  return cusps.map((lon, idx) => {
    const signIndex = Math.floor(norm360(lon) / 30);
    return {
      house: idx + 1,
      signIndex,
      signName: RASHIS[signIndex].name,
      degreeInSign: norm360(lon) % 30,
      siderealLongitude: norm360(lon),
      midLongitude: system === 'whole_sign' ? norm360(lon + 15) : norm360(lon + 15),
      lord: RASHIS[signIndex].lord,
    };
  });
}

/** Format UTC offset minutes as UTC+05:30 / UTC-08:00 */
export function formatUtcOffset(minutes: number): string {
  const sign = minutes >= 0 ? '+' : '-';
  const abs = Math.abs(Math.round(minutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
