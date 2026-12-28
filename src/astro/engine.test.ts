import test from 'node:test';
import assert from 'node:assert/strict';
import {
  birthProfileToUtcDate,
  computeAyanamsa,
  dateToJulianDay,
  norm360,
} from './timeAndAyanamsa';
import { computeDivisionalSign } from './divisional';
import { computeFullChart, DEFAULT_SETTINGS, SAMPLE_PROFILES } from './engine';
import { computePanchang } from './panchang';
import { computeAshtakoota } from './matching';

test('Julian Day at J2000.0 epoch matches 2451545.0', () => {
  const j2000 = new Date('2000-01-01T12:00:00.000Z');
  assert.ok(Math.abs(dateToJulianDay(j2000) - 2451545.0) < 1e-6);
});

test('Lahiri Ayanamsa at J2000.0 is ~23.85° and precesses forward', () => {
  const a2000 = computeAyanamsa(2451545.0, 'lahiri');
  assert.ok(a2000 > 23.84 && a2000 < 23.87, `Got ${a2000}`);
  const a2026 = computeAyanamsa(dateToJulianDay(new Date('2026-01-01T00:00:00Z')), 'lahiri');
  assert.ok(a2026 > 24.2 && a2026 < 24.25, `Got ${a2026}`);
  assert.ok(computeAyanamsa(2451545.0, 'raman') < a2000);
});

test('Explicit historical UTC offset converts local birth time accurately', () => {
  const utc = birthProfileToUtcDate({
    id: 't1',
    name: 'Test',
    date: '1990-05-14',
    time: '06:42',
    placeName: 'Varanasi',
    latitude: 25.3176,
    longitude: 82.9739,
    utcOffsetMinutes: 330, // IST +05:30
    timezoneId: 'Asia/Kolkata',
    createdAt: '2026-01-01T00:00:00Z',
  });
  assert.equal(utc.toISOString(), '1990-05-14T01:12:00.000Z');
});

test('Divisional chart formulas (D9 Navamsha & D10 Dashamsha) match BPHS', () => {
  // 0° Aries -> D9 Aries (0), D10 Aries (0)
  assert.equal(computeDivisionalSign(0.1, 'D9'), 0);
  assert.equal(computeDivisionalSign(0.1, 'D10'), 0);
  // 5° Taurus (Earth sign starts Navamsha from Capricorn=9; 5° is 2nd pada -> Aquarius=10)
  assert.equal(computeDivisionalSign(35, 'D9'), 10);
  // 1° Taurus (Even sign starts D10 from 9th = Capricorn=9)
  assert.equal(computeDivisionalSign(31, 'D10'), 9);
  // 29.9° Pisces -> D9 Pisces (11)
  assert.equal(computeDivisionalSign(359.9, 'D9'), 11);
});

test('Full chart produces real sidereal planets, Rahu-Ketu opposition, Ashtakavarga 337, and Vimshottari 120 years', () => {
  const chart = computeFullChart(SAMPLE_PROFILES[0], DEFAULT_SETTINGS, new Date('2026-12-28T12:00:00Z'));
  assert.equal(chart.planets.length, 12);

  const rahu = chart.planets.find((p) => p.id === 'Rahu')!;
  const ketu = chart.planets.find((p) => p.id === 'Ketu')!;
  assert.ok(Math.abs(norm360(rahu.siderealLongitude - ketu.siderealLongitude) - 180) < 1e-4);

  // Sarvashtakavarga always sums to 337 bindus in standard BPHS
  assert.equal(chart.ashtakavarga.totalBindus, 337);

  // Sun on May 14, 1990 should be sidereal Aries/Taurus (~29° Aries)
  const sun = chart.planets.find((p) => p.id === 'Sun')!;
  assert.ok(sun.siderealLongitude > 25 && sun.siderealLongitude < 35, `Got sun=${sun.siderealLongitude}`);

  // All 16 divisional charts generated
  assert.equal(Object.keys(chart.divisionalCharts).length, 16);

  // Vimshottari has 9 Mahadashas with children
  assert.equal(chart.vimshottariDashas.length, 9);
  assert.equal(chart.vimshottariDashas[0].children?.length, 9);

  // Chara Dasha has 12 sign periods
  assert.equal(chart.charaDashas.length, 12);
});

test('Location-aware Panchang computes real sunrise, sunset, tithi, and Muhurats', () => {
  const p = computePanchang('2026-12-28', 25.3176, 82.9739, 330, 'Varanasi', 'lahiri');
  assert.ok(p.sunriseIso !== null);
  assert.ok(p.sunsetIso !== null);
  assert.ok(p.tithi.index >= 1 && p.tithi.index <= 30);
  assert.equal(p.choghadiyaDay.length, 8);
});

test('Ashtakoota compatibility scores stay within [0, 36]', () => {
  const c1 = computeFullChart(SAMPLE_PROFILES[0], DEFAULT_SETTINGS);
  const c2 = computeFullChart(SAMPLE_PROFILES[1], DEFAULT_SETTINGS);
  const match = computeAshtakoota(c1, c2);
  assert.ok(match.totalEarned >= 0 && match.totalEarned <= 36);
  assert.equal(match.kootas.length, 8);
});
