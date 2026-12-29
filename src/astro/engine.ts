import { timeReliability } from './reliability';
import { DEFAULT_CITIES } from './constants';
import { computeCharaDasha, computeVimshottariDasha, computeYoginiDasha } from './dasha';
import { computeAllDivisionalCharts } from './divisional';
import { computeAllPlanets, getKpLords, getNakshatraInfo } from './ephemeris';
import { buildInterpretations } from './interpretations';
import {
  birthProfileToUtcDate,
  computeAngles,
  computeAyanamsa,
  computeHouses,
  dateToJulianDay,
} from './timeAndAyanamsa';
import {
  computeAshtakavarga,
  computeJaiminiData,
  computeShadbala,
  detectYogasAndDoshas,
} from './strengthYogas';
import type {
  BirthProfile,
  CalculationSettings,
  FullChartResult,
  PlanetPosition,
} from './types';

export const ENGINE_VERSION = '2.0.0';
export const EPHEMERIS_SOURCE = 'astronomy-engine (MIT · Don Cross · VSOP87 / ELP2000)';

export const DEFAULT_SETTINGS: CalculationSettings = {
  ayanamsa: 'lahiri',
  nodeType: 'mean',
  houseSystem: 'whole_sign',
  yearLength: 365.2425,
  charaTradition: 'kn_rao',
  useEightKarakas: false,
};

/** Pre-seeded reference birth profiles (real calculations run dynamically at runtime) */
export const SAMPLE_PROFILES: BirthProfile[] = [
  {
    id: 'profile-varanasi-1990',
    name: 'Arjun Sharma (Reference)',
    date: '1990-05-14',
    time: '06:42',
    placeName: DEFAULT_CITIES[0].name,
    latitude: DEFAULT_CITIES[0].latitude,
    longitude: DEFAULT_CITIES[0].longitude,
    utcOffsetMinutes: DEFAULT_CITIES[0].utcOffsetMinutes,
    timezoneId: DEFAULT_CITIES[0].timezoneId,
    timezoneLabel: DEFAULT_CITIES[0].timezoneLabel,
    notes: 'Sample reference chart for exploring D1/D9/D10, Dashas, and Panchang.',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'profile-mumbai-1993',
    name: 'Meera Patel (Comparison)',
    date: '1993-11-22',
    time: '19:15',
    placeName: DEFAULT_CITIES[2].name,
    latitude: DEFAULT_CITIES[2].latitude,
    longitude: DEFAULT_CITIES[2].longitude,
    utcOffsetMinutes: DEFAULT_CITIES[2].utcOffsetMinutes,
    timezoneId: DEFAULT_CITIES[2].timezoneId,
    timezoneLabel: DEFAULT_CITIES[2].timezoneLabel,
    notes: 'Secondary sample chart for Ashtakoota matching and comparison.',
    createdAt: '2026-01-02T00:00:00.000Z',
  },
];

/** Compute a complete Vedic astrology chart from real birth data and settings */
export function computeFullChart(
  profile: BirthProfile,
  settings: CalculationSettings = DEFAULT_SETTINGS,
  referenceNow: Date = new Date()
): FullChartResult {
  const utcDate = birthProfileToUtcDate(profile);
  const jd = dateToJulianDay(utcDate);
  const ayanamsaDegrees = computeAyanamsa(jd, settings.ayanamsa);
  const angles = computeAngles(utcDate, profile.latitude, profile.longitude, ayanamsaDegrees);
  const ascendantSignIndex = Math.floor(angles.ascendantSidereal / 30);
  const ascendantDegreeInSign = angles.ascendantSidereal % 30;
  const houses = computeHouses(angles.ascendantSidereal, angles.midheavenSidereal, settings.houseSystem);

  const planets = computeAllPlanets(
    utcDate,
    jd,
    ayanamsaDegrees,
    ascendantSignIndex,
    settings.nodeType
  );

  const moon = planets.find((p) => p.id === 'Moon')!;
  const divisionalCharts = computeAllDivisionalCharts(angles.ascendantSidereal, planets);
  const vimshottariDashas = computeVimshottariDasha(
    utcDate,
    moon.siderealLongitude,
    settings.yearLength,
    referenceNow
  );
  const yoginiDashas = computeYoginiDasha(
    utcDate,
    moon.siderealLongitude,
    settings.yearLength,
    referenceNow
  );
  const charaDashas = computeCharaDasha(
    utcDate,
    ascendantSignIndex,
    planets,
    settings.charaTradition,
    settings.yearLength,
    referenceNow
  );

  const shadbala = computeShadbala(
    planets,
    angles.ascendantSidereal,
    angles.midheavenSidereal,
    utcDate
  );
  const ashtakavarga = computeAshtakavarga(planets, ascendantSignIndex);
  const yogas = detectYogasAndDoshas(planets, ascendantSignIndex);
  const jaimini = computeJaiminiData(planets, ascendantSignIndex, settings.useEightKarakas);
  const reliability = timeReliability(profile, settings, utcDate, angles.ascendantSidereal, planets);
  const interpretations = reliability.approximate ? [] : buildInterpretations(
    ascendantSignIndex,
    planets,
    shadbala,
    yogas,
    vimshottariDashas,
    divisionalCharts
  );

  return {
    reliability,
    engineVersion: ENGINE_VERSION,
    ephemerisSource: EPHEMERIS_SOURCE,
    profile,
    settings,
    utcIso: utcDate.toISOString(),
    julianDay: jd,
    gmstHours: angles.gmstHours,
    lstHours: angles.lstHours,
    ayanamsaDegrees,
    ascendantSidereal: angles.ascendantSidereal,
    ascendantTropical: angles.ascendantTropical,
    ascendantSignIndex,
    ascendantDegreeInSign,
    ascendantNakshatra: getNakshatraInfo(angles.ascendantSidereal),
    ascendantKp: getKpLords(angles.ascendantSidereal),
    midheavenSidereal: angles.midheavenSidereal,
    houses,
    planets,
    divisionalCharts,
    vimshottariDashas,
    yoginiDashas,
    charaDashas,
    shadbala,
    ashtakavarga,
    yogas,
    jaimini,
    interpretations,
  };
}

/** Compute live geocentric transits for any UTC date relative to a natal Lagna sign */
export function computeTransits(
  utcDate: Date,
  settings: CalculationSettings = DEFAULT_SETTINGS,
  natalAscSignIndex = 0
): { ayanamsaDegrees: number; julianDay: number; planets: PlanetPosition[] } {
  const jd = dateToJulianDay(utcDate);
  const ayanamsaDegrees = computeAyanamsa(jd, settings.ayanamsa);
  const planets = computeAllPlanets(utcDate, jd, ayanamsaDegrees, natalAscSignIndex, settings.nodeType);
  return { ayanamsaDegrees, julianDay: jd, planets };
}
