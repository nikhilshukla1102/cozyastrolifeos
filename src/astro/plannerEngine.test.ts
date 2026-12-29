import assert from 'node:assert/strict';
import test from 'node:test';
import { computeFullChart, DEFAULT_SETTINGS, SAMPLE_PROFILES } from './engine';
import {
  computeActionEnergyScore,
  computeCareerPathVerdict,
  computeDayCosmicSchedule,
  computeRemedyHabits,
  computeWealthDirection,
  computeWeeklyCosmicPlan,
  computeYearAutoPlan,
  suggestExecutionMicroStep,
} from './cosmicPlannerEngine';

test('computeDayCosmicSchedule returns 12 valid planetary Horas, golden windows, and Sandhi check', () => {
  const chart = computeFullChart(SAMPLE_PROFILES[0], DEFAULT_SETTINGS);
  const schedule = computeDayCosmicSchedule('2027-01-14', chart, DEFAULT_SETTINGS, 'money');
  assert.equal(schedule.horas.length, 12);
  assert.ok(schedule.goldenWindows.length >= 2);
  assert.ok(schedule.cautionWindows.length >= 2);
  assert.ok(schedule.focusRating >= 1 && schedule.focusRating <= 5);
  assert.ok(schedule.wealthRating >= 1 && schedule.wealthRating <= 5);
  assert.ok(schedule.horas.some((h) => h.isGoldenForGoal));
});

test('computeYearAutoPlan generates 12 months of real 2027 transits, moon phases, and auto-tasks', () => {
  const chart = computeFullChart(SAMPLE_PROFILES[0], DEFAULT_SETTINGS);
  const plan = computeYearAutoPlan(2027, chart, DEFAULT_SETTINGS);
  assert.equal(plan.year, 2027);
  assert.equal(plan.months.length, 12);
  assert.equal(plan.yearGoalsSuggested.length, 4);
  assert.ok(plan.wealthPeakMonths.length === 3);
  const moonCount = plan.months.filter((m) => m.newMoonDate !== null || m.fullMoonDate !== null).length;
  assert.ok(moonCount >= 11, `Expected at least 11 months with a lunar phase, got ${moonCount}`);
  for (const m of plan.months) {
    assert.ok(m.wealthScore >= 1 && m.wealthScore <= 5);
    assert.ok(m.suggestedTasks.length >= 2);
  }
});

test('computeWealthDirection produces concrete money paths and top 2027 wealth months', () => {
  const chart = computeFullChart(SAMPLE_PROFILES[0], DEFAULT_SETTINGS);
  const plan = computeYearAutoPlan(2027, chart, DEFAULT_SETTINGS);
  const wealth = computeWealthDirection(chart, plan);
  assert.equal(wealth.moneyPaths.length, 3);
  assert.equal(wealth.topWealthMonths.length, 3);
  assert.ok(wealth.bindus2 > 0 && wealth.bindus10 > 0 && wealth.bindus11 > 0);
  assert.ok(wealth.wealthRituals.length >= 3);
});

test('computeRemedyHabits prioritizes developing planets as Core Remedy', () => {
  const chart = computeFullChart(SAMPLE_PROFILES[0], DEFAULT_SETTINGS);
  const habits = computeRemedyHabits(chart);
  assert.ok(habits.length >= 6);
  assert.equal(habits[0].priority, 'Core Remedy');
  assert.ok(habits.some((h) => h.id === 'remedy-sun-water'));
  assert.ok(habits.some((h) => h.id === 'remedy-mars-gym'));
});

test('computeActionEnergyScore blends body and sky transparently with leanInto and distanceFrom', () => {
  const chart = computeFullChart(SAMPLE_PROFILES[0], DEFAULT_SETTINGS);
  const schedule = computeDayCosmicSchedule('2027-02-10', chart, DEFAULT_SETTINGS, 'money');
  const log = {
    dateYmd: '2027-02-10',
    waterGlasses: 7,
    gymMinutes: 40,
    gymType: 'Strength',
    sleepHours: 8,
    sleepQuality: 5,
    mood: 'focused',
    energy: 5,
    noPhoneMorning: true,
    journalEntry: '',
  } as const;
  const input = {...log, completedHabitIds: []};
  const energy = computeActionEnergyScore(schedule, input);
  const pending = computeActionEnergyScore(schedule, {...input,checkInConfirmed: false});
  assert.equal(pending.bodyContribution, 0);
  assert.equal(pending.score, pending.skyContribution * 2);
  assert.ok(energy.score >= 18 && energy.score <= 98);
  assert.ok(energy.bodyContribution > 35 && energy.bodyContribution <= 50);
  assert.ok(energy.skyContribution >= 10 && energy.skyContribution <= 50);
  assert.ok(energy.leanInto.length >= 2);
  assert.ok(energy.distanceFrom.length >= 2);
});

test('computeWeeklyCosmicPlan generates 7 days with goldenDay, cautionDay, and weekly todos', () => {
  const chart = computeFullChart(SAMPLE_PROFILES[0], DEFAULT_SETTINGS);
  const week = computeWeeklyCosmicPlan('2027-03-01', chart, DEFAULT_SETTINGS);
  assert.equal(week.days.length, 7);
  assert.ok(week.goldenDay.dateYmd.startsWith('2027-03'));
  assert.ok(week.cautionDay.dateYmd.startsWith('2027-03'));
  assert.ok(week.weekLeanInto.length === 3);
  assert.ok(week.weekDistanceFrom.length === 3);
  assert.ok(week.suggestedWeeklyTodos.length === 3);
});

test('MonthPlan includes honest distanceFrom warnings and execution gap yields actionable micro-step', () => {
  const chart = computeFullChart(SAMPLE_PROFILES[0], DEFAULT_SETTINGS);
  const plan = computeYearAutoPlan(2027, chart, DEFAULT_SETTINGS);
  for (const mo of plan.months) {
    assert.ok(Array.isArray(mo.distanceFrom) && mo.distanceFrom.length >= 1);
  }
  const step = suggestExecutionMicroStep('Launch newsletter', 'Overthinking');
  assert.ok(step.includes('Launch newsletter'));
  assert.ok(step.includes('10 minutes'));
});

test('computeCareerPathVerdict compares chart evidence across job, business, and profession', () => {
  const chart = computeFullChart(SAMPLE_PROFILES[0], DEFAULT_SETTINGS);
  const plan = computeYearAutoPlan(2027, chart, DEFAULT_SETTINGS);
  const verdict = computeCareerPathVerdict(chart);
  const wealth = computeWealthDirection(chart, plan);

  assert.equal(verdict.modes.length, 3);
  const ids = new Set(verdict.modes.map((m) => m.id));
  assert.ok(ids.has('job') && ids.has('business') && ids.has('profession'));
  assert.ok(verdict.modes[0].score >= verdict.modes[1].score);
  assert.ok(verdict.modes[1].score >= verdict.modes[2].score);
  assert.equal(verdict.close,verdict.modes[0].score - verdict.modes[1].score <= 6);
  assert.ok(verdict.modes.every(m=>Number.isFinite(m.score)));
  assert.ok(!verdict.winningHeadline.includes('%'));
  assert.equal(verdict.winningMode, verdict.modes[0].id);
  assert.ok(verdict.bestRoles.length >= 2);
  assert.ok(verdict.avoidInCareer.length >= 2);
  assert.ok(verdict.whyThisWins.length >= 2);
  assert.equal(wealth.headline, verdict.winningHeadline);
});
