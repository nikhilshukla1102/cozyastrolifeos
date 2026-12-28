import assert from 'node:assert/strict';
import test from 'node:test';
import { birthplaceTimezone, validCoordinates } from './birthplace';
import { coordinateQuery, pinnedPlace } from '../components/birthplaceSearch';

test('coordinates retain precision and allow zero, negative and boundary values', () => {
  const point = coordinateQuery('27.7172345, 85.3240123')!;
  assert.equal(point.latitude, 27.7172345);
  assert.equal(point.longitude, 85.3240123);
  assert.deepEqual(coordinateQuery('0, -0.127621'), pinnedPlace(0, -0.127621));
  assert.equal(coordinateQuery('91, 0'), null);
  assert.equal(coordinateQuery('0, -181'), null);
  assert.equal(coordinateQuery('0,'), null);
  assert.ok(validCoordinates(-90, 180));
  assert.ok(!validCoordinates(NaN, 0));
});

test('changing the pin selects the new time zone and historical offset at midnight', () => {
  const india = birthplaceTimezone(pinnedPlace(25.3176, 82.9739), '1995-08-18', '00:00');
  assert.equal(india.timezoneId, 'Asia/Kolkata');
  assert.equal(india.utcOffsetMinutes, 330);
  const nepal = pinnedPlace(27.7172345, 85.3240123);
  assert.equal(birthplaceTimezone(nepal, '1995-08-18', '00:00').utcOffsetMinutes, 345);
  assert.equal(birthplaceTimezone(nepal, '1985-08-18', '00:00').utcOffsetMinutes, 330);
});

test('use the local date and time for daylight saving and require an offset for ambiguous times', () => {
  const nyc = pinnedPlace(40.7128, -74.006);
  assert.equal(birthplaceTimezone(nyc, '2024-03-10', '01:30').utcOffsetMinutes, -300);
  assert.equal(birthplaceTimezone(nyc, '2024-03-10', '03:30').utcOffsetMinutes, -240);
  assert.ok(Number.isNaN(birthplaceTimezone(nyc, '2024-03-10', '02:30').utcOffsetMinutes));
  assert.ok(Number.isNaN(birthplaceTimezone(nyc, '2024-11-03', '01:30').utcOffsetMinutes));
  assert.equal(birthplaceTimezone({ ...nyc, manualOffset: -300 }, '2024-11-03', '01:30').utcOffsetMinutes, -300);
});
