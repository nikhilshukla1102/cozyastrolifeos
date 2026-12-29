import * as Astronomy from 'astronomy-engine';
import {
  COMBUSTION_ORBS,
  EXALTATION_SIGN,
  MOOLATRIKONA,
  NAKSHATRAS,
  NATURAL_FRIENDS,
  OWN_SIGNS,
  PLANET_META,
  RASHIS,
  VIMSHOTTARI_ORDER,
  VIMSHOTTARI_YEARS,
} from './constants';
import { norm360, signedDelta } from './timeAndAyanamsa';
import type {
  ClassicalPlanetId,
  KpLords,
  NakshatraInfo,
  NodeType,
  PlanetId,
  PlanetPosition,
} from './types';

const NAK_SPAN = 360 / 27; // 13.333333... deg
const PADA_SPAN = NAK_SPAN / 4; // 3.333333... deg

/** Compute Nakshatra & Pada from a sidereal longitude [0, 360) */
export function getNakshatraInfo(siderealLon: number): NakshatraInfo {
  const lon = norm360(siderealLon);
  const index = Math.min(26, Math.floor(lon / NAK_SPAN));
  const degreeInNakshatra = lon - index * NAK_SPAN;
  const pada = Math.min(4, Math.floor(degreeInNakshatra / PADA_SPAN) + 1);
  const meta = NAKSHATRAS[index];
  return {
    index,
    name: meta.name,
    sanskrit: meta.sanskrit,
    pada,
    lord: meta.lord,
    deity: meta.deity,
    symbol: meta.symbol,
    gana: meta.gana,
    yoni: meta.yoni,
    nadi: meta.nadi,
    degreeInNakshatra,
    fractionElapsed: degreeInNakshatra / NAK_SPAN,
  };
}

/** Compute KP Star Lord, Sub Lord, and Sub-Sub Lord from sidereal longitude */
export function getKpLords(siderealLon: number): KpLords {
  const nak = getNakshatraInfo(siderealLon);
  const starLord = nak.lord;
  const starStartIdx = VIMSHOTTARI_ORDER.indexOf(starLord);

  const fracInStar = nak.fractionElapsed; // 0..1 across 13°20'
  let acc = 0;
  let subLord: ClassicalPlanetId = starLord;
  let fracInSub = 0;

  for (let i = 0; i < 9; i++) {
    const p = VIMSHOTTARI_ORDER[(starStartIdx + i) % 9];
    const width = VIMSHOTTARI_YEARS[p] / 120;
    if (fracInStar < acc + width || i === 8) {
      subLord = p;
      fracInSub = Math.max(0, Math.min(1, (fracInStar - acc) / width));
      break;
    }
    acc += width;
  }

  const subStartIdx = VIMSHOTTARI_ORDER.indexOf(subLord);
  let accSub = 0;
  let subSubLord: ClassicalPlanetId = subLord;
  for (let i = 0; i < 9; i++) {
    const p = VIMSHOTTARI_ORDER[(subStartIdx + i) % 9];
    const width = VIMSHOTTARI_YEARS[p] / 120;
    if (fracInSub < accSub + width || i === 8) {
      subSubLord = p;
      break;
    }
    accSub += width;
  }

  return { starLord, subLord, subSubLord };
}

/**
 * Mean ascending lunar node (Rahu) in tropical ecliptic degrees.
 * Meeus, Astronomical Algorithms, Ch. 47 (eq. 47.7).
 */
export function computeMeanNodeTropical(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const omega =
    125.0445479 -
    1934.1362891 * T +
    0.0020754 * T * T +
    (T * T * T) / 467441.0 -
    (T * T * T * T) / 60616000.0;
  return norm360(omega);
}

/**
 * True (osculating) lunar node approximation using instantaneous Moon
 * position and velocity vectors (r x v normal to orbital plane).
 */
export function computeTrueNodeTropical(utcDate: Date): number {
  const dtHours = 0.25;
  const t1 = Astronomy.MakeTime(new Date(utcDate.getTime() - dtHours * 3_600_000));
  const t2 = Astronomy.MakeTime(new Date(utcDate.getTime() + dtHours * 3_600_000));
  const p1 = Astronomy.EclipticGeoMoon(t1);
  const p2 = Astronomy.EclipticGeoMoon(t2);

  // Convert spherical ecliptic coordinates to Cartesian unit vectors
  const toVec = (lonDeg: number, latDeg: number) => {
    const l = (lonDeg * Math.PI) / 180;
    const b = (latDeg * Math.PI) / 180;
    return [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)] as const;
  };
  const v1 = toVec(p1.lon, p1.lat);
  const v2 = toVec(p2.lon, p2.lat);

  // Cross product gives orbit normal (n)
  const nx = v1[1] * v2[2] - v1[2] * v2[1];
  const ny = v1[2] * v2[0] - v1[0] * v2[2];
  // Ascending node lies along k x n = (-ny, nx, 0)
  const nodeLon = (Math.atan2(nx, -ny) * 180) / Math.PI;
  return norm360(nodeLon);
}

export function getBodyEcliptic(body: Astronomy.Body, utcDate: Date): { lon: number; lat: number; dist: number } {
  const time = Astronomy.MakeTime(utcDate);
  if (body === Astronomy.Body.Moon) {
    const m = Astronomy.EclipticGeoMoon(time);
    return { lon: norm360(m.lon), lat: m.lat, dist: m.dist };
  }
  const vec = Astronomy.GeoVector(body, time, true);
  const ecl = Astronomy.Ecliptic(vec);
  return { lon: norm360(ecl.elon), lat: ecl.elat, dist: vec.Length() };
}

function determineDignity(
  planet: PlanetId,
  signIndex: number,
  degreeInSign: number
): PlanetPosition['dignity'] {
  if (planet === 'Uranus' || planet === 'Neptune' || planet === 'Pluto') return 'Outer';
  if (planet === 'Rahu' || planet === 'Ketu') return 'Node';

  const exalt = EXALTATION_SIGN[planet];
  if (signIndex === exalt.sign) return 'Exalted';
  const debilSign = (exalt.sign + 6) % 12;
  if (signIndex === debilSign) return 'Debilitated';

  const moola = MOOLATRIKONA[planet];
  if (moola && signIndex === moola.sign && degreeInSign >= moola.start && degreeInSign <= moola.end) {
    return 'Moolatrikona';
  }
  if (OWN_SIGNS[planet].includes(signIndex)) return 'Own Sign';

  const signLord = RASHIS[signIndex].lord;
  const rel = NATURAL_FRIENDS[planet];
  if (rel.friends.includes(signLord)) return 'Friendly';
  if (rel.enemies.includes(signLord)) return 'Enemy';
  return 'Neutral';
}

export const BODY_LIST: Array<{ id: PlanetId; body: Astronomy.Body }> = [
  { id: 'Sun', body: Astronomy.Body.Sun },
  { id: 'Moon', body: Astronomy.Body.Moon },
  { id: 'Mars', body: Astronomy.Body.Mars },
  { id: 'Mercury', body: Astronomy.Body.Mercury },
  { id: 'Jupiter', body: Astronomy.Body.Jupiter },
  { id: 'Venus', body: Astronomy.Body.Venus },
  { id: 'Saturn', body: Astronomy.Body.Saturn },
  { id: 'Uranus', body: Astronomy.Body.Uranus },
  { id: 'Neptune', body: Astronomy.Body.Neptune },
  { id: 'Pluto', body: Astronomy.Body.Pluto },
];

/**
 * Compute real geocentric tropical & sidereal planetary positions via astronomy-engine (MIT).
 */
export function computeAllPlanets(
  utcDate: Date,
  jd: number,
  ayanamsaDeg: number,
  ascendantSignIndex: number,
  nodeType: NodeType
): PlanetPosition[] {
  const halfStepMs = 3_600_000; // 1 hour centered finite difference -> 2 hr interval
  const dtBefore = new Date(utcDate.getTime() - halfStepMs);
  const dtAfter = new Date(utcDate.getTime() + halfStepMs);

  const rawList: Array<{
    id: PlanetId;
    trop: number;
    lat: number;
    dist: number;
    speed: number;
  }> = [];

  for (const item of BODY_LIST) {
    const cur = getBodyEcliptic(item.body, utcDate);
    const bef = getBodyEcliptic(item.body, dtBefore);
    const aft = getBodyEcliptic(item.body, dtAfter);
    const speed = signedDelta(aft.lon, bef.lon) * 12; // deg per 24h
    rawList.push({ id: item.id, trop: cur.lon, lat: cur.lat, dist: cur.dist, speed });
  }

  // Lunar Nodes (Rahu & Ketu)
  const rahuTrop =
    nodeType === 'true' ? computeTrueNodeTropical(utcDate) : computeMeanNodeTropical(jd);
  const rahuBef =
    nodeType === 'true'
      ? computeTrueNodeTropical(dtBefore)
      : computeMeanNodeTropical(jd - 1 / 24);
  const rahuAft =
    nodeType === 'true'
      ? computeTrueNodeTropical(dtAfter)
      : computeMeanNodeTropical(jd + 1 / 24);
  const rahuSpeed = signedDelta(rahuAft, rahuBef) * 12;

  rawList.splice(7, 0,
    { id: 'Rahu', trop: rahuTrop, lat: 0, dist: 0, speed: rahuSpeed },
    { id: 'Ketu', trop: norm360(rahuTrop + 180), lat: 0, dist: 0, speed: rahuSpeed }
  );

  const sunEntry = rawList.find((p) => p.id === 'Sun');
  const sunSidereal = sunEntry ? norm360(sunEntry.trop - ayanamsaDeg) : 0;

  return rawList.map((raw) => {
    const siderealLongitude = norm360(raw.trop - ayanamsaDeg);
    const signIndex = Math.floor(siderealLongitude / 30);
    const degreeInSign = siderealLongitude % 30;
    const houseNumber = ((signIndex - ascendantSignIndex + 12) % 12) + 1;
    const isRetrograde = raw.speed < 0;
    const isStationary = Math.abs(raw.speed) < 0.03 && raw.id !== 'Sun' && raw.id !== 'Moon';

    let isCombust = false;
    if (raw.id !== 'Sun' && raw.id !== 'Rahu' && raw.id !== 'Ketu') {
      const orbDef = COMBUSTION_ORBS[raw.id as ClassicalPlanetId];
      if (orbDef) {
        const orb = isRetrograde ? orbDef.retro : orbDef.direct;
        isCombust = Math.abs(signedDelta(siderealLongitude, sunSidereal)) <= orb;
      }
    }

    const meta = PLANET_META[raw.id];
    const rashi = RASHIS[signIndex];

    return {
      id: raw.id,
      name: meta.name,
      sanskrit: meta.sanskrit,
      tropicalLongitude: raw.trop,
      siderealLongitude,
      latitude: raw.lat,
      speedDegPerDay: raw.speed,
      isRetrograde,
      isStationary,
      isCombust,
      signIndex,
      signName: rashi.name,
      signSanskrit: rashi.sanskrit,
      degreeInSign,
      houseNumber,
      dignity: determineDignity(raw.id, signIndex, degreeInSign),
      nakshatra: getNakshatraInfo(siderealLongitude),
      kp: getKpLords(siderealLongitude),
      distanceAU: raw.dist,
    };
  });
}
