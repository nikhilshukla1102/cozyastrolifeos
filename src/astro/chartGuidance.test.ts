import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFullChart, DEFAULT_SETTINGS, SAMPLE_PROFILES } from './engine';
import { natalTraits, periodAt, planningClock } from './chartGuidance';
import { computeWeeklyCosmicPlan, computeYearAutoPlan, computeDayCosmicSchedule } from './cosmicPlannerEngine';
import { overlapsCaution } from './panchang';

const charts = SAMPLE_PROFILES.map(p => computeFullChart(p, DEFAULT_SETTINGS));
const chart = charts[0];

test('local noons follow current daylight saving even if the birth offset was standard time', () => {
  const clock = planningClock({ ...chart.profile, timezoneId: 'America/New_York', utcOffsetMinutes: -300 });
  assert.equal(clock.noon('2027-01-12').getUTCHours(), 17);
  assert.equal(clock.noon('2027-07-12').getUTCHours(), 16);
  assert.equal(clock.localDate(new Date('2027-07-01T02:00Z')), '2027-06-30');
});

test('dasha boundaries are exclusive and uncovered dates have no invented rulers', () => {
  const major = chart.vimshottariDashas[1];
  const end = major.children![0].endDate;
  assert.equal(periodAt(chart,new Date(end)).antar,major.children![1].lord);
  assert.deepEqual(periodAt(chart,new Date('1900-01-01')).lords,[]);
});

test('different natal charts change the weekly recommendations, evidence, and SWOT ranking', () => {
  const [a,b] = charts.map(c => computeWeeklyCosmicPlan('2027-12-29',c,DEFAULT_SETTINGS));
  assert.notDeepEqual(a.suggestedWeeklyTodos,b.suggestedWeeklyTodos);
  assert.notEqual(a.days[0].reading.reason,b.days[0].reading.reason);
  assert.equal(a.days[6].dateYmd,'2028-01-04');
  assert.notEqual(a.goldenDay.dateYmd,a.cautionDay.dateYmd);
  const [first, second] = charts.map(natalTraits);
  assert.notDeepEqual(first.strengths.map(t=>t.planet),second.strengths.map(t=>t.planet));
  assert.equal(new Set([...first.strengths,...first.weaknesses].map(t=>t.planet)).size,4);
  for (const d of a.days) {
    const schedule=computeDayCosmicSchedule(d.dateYmd,chart,DEFAULT_SETTINGS);
    const weekday = new Date(d.dateYmd).getUTCDay();
    assert.equal(schedule.abhijit.caution, overlapsCaution(weekday,7,15));
    assert.equal(schedule.goldenWindows.some(w=>w.label==='Abhijit'),!schedule.abhijit.caution);
    const suggested = schedule.horas.find(h => h.timeRange === schedule.preferredWindow);
    assert.ok(suggested && !suggested.isCaution);
    const chosen=schedule.horas.find(h => d.bestWindow.endsWith(h.timeRange))!;
    assert.equal(overlapsCaution(new Date(d.dateYmd).getUTCDay(),chosen.index-1,12),false);
  }
});

test('a leap year covers every date and monthly readings match the corresponding daily sky', () => {
  const year = computeYearAutoPlan(2028,chart,DEFAULT_SETTINGS);
  assert.equal(year.months.reduce((n,m) => n+m.dayCount,0),366);
  assert.equal(year.months[1].dayCount,29);
  assert.ok(new Set(year.months.map(m => m.theme)).size >= 11);
  for (const m of year.months) {
    for (const detail of Object.values(m.scoreDetails)) {
      assert.match(detail, /High · 2028-.*points.*Review · 2028-/);
    }
    assert.equal(new Set(m.suggestedTasks.map(t=>t.dateYmd)).size,3);
    for (const day of m.highlights) {
      assert.equal(new Date(day.dateYmd).getUTCMonth(),m.monthIndex);
      const daily = computeDayCosmicSchedule(day.dateYmd,chart,DEFAULT_SETTINGS);
      assert.deepEqual(day.reading,daily.reading);
    }
  }
});
