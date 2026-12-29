import { computeAngles, computeAyanamsa, dateToJulianDay } from './timeAndAyanamsa';
import { computeAllPlanets } from './ephemeris';
import { computeDivisionalSign } from './divisional';
import type { BirthProfile, CalculationSettings, DivisionalCode, FullChartResult, PlanetPosition } from './types';

// Use minute intervals for fast moving ascendants. Unknown times never use houses.
// Cover DST changes by padding both ends of an unknown civil day.
export function timeReliability(profile: BirthProfile, settings: CalculationSettings, birth: Date, asc: number, planets: PlanetPosition[]): FullChartResult['reliability'] {
  const range = profile.unknownBirthTime ? 780 : Math.min(120, Math.abs(profile.uncertaintyMinutes || 0));
  const signs = new Set(planets.map(p => p.id));
  const divisions = new Set<DivisionalCode>(['D1','D2','D4','D7','D9','D10','D20','D24']);
  if (profile.unknownBirthTime) divisions.clear();
  if (range) {
    const step = profile.unknownBirthTime ? 15 : 1;
    for (let offset = -range; offset <= range; offset += step) {
      const instant = new Date(birth.getTime() + offset * 60000);
      const jd = dateToJulianDay(instant);
      const ayanamsa = computeAyanamsa(jd, settings.ayanamsa);
      const rising = computeAngles(instant,profile.latitude,profile.longitude,ayanamsa).ascendantSidereal;
      const sky = computeAllPlanets(instant,jd,ayanamsa,Math.floor(rising/30),settings.nodeType);
      for (const [i,p] of sky.entries()) if (p.signIndex !== planets[i].signIndex) signs.delete(p.id);
      for (const code of divisions) {
        if (computeDivisionalSign(rising,code) !== computeDivisionalSign(asc,code) ||
          sky.slice(0,9).some((p,i)=>computeDivisionalSign(p.siderealLongitude,code) !== computeDivisionalSign(planets[i].siderealLongitude,code))) {
          divisions.delete(code);
        }
      }
    }
  }
  return {approximate: !!range, limited: !divisions.has('D1'), stableSigns: [...signs], stableDivisions: [...divisions]};
}

export function timeNote(c: FullChartResult) {
  if (!c.reliability.approximate) return '';
  const label = c.profile.unknownBirthTime ? 'Unknown birth time' : 'Birth time within ±'+c.profile.uncertaintyMinutes+' minutes';
  return label + (c.reliability.limited
    ? '. The report uses stable signs only. House charts and period tables are illustrative.'
    : '. Only divisions stable across the sampled range are used in the report. Period dates are approximate.');
}
