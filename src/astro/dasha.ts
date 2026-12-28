import {
  OWN_SIGNS,
  RASHIS,
  VIMSHOTTARI_ORDER,
  VIMSHOTTARI_YEARS,
  YOGINI_ORDER,
} from './constants';
import { getNakshatraInfo } from './ephemeris';
import type {
  CharaTradition,
  ClassicalPlanetId,
  DashaNode,
  DashaYearConvention,
  PlanetPosition,
} from './types';

const MS_PER_DAY = 86_400_000;

function addYears(baseMs: number, years: number, yearLength: DashaYearConvention): number {
  return baseMs + years * yearLength * MS_PER_DAY;
}

/**
 * Compute Vimshottari Dasha (120-year cycle) up to Pratyantardasha (Level 3).
 * Exact birth balance is derived from the Moon's remaining fraction in its Nakshatra.
 */
export function computeVimshottariDasha(
  birthUtc: Date,
  moonSiderealLon: number,
  yearLength: DashaYearConvention = 365.2425,
  referenceNow: Date = new Date()
): DashaNode[] {
  const nak = getNakshatraInfo(moonSiderealLon);
  const startLord = nak.lord;
  const startIdx = VIMSHOTTARI_ORDER.indexOf(startLord);
  const remainingFraction = Math.max(0, Math.min(1, 1 - nak.fractionElapsed));

  const nowMs = referenceNow.getTime();
  const birthMs = birthUtc.getTime();

  // Compute full starting Mahadasha start time prior to birth so Antardashas align cleanly
  const firstMahaFullYears = VIMSHOTTARI_YEARS[startLord];
  let cursorMs = birthMs - (1 - remainingFraction) * firstMahaFullYears * yearLength * MS_PER_DAY;

  const mahadashas: DashaNode[] = [];

  for (let i = 0; i < 9; i++) {
    const mLord = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const mYears = VIMSHOTTARI_YEARS[mLord];
    const mStartMs = cursorMs;
    const mEndMs = addYears(mStartMs, mYears, yearLength);
    cursorMs = mEndMs;

    // Antardashas (Bhuktis)
    const antars: DashaNode[] = [];
    let aCursor = mStartMs;
    for (let j = 0; j < 9; j++) {
      const aLord = VIMSHOTTARI_ORDER[(startIdx + i + j) % 9];
      const aYears = (mYears * VIMSHOTTARI_YEARS[aLord]) / 120;
      const aStartMs = aCursor;
      const aEndMs = addYears(aStartMs, aYears, yearLength);
      aCursor = aEndMs;

      // Pratyantardashas (Level 3)
      const pratyantars: DashaNode[] = [];
      let pCursor = aStartMs;
      for (let k = 0; k < 9; k++) {
        const pLord = VIMSHOTTARI_ORDER[(startIdx + i + j + k) % 9];
        const pYears = (aYears * VIMSHOTTARI_YEARS[pLord]) / 120;
        const pStartMs = pCursor;
        const pEndMs = addYears(pStartMs, pYears, yearLength);
        pCursor = pEndMs;

        pratyantars.push({
          system: 'vimshottari',
          level: 3,
          lord: pLord,
          startDate: new Date(pStartMs).toISOString(),
          endDate: new Date(pEndMs).toISOString(),
          durationYears: pYears,
          isCurrent: nowMs >= pStartMs && nowMs < pEndMs,
        });
      }

      antars.push({
        system: 'vimshottari',
        level: 2,
        lord: aLord,
        startDate: new Date(aStartMs).toISOString(),
        endDate: new Date(aEndMs).toISOString(),
        durationYears: aYears,
        isCurrent: nowMs >= aStartMs && nowMs < aEndMs,
        children: pratyantars,
      });
    }

    mahadashas.push({
      system: 'vimshottari',
      level: 1,
      lord: mLord,
      startDate: new Date(i === 0 ? birthMs : mStartMs).toISOString(),
      endDate: new Date(mEndMs).toISOString(),
      durationYears: i === 0 ? mYears * remainingFraction : mYears,
      isCurrent: nowMs >= (i === 0 ? birthMs : mStartMs) && nowMs < mEndMs,
      children: antars,
    });
  }

  return mahadashas;
}

/**
 * Compute Yogini Dasha (36-year cycle, repeated across 3 cycles = 108 years).
 * Starting Yogini = (Moon Nakshatra number (1..27) + 3) mod 8 (0 -> 8 Sankata).
 */
export function computeYoginiDasha(
  birthUtc: Date,
  moonSiderealLon: number,
  yearLength: DashaYearConvention = 365.2425,
  referenceNow: Date = new Date()
): DashaNode[] {
  const nak = getNakshatraInfo(moonSiderealLon);
  // Classical BPHS rule: (Nakshatra number 1..27 + 3) mod 8; 1-based -> 0-based index
  const startIdx = (nak.index + 1 + 3 - 1) % 8;
  const remainingFraction = Math.max(0, Math.min(1, 1 - nak.fractionElapsed));
  const birthMs = birthUtc.getTime();
  const nowMs = referenceNow.getTime();

  const first = YOGINI_ORDER[startIdx];
  let cursorMs = birthMs - (1 - remainingFraction) * first.years * yearLength * MS_PER_DAY;
  const result: DashaNode[] = [];

  for (let i = 0; i < 24; i++) {
    const y = YOGINI_ORDER[(startIdx + i) % 8];
    const startMs = cursorMs;
    const endMs = addYears(startMs, y.years, yearLength);
    cursorMs = endMs;

    const displayStart = i === 0 ? birthMs : startMs;
    const antars: DashaNode[] = [];
    let aCursor = startMs;
    for (let j = 0; j < 8; j++) {
      const ay = YOGINI_ORDER[(startIdx + i + j) % 8];
      const aYears = (y.years * ay.years) / 36;
      const aStart = aCursor;
      const aEnd = addYears(aStart, aYears, yearLength);
      aCursor = aEnd;
      antars.push({
        system: 'yogini',
        level: 2,
        lord: `${ay.name} (${ay.lord})`,
        startDate: new Date(aStart).toISOString(),
        endDate: new Date(aEnd).toISOString(),
        durationYears: aYears,
        isCurrent: nowMs >= aStart && nowMs < aEnd,
      });
    }

    result.push({
      system: 'yogini',
      level: 1,
      lord: `${y.name} (${y.lord})`,
      startDate: new Date(displayStart).toISOString(),
      endDate: new Date(endMs).toISOString(),
      durationYears: i === 0 ? y.years * remainingFraction : y.years,
      isCurrent: nowMs >= displayStart && nowMs < endMs,
      children: antars,
    });
  }

  return result;
}

/**
 * Compute Jaimini Chara Dasha (sign-based Dasha).
 * Explicitly supports both K.N. Rao (recommended 7-lord dual-rule) and Parashara traditions.
 */
export function computeCharaDasha(
  birthUtc: Date,
  ascSignIndex: number,
  planets: PlanetPosition[],
  tradition: CharaTradition = 'kn_rao',
  yearLength: DashaYearConvention = 365.2425,
  referenceNow: Date = new Date()
): DashaNode[] {
  const planetById = new Map<string, PlanetPosition>();
  for (const p of planets) planetById.set(p.id, p);

  // Savya (direct) vs Apasavya (reverse) progression determined by 9th sign from Lagna
  const ninthSign = (ascSignIndex + 8) % 12;
  const directSigns = [0, 1, 2, 6, 7, 8]; // Aries, Taurus, Gemini, Libra, Scorpio, Sagittarius
  const isDirect = directSigns.includes(ninthSign);

  // Determine co-lord selection for Scorpio (Mars/Ketu) and Aquarius (Saturn/Rahu)
  const getStrongerLordSign = (signIdx: number): number => {
    const primaryLord: ClassicalPlanetId = RASHIS[signIdx].lord;
    if (signIdx === 7) {
      // Scorpio: Mars vs Ketu
      const mars = planetById.get('Mars');
      const ketu = planetById.get('Ketu');
      if (!mars || !ketu) return 0;
      const marsCount = planets.filter((p) => p.signIndex === mars.signIndex && p.id !== 'Uranus' && p.id !== 'Neptune' && p.id !== 'Pluto').length;
      const ketuCount = planets.filter((p) => p.signIndex === ketu.signIndex && p.id !== 'Uranus' && p.id !== 'Neptune' && p.id !== 'Pluto').length;
      if (ketuCount > marsCount) return ketu.signIndex;
      if (marsCount > ketuCount) return mars.signIndex;
      return mars.degreeInSign >= ketu.degreeInSign ? mars.signIndex : ketu.signIndex;
    }
    if (signIdx === 10) {
      // Aquarius: Saturn vs Rahu
      const saturn = planetById.get('Saturn');
      const rahu = planetById.get('Rahu');
      if (!saturn || !rahu) return 0;
      const sCount = planets.filter((p) => p.signIndex === saturn.signIndex && p.id !== 'Uranus' && p.id !== 'Neptune' && p.id !== 'Pluto').length;
      const rCount = planets.filter((p) => p.signIndex === rahu.signIndex && p.id !== 'Uranus' && p.id !== 'Neptune' && p.id !== 'Pluto').length;
      if (rCount > sCount) return rahu.signIndex;
      if (sCount > rCount) return saturn.signIndex;
      return saturn.degreeInSign >= rahu.degreeInSign ? saturn.signIndex : rahu.signIndex;
    }
    return planetById.get(primaryLord)?.signIndex ?? signIdx;
  };

  const countDuration = (signIdx: number): number => {
    const lordSign = getStrongerLordSign(signIdx);
    const signCountForward = directSigns.includes(signIdx);
    if (lordSign === signIdx) {
      // Lord in own sign -> 12 years
      return 12;
    }
    const rawCount = signCountForward
      ? (lordSign - signIdx + 12) % 12
      : (signIdx - lordSign + 12) % 12;
    if (tradition === 'kn_rao') {
      return rawCount === 0 ? 12 : rawCount;
    }
    // Parashara adds +1 adjustment when lord is exalted/debilitated in certain schools; keep baseline transparent
    const primaryLord = RASHIS[signIdx].lord;
    const lordPos = planetById.get(primaryLord);
    let yrs = rawCount === 0 ? 12 : rawCount;
    if (lordPos?.dignity === 'Exalted') yrs = Math.min(12, yrs + 1);
    else if (lordPos?.dignity === 'Debilitated') yrs = Math.max(1, yrs - 1);
    else if (OWN_SIGNS[primaryLord]?.includes(lordSign)) yrs = 12;
    return yrs;
  };

  let cursorMs = birthUtc.getTime();
  const nowMs = referenceNow.getTime();
  const dashas: DashaNode[] = [];

  for (let i = 0; i < 12; i++) {
    const signIdx = isDirect ? (ascSignIndex + i) % 12 : (ascSignIndex - i + 12) % 12;
    const years = countDuration(signIdx);
    const startMs = cursorMs;
    const endMs = addYears(startMs, years, yearLength);
    cursorMs = endMs;

    // 12 Antardashas inside each Chara Mahadasha (equal 1/12 duration)
    const antars: DashaNode[] = [];
    const subYears = years / 12;
    let aCursor = startMs;
    for (let j = 0; j < 12; j++) {
      const aSign = isDirect ? (signIdx + j) % 12 : (signIdx - j + 12) % 12;
      const aStart = aCursor;
      const aEnd = addYears(aStart, subYears, yearLength);
      aCursor = aEnd;
      antars.push({
        system: 'chara',
        level: 2,
        lord: `${RASHIS[aSign].name} (${RASHIS[aSign].sanskrit})`,
        signIndex: aSign,
        startDate: new Date(aStart).toISOString(),
        endDate: new Date(aEnd).toISOString(),
        durationYears: subYears,
        isCurrent: nowMs >= aStart && nowMs < aEnd,
      });
    }

    dashas.push({
      system: 'chara',
      level: 1,
      lord: `${RASHIS[signIdx].name} (${RASHIS[signIdx].sanskrit})`,
      signIndex: signIdx,
      startDate: new Date(startMs).toISOString(),
      endDate: new Date(endMs).toISOString(),
      durationYears: years,
      isCurrent: nowMs >= startMs && nowMs < endMs,
      children: antars,
    });
  }

  return dashas;
}
