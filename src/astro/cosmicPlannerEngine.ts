import { timelineFor } from './timeline';
import { chartReading, houses, planningClock, talent, type ChartReading } from './chartGuidance';
import * as Astronomy from 'astronomy-engine';
import { RASHIS } from './constants';
import { computeTransits } from './engine';
import { computePanchang, overlapsCaution } from './panchang';
import type {
  CalculationSettings,
  ClassicalPlanetId,
  FullChartResult,
  PlanetPosition,
} from './types';
import type {
  ActionEnergySummary,
  CareerModeId,
  CareerModeScore,
  CareerVerdictReport,
  CosmicGoal,
  DailyWellnessLog,
  DayCosmicSchedule,
  ExecutionFriction,
  HoraWindow,
  MoneyPathCard,
  MonthPlan,
  RemedyHabit,
  WealthDirectionReport,
  WeekDaySummary,
  WeeklyCosmicPlan,
  YearAutoPlan,
} from './plannerTypes';

// Chaldean order descending by orbital period for traditional planetary Horas
const CHALDEAN_ORDER: ClassicalPlanetId[] = [
  'Saturn',
  'Jupiter',
  'Mars',
  'Sun',
  'Venus',
  'Mercury',
  'Moon',
];

const WEEKDAY_DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const PLANET_POWER_DAY: Record<ClassicalPlanetId, string> = {
  Sun: 'Sunday',
  Moon: 'Monday',
  Mars: 'Tuesday',
  Mercury: 'Wednesday',
  Jupiter: 'Thursday',
  Venus: 'Friday',
  Saturn: 'Saturday',
  Rahu: 'Saturday',
  Ketu: 'Tuesday',
};

const GOAL_BENEFIC_PLANETS: Record<CosmicGoal, ClassicalPlanetId[]> = {
  money: ['Jupiter', 'Venus', 'Mercury'],
  career: ['Sun', 'Jupiter', 'Mars', 'Saturn'],
  focus: ['Mercury', 'Saturn', 'Sun'],
  relationships: ['Venus', 'Moon', 'Jupiter'],
  health: ['Sun', 'Moon', 'Mars'],
};

const HORA_BEST_FOR: Record<ClassicalPlanetId, string> = {
  Sun: 'Leadership, visibility, speaking with authority, sunrise energy',
  Moon: 'Calm reflection, care, nurturing clients, creative brainstorming',
  Mars: 'Workout, clearing backlog, bold pitches, decisive action',
  Mercury: 'Writing, coding, trading, contracts, calls, learning',
  Jupiter: 'Big decisions, pricing, mentoring, investments, long-term deals',
  Venus: 'Design, sales calls, partnerships, beauty, joy, networking',
  Saturn: 'Deep uninterrupted work, systems, auditing finances, decluttering',
  Rahu: 'Research, unconventional experiments, digital leverage',
  Ketu: 'Quiet insight, spiritual practice, letting go of clutter',
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const SIGN_MONEY_STYLE: Record<
  number,
  { archetype: string; channels: string[]; watchout: string }
> = {
  0: {
    archetype: 'Independent Pioneer & Fast Launcher',
    channels: ['Founder-led products', 'High-velocity consulting', 'Sports, engineering, or bold sales'],
    watchout: 'Avoid rushing into deals without reviewing cashflow terms first.',
  },
  1: {
    archetype: 'Tangible Asset & Value Builder',
    channels: ['Design, luxury, or food brands', 'Real estate & compounding savings', 'Calm advisory retainers'],
    watchout: 'Watch out for staying in a comfortable income ceiling too long.',
  },
  2: {
    archetype: 'Communicator, Media & Digital Strategist',
    channels: ['Content, newsletters, & education', 'Software, SaaS, & analytics', 'Brokerage, writing, or multi-stream consulting'],
    watchout: 'Avoid scattering energy across too many half-finished side projects.',
  },
  3: {
    archetype: 'Trusted Guide & Community Builder',
    channels: ['Wellness, hospitality, & home goods', 'Coaching, care, & audience memberships', 'Property & family-backed ventures'],
    watchout: 'Separate emotional generosity from clear pricing and boundaries.',
  },
  4: {
    archetype: 'Personal Brand & Creative Leader',
    channels: ['Executive leadership or keynote speaking', 'Flagship creative studios', 'High-ticket coaching or entertainment'],
    watchout: 'Avoid ego-driven spending before recurring revenue is locked in.',
  },
  5: {
    archetype: 'Systems Optimizer & Precision Specialist',
    channels: ['Technical engineering, data, & operations', 'Health, nutrition, & workflow tools', 'Audit, tax, editing, or B2B services'],
    watchout: 'Don’t undercharge for deep expertise or delay launching for perfection.',
  },
  6: {
    archetype: 'Deal-Maker, Designer & Partnership Architect',
    channels: ['Joint ventures, agencies, & client partnerships', 'Aesthetics, fashion, & UX design', 'Negotiation, law, & brand curation'],
    watchout: 'Put every partnership split in writing during strong Mercury/Jupiter windows.',
  },
  7: {
    archetype: 'Deep Researcher & Transformation Specialist',
    channels: ['Finance, investing, & asymmetric bets', 'Cybersecurity, medicine, or psychology', 'Turnarounds, licensing, & IP ownership'],
    watchout: 'Keep liquid emergency reserves so stress never forces poor exits.',
  },
  8: {
    archetype: 'Educator, Visionary & Global Publisher',
    channels: ['Courses, books, & advisory programs', 'International markets, travel, & law', 'Strategic wealth expansion & mentorship'],
    watchout: 'Pair big optimism with concrete monthly revenue milestones.',
  },
  9: {
    archetype: 'Enterprise Builder & Compounding Operator',
    channels: ['Scalable B2B systems & management', 'Infrastructure, real estate, & long contracts', 'Institutional finance & governance'],
    watchout: 'Remember to delegate low-leverage chores so you don’t burn out.',
  },
  10: {
    archetype: 'Network Innovator & Future-Tech Builder',
    channels: ['Software products, AI tools, & communities', 'Research labs & scalable online platforms', 'Group memberships & future markets'],
    watchout: 'Ensure idealistic ideas solve a concrete, paying customer problem.',
  },
  11: {
    archetype: 'Intuitive Creator & Healing Strategist',
    channels: ['Creative direction, music, film, or art', 'Holistic wellness, therapy, & retreats', 'Remote/global work & quiet royalty assets'],
    watchout: 'Track invoices and recurring expenses weekly to prevent leaks.',
  },
};

function formatLocalClock(utcMs: number, offsetMinutes: number): string {
  const local = new Date(utcMs + offsetMinutes * 60_000);
  const h = local.getUTCHours();
  const m = local.getUTCMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
}

function getMoonPhaseLabel(elongationDeg: number): { label: string; isWaxing: boolean } {
  const d = ((elongationDeg % 360) + 360) % 360;
  if (d < 22 || d >= 338) return { label: 'New Moon · Seed', isWaxing: true };
  if (d < 68) return { label: 'Waxing Crescent · Build', isWaxing: true };
  if (d < 112) return { label: 'First Quarter · Act', isWaxing: true };
  if (d < 158) return { label: 'Waxing Gibbous · Refine', isWaxing: true };
  if (d < 202) return { label: 'Full Moon · Harvest', isWaxing: false };
  if (d < 248) return { label: 'Waning Gibbous · Share', isWaxing: false };
  if (d < 292) return { label: 'Last Quarter · Release', isWaxing: false };
  return { label: 'Balsamic · Rest', isWaxing: false };
}

function formatYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Compute traditional 12 daytime planetary Horas from sunrise to sunset.
 */
export function computePlanetaryHoras(
  sunriseIso: string | null,
  sunsetIso: string | null,
  dateYmd: string,
  varaLord: ClassicalPlanetId,
  utcOffsetMinutes: number,
  goal: CosmicGoal
): HoraWindow[] {
  const [y, m, d] = dateYmd.split('-').map(Number);
  const fallbackSr = Date.UTC(y, m - 1, d, 6, 0, 0) - utcOffsetMinutes * 60_000;
  const fallbackSs = Date.UTC(y, m - 1, d, 18, 0, 0) - utcOffsetMinutes * 60_000;
  const srMs = sunriseIso ? new Date(sunriseIso).getTime() : fallbackSr;
  const ssMs = sunsetIso ? new Date(sunsetIso).getTime() : fallbackSs;
  const hourMs = (ssMs - srMs) / 12;

  const startIdx = Math.max(0, CHALDEAN_ORDER.indexOf(varaLord));
  const preferred = GOAL_BENEFIC_PLANETS[goal];

  return Array.from({ length: 12 }, (_, i) => {
    const planet = CHALDEAN_ORDER[(startIdx + i) % 7];
    const sMs = srMs + i * hourMs;
    const eMs = srMs + (i + 1) * hourMs;
    const startLocal = formatLocalClock(sMs, utcOffsetMinutes);
    const endLocal = formatLocalClock(eMs, utcOffsetMinutes);
    const isCaution = overlapsCaution(new Date(Date.UTC(y,m-1,d)).getUTCDay(), i, 12) ||
      (planet === 'Saturn' && goal === 'relationships');
    const isGoldenForGoal = !isCaution && (preferred[0] === planet || preferred[1] === planet);
    const qualityLabel: HoraWindow['qualityLabel'] = isCaution ? 'Rest' :
      isGoldenForGoal ? 'Golden' : preferred.includes(planet) ? 'Supportive' : 'Gentle';

    return {
      index: i + 1,
      planet,
      startLocal,
      endLocal,
      timeRange: `${startLocal} – ${endLocal}`,
      isGoldenForGoal,
      isCaution,
      qualityLabel,
      bestFor: HORA_BEST_FOR[planet],
    };
  });
}

/**
 * Full daily Cosmic Schedule inspired by Timing Astrology + Astro-Seek Electional.
 */
export function computeDayCosmicSchedule(
  dateYmd: string,
  chart: FullChartResult,
  settings: CalculationSettings,
  goal: CosmicGoal = 'money'
): DayCosmicSchedule {
  const { latitude, longitude, placeName } = chart.profile.planningPlace ?? chart.profile;
  const clock = planningClock(chart.profile);
  const noonUtc = clock.noon(dateYmd);
  const utcOffsetMinutes = clock.offsetAt(noonUtc);
  const panchang = computePanchang(dateYmd, latitude, longitude, utcOffsetMinutes, placeName, settings.ayanamsa);
  const transits = computeTransits(noonUtc, settings, chart.ascendantSignIndex);

  const moonT = transits.planets.find((p) => p.id === 'Moon')!;
  const elongation = ((moonT.siderealLongitude - transits.planets.find(p => p.id === 'Sun')!.siderealLongitude) + 360) % 360;
  const phase = getMoonPhaseLabel(elongation);
  const isMoonSandhi = moonT.degreeInSign >= 27.5;

  const moonHouseFromLagna = ((moonT.signIndex - chart.ascendantSignIndex + 12) % 12) + 1;
  const reading = chartReading(chart, transits.planets, noonUtc);
  const retrogradePlanets = transits.planets
    .filter((p) => p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' && p.id !== 'Uranus' && p.id !== 'Neptune' && p.id !== 'Pluto')
    .map((p) => p.name);

  const horas = computePlanetaryHoras(
    panchang.sunriseIso,
    panchang.sunsetIso,
    dateYmd,
    panchang.vara.lord,
    utcOffsetMinutes,
    goal
  );

  const abhijit = {
    timeRange: panchang.abhijitMuhurat,
    caution: overlapsCaution(panchang.vara.index, 7, 15),
  };
  const goldenWindows: DayCosmicSchedule['goldenWindows'] = [];
  if (!abhijit.caution) {
    goldenWindows.push({
      label: 'Abhijit',
      timeRange: abhijit.timeRange,
      reason: 'A traditional midday interval for one short task.',
      planet: 'Sun',
    });
  }
  const topChog = panchang.choghadiyaDay.filter((c,i) => c.quality === 'Auspicious' && !overlapsCaution(panchang.vara.index,i,8));
  if (topChog[0]) {
    goldenWindows.push({
      label: `${topChog[0].name} Flow Window`,
      timeRange: topChog[0].timeRange,
      reason: 'Use this daytime slot to finish a task already in progress.',
      planet: panchang.vara.lord,
    });
  }
  const horaFit = (h: HoraWindow) => {
    const strength = chart.shadbala.find(s => s.planet === h.planet)?.strengthRatio || 0;
    if (chart.reliability.limited) return 0;
    return strength + Number(h.planet === reading.ruler) + 0.6 * Number(reading.period.lords.includes(h.planet));
  };
  const topHora = horas.filter(h => !h.isCaution)
    .sort((a,b) => Number(b.isGoldenForGoal) - Number(a.isGoldenForGoal) || horaFit(b) - horaFit(a))[0];
  if (topHora) {
    goldenWindows.unshift({
      label: `${topHora.planet} Power Hora (${goal})`,
      timeRange: topHora.timeRange,
      reason: chart.reliability.limited ? topHora.bestFor : `${topHora.bestFor}. Natal ${topHora.planet} is in H${chart.planets.find(p => p.id === topHora.planet)!.houseNumber}.`,
      planet: topHora.planet,
    });
  }

  const cautionWindows: DayCosmicSchedule['cautionWindows'] = [
    {
      label: 'Rahu Kaal',
      timeRange: panchang.rahuKaal,
      reason: 'Skip major contracts or cold launches — great for quiet admin, research, or rest.',
    },
    {
      label: 'Yamaganda',
      timeRange: panchang.yamaganda,
      reason: 'Wrap up existing tasks and leave time to review decisions.',
    },
  ];
  if (abhijit.caution) {
    cautionWindows.push({
      label: 'Abhijit', timeRange: abhijit.timeRange,
      reason: 'Overlaps a caution period today. Use the suggested hora for focused work.',
    });
  }
  if (isMoonSandhi) {
    cautionWindows.unshift({
      label: 'Moon Sign Transition (Sandhi)',
      timeRange: 'Near the noon reading',
      reason: `Moon is at ${moonT.degreeInSign.toFixed(1)}° ${moonT.signName} — finish open loops before starting fresh ventures.`,
    });
  }

  const focusRating = Math.round(reading.focus);
  const wealthRating = Math.round(reading.scores.money);
  const dayTone = reading.topic;
  const daySummary = chart.reliability.limited ? reading.interpretation : `${reading.interpretation} ${reading.reason}. ${reading.action}.`;
  const journalPrompt = `What changed when you made time for ${reading.topic.toLowerCase()} today? Where did you notice ${reading.caution.toLowerCase()}?`;

  return {
    dateYmd,
    reading,
    moonSignName: moonT.signName,
    moonSignIndex: moonT.signIndex,
    moonHouseFromLagna,
    moonPhaseLabel: phase.label,
    moonElongationDeg: Number(elongation.toFixed(1)),
    isWaxing: phase.isWaxing,
    isMoonSandhi,
    moonNextSignAtDeg: Number((30 - moonT.degreeInSign).toFixed(1)),
    dayTone,
    daySummary,
    focusRating,
    wealthRating,
    abhijit,
    preferredWindow: goldenWindows[0]?.timeRange ?? 'Flexible',
    goldenWindows,
    cautionWindows,
    horas,
    sunriseLocal: panchang.sunriseLocal,
    sunsetLocal: panchang.sunsetLocal,
    tithiName: panchang.tithi.name,
    paksha: panchang.tithi.paksha,
    nakshatraName: panchang.nakshatra.name,
    nakshatraLord: panchang.nakshatra.lord,
    varaName: panchang.vara.name,
    varaLord: panchang.vara.lord,
    retrogradePlanets,
    activeGoal: goal,
    journalPrompt,
  };
}

/** Compare every local noon, not just the middle of the month. */
export function computeYearAutoPlan(
  year: number,
  chart: FullChartResult,
  settings: CalculationSettings
): YearAutoPlan {
  const clock = planningClock(chart.profile);
  const months: MonthPlan[] = [];
  const timeline = timelineFor(chart,year);
  const limited = chart.reliability.limited;
  const byMonth: MonthPlan['highlights'][] = [];
  const sample = (dateYmd: string) => {
    const instant = clock.noon(dateYmd);
    const sky = computeTransits(instant, settings, chart.ascendantSignIndex).planets;
    return { dateYmd, instant, sky, reading: chartReading(chart, sky, instant) };
  };
  let previous = sample(`${year - 1}-12-31`);
  for (let m = 0; m < 12; m++) {
    const count = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    const events: string[] = [];
    const days = Array.from({ length: count }, (_, i) => {
      const day = sample(formatYmd(new Date(Date.UTC(year, m, i + 1))));
      timeline.scan(previous,day);
      previous = day;
      return day;
    });
    byMonth.push(days.map(({dateYmd, reading}) => ({ dateYmd, reading })));
    const avg = (key: keyof ChartReading['scores']) =>
      Math.round(days.reduce((sum,d) => sum + d.reading.scores[key], 0) / days.length * 10) / 10;
    const explain = (key: keyof ChartReading['scores']) => {
      const ranked = days.slice().sort((a,b) => b.reading.scores[key] - a.reading.scores[key] || b.reading.priority - a.reading.priority);
      const peak = ranked[0], quieter = ranked[count - 1];
      if (peak.reading.scores[key] - quieter.reading.scores[key] < 0.15) return 'Little variation this month. Choose a date that suits your schedule.';
      return `High · ${peak.dateYmd} (${peak.reading.scores[key]}/5). ${peak.reading.scoreDetails[key]} Review · ${quieter.dateYmd} (${quieter.reading.scores[key]}/5). ${quieter.reading.reason}.`;
    };
    const wealthScore = avg('money'), careerScore = avg('career');
    const relationshipScore = avg('relationships'), energyScore = avg('health');
    const overall = (wealthScore + careerScore + relationshipScore + energyScore) / 4;
    const isGoldenMonth = overall >= 3.65;
    const overallTag = isGoldenMonth ? 'Golden Month' : overall >= 3.35 ? 'Momentum' :
      overall < 2.95 ? 'Rest & Review' : 'Steady Build';
    const rank = (d: typeof days[number]) => d.reading.priority + Math.max(...Object.values(d.reading.scores)) * 0.45;
    const highlights: MonthPlan['highlights'] = [];
    // Choose a distinct action from each part of the month.
    for (let part = 0; part < 3; part++) {
      const candidates = days.slice(Math.floor(count * part / 3), Math.floor(count * (part + 1) / 3))
        .sort((a,b) => rank(b) - rank(a));
      const { dateYmd, reading } = candidates.find(c => !highlights.some(h => h.reading.action === c.reading.action)) || candidates[0];
      highlights.push({ dateYmd, reading });
    }
    const peak = [...days].sort((a,b) => rank(b) - rank(a))[0];
    const review = [...days].sort((a,b) => a.reading.priority - b.reading.priority)[0];
    const planet = (id: PlanetPosition['id']) => peak.sky.find(p => p.id === id)!;
    const phase = (angle: number) => {
      const first = clock.noon(days[0].dateYmd);
      const event = Astronomy.SearchMoonPhase(angle, new Date(first.getTime() - 13 * 3600000), 33);
      if (!event) return null;
      const ymd = clock.localDate(event.date);
      if (ymd < days[0].dateYmd) {
        const next = Astronomy.SearchMoonPhase(angle, new Date(event.date.getTime() + 86400000), 32);
        return next && clock.localDate(next.date) <= days[count-1].dateYmd ? clock.localDate(next.date) : null;
      }
      return ymd <= days[count - 1].dateYmd ? ymd : null;
    };
    const solar = days[count - 1].sky.find(p => p.id === 'Sun')!;
    const solarTheme = houses[solar.houseNumber];
    const solarLord = chart.planets.find(p => p.id === RASHIS[solar.signIndex].lord)!;
    months.push({
      year, monthIndex: m, monthName: MONTH_NAMES[m], shortName: MONTH_SHORT[m], dayCount: count,
      theme: limited ? solar.signName + ' season' : solarTheme.topic, dominantPlanet: RASHIS[solar.signIndex].lord, overallTag, isGoldenMonth,
      changes: [],
      solarReading: limited ? `The Sun ends ${MONTH_NAMES[m]} in ${solar.signName}. These are calendar prompts based on the sky at your planning location.` : `The Sun ends ${MONTH_NAMES[m]} in ${solar.signName} (H${solar.houseNumber}). Its ruler ${solarLord.id} occupies H${solarLord.houseNumber} in your natal chart, linking this month with ${houses[solarLord.houseNumber].topic.toLowerCase()}. ${solarTheme.reading}`,
      scoreDetails: { money: explain('money'), career: explain('career'), relationships: explain('relationships'), health: explain('health') },
      wealthScore, careerScore, relationshipScore, energyScore, events, highlights,
      reviewDay: { dateYmd: review.dateYmd, reading: review.reading },
      activeMaha: peak.reading.period.maha, activeAntar: peak.reading.period.antar,
      jupiterHouse: planet('Jupiter').houseNumber, saturnHouse: planet('Saturn').houseNumber,
      sunHouse: planet('Sun').houseNumber, marsHouse: planet('Mars').houseNumber,
      retrogrades: peak.sky.filter(p => p.isRetrograde && p.dignity !== 'Outer' && p.dignity !== 'Node').map(p => p.name),
      newMoonDate: phase(0), fullMoonDate: phase(180),
      bestFor: `${peak.dateYmd} · ${peak.reading.action}. ${peak.reading.reason}.`,
      cautionNote: `${review.dateYmd} · ${review.reading.caution}. ${review.reading.reason}.`,
      distanceFrom: [...new Set([review.reading.caution, peak.reading.caution])],
      suggestedTasks: highlights.map(({ dateYmd, reading }) => ({
        dateYmd, title: reading.action, category: reading.category, why: reading.reason,
      })),
    });
  }
  // Carry the next six weeks so late December reports can look into January.
  for (let day=1;day<=47;day++) {
    const dateYmd=formatYmd(new Date(Date.UTC(year+1,0,day)));
    const instant=clock.noon(dateYmd);
    const next={instant,sky:computeTransits(instant,settings,chart.ascendantSignIndex).planets};
    timeline.scan(previous,next);
    previous={...previous,...next};
  }
  const followingChanges: YearAutoPlan['followingChanges']=[];
  for (const change of timeline.events.sort((a,b)=>a.iso.localeCompare(b.iso))) {
    if (!change.date.startsWith(year+'-')) {followingChanges.push(change); continue;}
    const month=months[Number(change.date.slice(5,7))-1];
    month.changes.push(change);
    if (change.planet !== 'Moon' || change.kind === 'period') month.events.push(change.date+' · '+change.time+' · '+change.title);
  }
  const wealthPeakMonths = [...months].sort((a,b) => b.wealthScore - a.wealthScore || b.careerScore - a.careerScore)
    .slice(0,3).map(m => m.monthIndex).sort((a,b) => a-b);
  const yearGoalsSuggested = (['Q1','Q2','Q3','Q4'] as const).map((quarter, i) => {
    const group = months.slice(i*3, i*3+3);
    const domains = (mo: MonthPlan) => ({
      career: mo.careerScore, money: mo.wealthScore, relationships: mo.relationshipScore, health: mo.energyScore,
    });
    const options = group.flatMap(mo => (Object.keys(domains(mo)) as Array<keyof ReturnType<typeof domains>>)
      .map(focus => ({ focus, mo, score: domains(mo)[focus] })));
    const { mo, focus, score } = options.sort((a,b) => b.score-a.score)[0];
    const relevant = { career: [3,9,10,11], money:[2,8], health:[6,12], relationships:[4,7] };
    const point = byMonth[mo.monthIndex].filter(day => relevant[focus].includes(day.reading.house))
      .sort((a,b) => b.reading.scores[focus] - a.reading.scores[focus] || b.reading.priority - a.reading.priority)[0] ?? byMonth[mo.monthIndex][0];
    return {
      quarter, focus, monthIndex: mo.monthIndex, title: point.reading.action,
      rationale: `${mo.monthName} leads this quarter for ${focus} (${score}/5). ${point.dateYmd} · ${point.reading.reason}. Dasha · ${point.reading.period.label}.`,
    };
  });
  const rising = RASHIS[chart.ascendantSignIndex].name;
  const mainPeriod = byMonth[0][0].reading.period;
  const endPeriod = byMonth[11].at(-1)!.reading.period;
  const phases = !mainPeriod.lords.length || !endPeriod.lords.length ? 'Some dates lie outside the calculated dasha periods' : mainPeriod.maha === endPeriod.maha && mainPeriod.antar === endPeriod.antar
    ? `${mainPeriod.maha} / ${mainPeriod.antar} spans the year`
    : `The year moves from ${mainPeriod.maha} / ${mainPeriod.antar} to ${endPeriod.maha} / ${endPeriod.antar}`;
  return {
    year, months, yearGoalsSuggested, wealthPeakMonths, followingChanges,
    goldenMonths: months.filter(m => m.isGoldenMonth).map(m => m.monthIndex),
    headline: limited ? year + ' · General timing' : `${year} · ${rising} rising`,
    overview: limited ? 'Only general calendar prompts are available. Add a more precise birth time to compare personal periods.' : `${chart.reliability.approximate ? 'Period dates withheld for uncertain birth time' : phases}. Your strongest monthly resource scores fall in ${wealthPeakMonths.map(i => MONTH_NAMES[i]).join(', ')}. The quarterly priorities below compare all ${months.reduce((total,m) => total + m.dayCount,0)} local dates.`,
  };
}

export function computeWealthDirection(
  chart: FullChartResult,
  yearPlan: YearAutoPlan
): WealthDirectionReport {
  const ascIdx = chart.ascendantSignIndex;
  const h2Sign = (ascIdx + 1) % 12;
  const h10Sign = (ascIdx + 9) % 12;
  const h11Sign = (ascIdx + 10) % 12;

  const h2Lord = RASHIS[h2Sign].lord;
  const h10Lord = RASHIS[h10Sign].lord;
  const h11Lord = RASHIS[h11Sign].lord;

  const bindus2 = chart.ashtakavarga.sarva[h2Sign] ?? 28;
  const bindus10 = chart.ashtakavarga.sarva[h10Sign] ?? 28;
  const bindus11 = chart.ashtakavarga.sarva[h11Sign] ?? 28;

  const p2 = chart.planets.find((p) => p.id === h2Lord)!;
  const p10 = chart.planets.find((p) => p.id === h10Lord)!;
  const p11 = chart.planets.find((p) => p.id === h11Lord)!;

  // D2 Hora Sun vs Moon wealth bias across classical planets
  const d2 = chart.divisionalCharts.D2;
  const d2SunCount = d2.placements.filter((p) => p.id !== 'Ascendant' && p.signIndex === 4).length; // Leo = Sun Hora
  const d2MoonCount = d2.placements.filter((p) => p.id !== 'Ascendant' && p.signIndex === 3).length; // Cancer = Moon Hora

  const wealthStyle: WealthDirectionReport['wealthStyle'] =
    d2SunCount >= d2MoonCount + 2
      ? 'Self-Built & Independent'
      : d2MoonCount >= d2SunCount + 2
        ? 'Collaborative & Network-Led'
        : 'Balanced Creator-Advisor';

  const d2Summary =
    wealthStyle === 'Self-Built & Independent'
      ? `${d2SunCount} planets sit in Sun Hora (Leo) vs ${d2MoonCount} in Moon Hora — wealth grows fastest through ownership, direct leadership, and building your own flagship offers.`
      : wealthStyle === 'Collaborative & Network-Led'
        ? `${d2MoonCount} planets sit in Moon Hora (Cancer) vs ${d2SunCount} in Sun Hora — money multiplies through trusted partnerships, community, recurring retainers, and word-of-mouth.`
        : `Balanced D2 Hora (${d2SunCount} Sun / ${d2MoonCount} Moon) — blend solo high-skill execution with strategic collaborations and recurring client channels.`;

  // Pick strongest money planet by Shadbala among money lords + Jupiter/Venus/Mercury
  const candidateIds: ClassicalPlanetId[] = Array.from(
    new Set([h2Lord, h10Lord, h11Lord, 'Jupiter', 'Venus', 'Mercury'])
  );
  const strongestMoneyEntry = chart.shadbala
    .filter((s) => candidateIds.includes(s.planet))
    .sort((a, b) => b.strengthRatio - a.strengthRatio)[0];
  const strongestMoneyPlanet = strongestMoneyEntry?.planet || h10Lord;

  const style10 = SIGN_MONEY_STYLE[h10Sign];
  const style2 = SIGN_MONEY_STYLE[h2Sign];
  const style11 = SIGN_MONEY_STYLE[h11Sign];

  const moneyPaths: MoneyPathCard[] = [
    {
      id: 'path-career',
      title: style10.archetype,
      fit: 'Primary Path',
      drivenBy: `10th House in ${RASHIS[h10Sign].name} (ruled by ${h10Lord} in H${p10.houseNumber})`,
      whyItFitsYou: `Your career axis carries ${bindus10} Ashtakavarga support bindus. ${h10Lord} placed in House ${p10.houseNumber} shows your public reputation and peak earning leverage come from this lane.`,
      practicalMoves: style10.channels,
      idealDay: PLANET_POWER_DAY[h10Lord],
    },
    {
      id: 'path-income',
      title: style2.archetype,
      fit: 'Strong Side Stream',
      drivenBy: `2nd House in ${RASHIS[h2Sign].name} (ruled by ${h2Lord} in H${p2.houseNumber})`,
      whyItFitsYou: `Your earned-income & savings engine holds ${bindus2} bindus. Focusing on these channels strengthens steady monthly cashflow and buffer wealth.`,
      practicalMoves: style2.channels,
      idealDay: PLANET_POWER_DAY[h2Lord],
    },
    {
      id: 'path-scale',
      title: style11.archetype,
      fit: 'Long-Term Asset',
      drivenBy: `11th House in ${RASHIS[h11Sign].name} (ruled by ${h11Lord} in H${p11.houseNumber})`,
      whyItFitsYou: `Your network & compounding gains house carries ${bindus11} bindus — ideal for turning active skill into scalable products, partnerships, or long-term equity.`,
      practicalMoves: style11.channels,
      idealDay: PLANET_POWER_DAY[h11Lord],
    },
  ];

  const topWealthMonths = yearPlan.wealthPeakMonths.map((idx) => {
    const mo = yearPlan.months[idx];
    return {
      monthName: mo.monthName,
      year: mo.year,
      score: mo.wealthScore,
      reason: `Jupiter in H${mo.jupiterHouse} · Sun in H${mo.sunHouse} — ${mo.bestFor}`,
    };
  });

  const watchouts = [style10.watchout, style2.watchout, style11.watchout];
  const wealthRituals: WealthDirectionReport['wealthRituals'] = [
    {
      title: `Block 60 min on ${PLANET_POWER_DAY[strongestMoneyPlanet]}s strictly for revenue-generating outreach`,
      planet: strongestMoneyPlanet,
      frequency: 'Weekly',
      why: `${strongestMoneyPlanet} is your strongest wealth ally in Shadbala.`,
    },
    {
      title: 'Review savings, invoices, and subscriptions every Sunday evening',
      planet: 'Mercury',
      frequency: 'Weekly',
      why: 'Clears hidden leaks and keeps House 2 cashflow sharp.',
    },
    {
      title: 'Keep your desk & wallet clutter-free before starting deep work',
      planet: 'Venus',
      frequency: 'Daily',
      why: 'Invites calm clarity, taste, and higher-value decisions.',
    },
  ];

  const careerVerdict = computeCareerPathVerdict(chart);

  return {
    headline: careerVerdict.winningHeadline,
    wealthStyle,
    summary: `With ${RASHIS[ascIdx].name} Rising, your wealth trio connects ${RASHIS[h2Sign].name} (cashflow), ${RASHIS[h10Sign].name} (career), and ${RASHIS[h11Sign].name} (scale). Lead with your strongest ally, ${strongestMoneyPlanet}, on ${PLANET_POWER_DAY[strongestMoneyPlanet]}s.`,
    d2Summary,
    house2Summary: `${RASHIS[h2Sign].name} · ${bindus2} bindus · Lord ${h2Lord} in H${p2.houseNumber}`,
    house10Summary: `${RASHIS[h10Sign].name} · ${bindus10} bindus · Lord ${h10Lord} in H${p10.houseNumber}`,
    house11Summary: `${RASHIS[h11Sign].name} · ${bindus11} bindus · Lord ${h11Lord} in H${p11.houseNumber}`,
    strongestMoneyPlanet,
    moneyDayOfWeek: PLANET_POWER_DAY[strongestMoneyPlanet],
    bindus2,
    bindus10,
    bindus11,
    careerVerdict,
    moneyPaths,
    watchouts,
    topWealthMonths,
    wealthRituals,
  };
}

/**
 * Decisive Vedic Job (6th) vs. Business (7th) vs. Specialized Profession (10th)
 * verdict engine using Sarvashtakavarga bindus, Shadbala strength ratios, D2 Hora,
 * D10 Dashamsha, and Jaimini Amatyakaraka.
 */
export function computeCareerPathVerdict(chart: FullChartResult): CareerVerdictReport {
  const ascIdx = chart.ascendantSignIndex;
  const h6Sign = (ascIdx + 5) % 12;
  const h7Sign = (ascIdx + 6) % 12;
  const h10Sign = (ascIdx + 9) % 12;
  const h11Sign = (ascIdx + 10) % 12;

  const h6Lord = RASHIS[h6Sign].lord;
  const h7Lord = RASHIS[h7Sign].lord;
  const h10Lord = RASHIS[h10Sign].lord;

  const b6 = chart.ashtakavarga.sarva[h6Sign] ?? 28;
  const b7 = chart.ashtakavarga.sarva[h7Sign] ?? 28;
  const b10 = chart.ashtakavarga.sarva[h10Sign] ?? 28;
  const b11 = chart.ashtakavarga.sarva[h11Sign] ?? 28;

  const shadbalaMap = new Map(chart.shadbala.map((s) => [s.planet, s.strengthRatio]));
  const r6 = shadbalaMap.get(h6Lord) ?? 1.0;
  const r7 = shadbalaMap.get(h7Lord) ?? 1.0;
  const r10 = shadbalaMap.get(h10Lord) ?? 1.0;

  const p6 = chart.planets.find((p) => p.id === h6Lord)!;
  const p7 = chart.planets.find((p) => p.id === h7Lord)!;
  const p10 = chart.planets.find((p) => p.id === h10Lord)!;

  const planetsInH = (h: number) =>
    chart.planets.filter((p) => p.houseNumber === h && !['Uranus', 'Neptune', 'Pluto'].includes(p.id));

  // D2 Hora: Sun Hora favors ownership/business; Moon Hora favors steady salary/service
  const d2 = chart.divisionalCharts.D2;
  const d2Sun = d2.placements.filter((p) => p.id !== 'Ascendant' && p.signIndex === 4).length;
  const d2Moon = d2.placements.filter((p) => p.id !== 'Ascendant' && p.signIndex === 3).length;

  // D10 Dashamsha lagna & occupancy
  const d10 = chart.divisionalCharts.D10;
  const d10LagnaSign = RASHIS[d10.ascendantSignIndex].name;
  const reliableD10 = chart.reliability.stableDivisions.includes('D10');
  const reliableD2 = chart.reliability.stableDivisions.includes('D2');
  const d10H6Count = !reliableD10 ? 0 : d10.placements.filter((p) => !['Ascendant','Uranus','Neptune','Pluto'].includes(p.id) && p.houseNumber === 6).length;
  const d10H7Count = !reliableD10 ? 0 : d10.placements.filter((p) => !['Ascendant','Uranus','Neptune','Pluto'].includes(p.id) && p.houseNumber === 7).length;
  const d10H10Count = !reliableD10 ? 0 : d10.placements.filter((p) => !['Ascendant','Uranus','Neptune','Pluto'].includes(p.id) && p.houseNumber === 10).length;

  // Jaimini Amatyakaraka (AmK = career significator)
  const amk = chart.jaimini.charaKarakas.find((k) => k.code === 'AmK');
  const amkPlanetId = amk?.planet || h10Lord;
  const amkPos = chart.planets.find((p) => p.id === amkPlanetId);

  // Raw multi-factor scores
  let rawJob = b6 * 1.15 + r6 * 18 + planetsInH(6).length * 6 + d10H6Count * 5 + (reliableD2 && d2Moon > d2Sun ? 7 : 0);
  if (amkPos && [6, 2, 11].includes(amkPos.houseNumber)) rawJob += 8;
  if ([6, 10, 11].includes(p6.houseNumber)) rawJob += 6;
  if (['Saturn', 'Mercury'].includes(h10Lord)) rawJob += 3;

  let rawBusiness = b7 * 1.15 + r7 * 18 + planetsInH(7).length * 6 + d10H7Count * 5 + (b11 >= 30 ? 6 : 0) + (d2Sun > d2Moon ? 8 : 0);
  if (amkPos && [7, 11, 1, 3].includes(amkPos.houseNumber)) rawBusiness += 8;
  if ([7, 10, 11, 2].includes(p7.houseNumber)) rawBusiness += 6;
  if (planetsInH(7).some((p) => ['Rahu', 'Mercury', 'Venus'].includes(p.id))) rawBusiness += 5;

  let rawProf = b10 * 1.18 + r10 * 18 + planetsInH(10).length * 6 + d10H10Count * 6 + (reliableD2 && Math.abs(d2Sun - d2Moon) <= 1 ? 6 : 0);
  if (amkPos && [10, 9, 5, 1].includes(amkPos.houseNumber)) rawProf += 8;
  if ([1, 9, 10, 5, 11].includes(p10.houseNumber)) rawProf += 7;
  if (['Jupiter', 'Sun', 'Mars', 'Venus'].includes(h10Lord)) rawProf += 4;

  // Compare weighted evidence without normalizing the winner to a fixed percentage.
  const compare = (v:number) => chart.reliability.limited ? 0 : Math.round(v*10)/10;

  const style10 = SIGN_MONEY_STYLE[h10Sign];

  const modes: CareerModeScore[] = [
    {
      id: 'job' as CareerModeId,
      label: 'Salaried Job & Leadership',
      shortLabel: 'Job',
      score: compare(rawJob),
      bindus: b6,
      lordPlanet: h6Lord,
      lordHouse: p6.houseNumber,
      lordStrengthRatio: Number(r6.toFixed(2)),
      summary: `House 6 holds ${b6} bindus with lord ${h6Lord} in H${p6.houseNumber} (estimated Shadbala ${r6.toFixed(2)}×).`,
    },
    {
      id: 'business' as CareerModeId,
      label: 'Business & Partnerships',
      shortLabel: 'Business',
      score: compare(rawBusiness),
      bindus: b7,
      lordPlanet: h7Lord,
      lordHouse: p7.houseNumber,
      lordStrengthRatio: Number(r7.toFixed(2)),
      summary: `House 7 holds ${b7} bindus with lord ${h7Lord} in H${p7.houseNumber} (estimated Shadbala ${r7.toFixed(2)}×) & H11 gains at ${b11} bindus.`,
    },
    {
      id: 'profession' as CareerModeId,
      label: 'Specialized Profession',
      shortLabel: 'Profession',
      score: compare(rawProf),
      bindus: b10,
      lordPlanet: h10Lord,
      lordHouse: p10.houseNumber,
      lordStrengthRatio: Number(r10.toFixed(2)),
      summary: `House 10 holds ${b10} bindus with lord ${h10Lord} in H${p10.houseNumber} (estimated Shadbala ${r10.toFixed(2)}×)${reliableD10 ? ' and D10 '+d10LagnaSign+' rising' : ''}.`,
    },
  ].sort((a, b) => b.score - a.score);

  const winner = modes[0];
  const runnerUp = modes[1];
  const gap = winner.score - runnerUp.score;

  const close = gap <= 6;
  const marginNote = close ? 'Mixed evidence' : 'Stronger emphasis';
  const winningHeadline = chart.reliability.limited ? 'Career comparison needs a birth time' :
    close ? `Explore both ${winner.shortLabel} and ${runnerUp.shortLabel}` : winner.label;

  const bestRoles =
    winner.id === 'job'
      ? [
          `Senior specialist or manager inside ${style10.channels[0]}`,
          'Salaried role with clear bonus/equity upside and strong team',
          'Growth through authority, promotions, and compounding skill inside an established org',
        ]
      : winner.id === 'business'
        ? [
            `Founder or co-founder in ${style10.channels[0]}`,
            'Service agency, trading, or B2B partnerships with recurring retainers',
            'Scaling through sales systems, trusted partners, and customer distribution',
          ]
        : [
            `Independent practitioner / consultant in ${style10.channels[0]}`,
            'Craft-first role: expert advisor, doctor, engineer, designer, lawyer, or creator',
            'Earning through reputation, mastery, and high-trust client referrals',
          ];

  const avoidInCareer =
    winner.id === 'job'
      ? [
          'Quitting suddenly into unvalidated solo risk without 6+ months runway',
          'Picking chaotic startups with zero mentorship or vague role scope',
          style10.watchout,
        ]
      : winner.id === 'business'
        ? [
            'Staying stuck in flat salaried roles where upside is capped',
            'Verbal partnerships without written profit-share and exit terms',
            style10.watchout,
          ]
        : [
            'Becoming a generic commodity worker who competes only on low price',
            'Taking on heavy inventory or bloated staff before mastering your core craft',
            style10.watchout,
          ];

  const first30DayMove =
    winner.id === 'job'
      ? `Target 5 high-fit senior roles in ${style10.archetype} and ship one visible portfolio proof this month.`
      : winner.id === 'business'
        ? `Validate 1 repeatable offer with 3 real paying conversations before building anything big.`
        : `Publish 1 flagship case study demonstrating your mastery in ${style10.archetype} and raise your rate on the next inquiry.`;

  const whyThisWins = [
    `${winner.shortLabel} · ${winner.summary}`,
    `${runnerUp.shortLabel} · ${runnerUp.summary}`,
    reliableD10 ? `D10 rises in ${d10LagnaSign}. It has ${d10H6Count} bodies in H6 (service), ${d10H7Count} in H7 (partnerships) and ${d10H10Count} in H10 (specialization).` : 'D10 changes within your birth time range and was excluded.',
    `The Amatyakaraka is ${amkPlanetId}${amkPos ? ' in H'+amkPos.houseNumber : ''}. This comparison uses relative chart factors. It cannot measure your likelihood of success.`,
  ];

  return {
    close,
    winningMode: winner.id,
    winningLabel: close ? winningHeadline : winner.label,
    winningHeadline,
    marginNote,
    bestField: style10.archetype,
    bestRoles: close ? [winner.summary,runnerUp.summary,'Compare the work itself, available mentoring and responsibilities in each role.'] : bestRoles,
    avoidInCareer: close ? ['Committing solely on the strength of a chart comparison.',style10.watchout] : avoidInCareer,
    first30DayMove: close ? `Compare a sample week in each path · ${winner.shortLabel} and ${runnerUp.shortLabel}` : first30DayMove,
    amatyakaraka: amkPlanetId,
    d10LagnaSign: reliableD10 ? d10LagnaSign : 'uncertain',
    whyThisWins,
    modes,
  };
}

/**
 * Turn planetary strengths & developing planets into cozy, traceable daily habit remedies.
 */
export function computeRemedyHabits(chart: FullChartResult): RemedyHabit[] {
  const byRatio = chart.shadbala.slice().sort((a, b) => a.strengthRatio - b.strengthRatio);
  const weakSet = new Set(byRatio.slice(0, 3).map((s) => s.planet));

  // Preserve the original identifiers so existing completion logs still match.
  const habits: Array<[ClassicalPlanetId, string, RemedyHabit['timeSlot'], RemedyHabit['category']]> = [
    ['Sun', 'remedy-sun-water', 'Morning', 'remedy'],
    ['Mercury', 'remedy-mercury-nophone', 'Morning', 'mind'],
    ['Moon', 'remedy-moon-water', 'Midday', 'body'],
    ['Mars', 'remedy-mars-gym', 'Midday', 'body'],
    ['Jupiter', 'remedy-jupiter-wisdom', 'Midday', 'wealth'],
    ['Venus', 'remedy-venus-joy', 'Evening', 'remedy'],
    ['Saturn', 'remedy-saturn-sleep', 'Evening', 'body'],
  ];
  return habits.map<RemedyHabit>(([planet,id,timeSlot,category]) => {
    const position = chart.planets.find(p => p.id === planet)!;
    const strength = chart.shadbala.find(s => s.planet === planet)!;
    const theme = houses[position.houseNumber];
    const core = weakSet.has(planet);
    const [gift, caution, practice, support] = talent[planet];
    const purpose = core ? 'Practice for ' + caution.toLowerCase() : 'Build on ' + gift.toLowerCase();
    return {
      id, planet, timeSlot, category, durationLabel: '10 min',
      priority: core ? 'Core Remedy' : 'Daily Support',
      title: core ? support : practice,
      whyChart: `${planet} in ${position.signName}, H${position.houseNumber} · ${strength.strengthRatio.toFixed(2)}× strength. ${purpose} in ${theme.topic.toLowerCase()}. ${theme.reading}`,
    };
  }).sort((a,b) => Number(b.priority === 'Core Remedy') - Number(a.priority === 'Core Remedy'));
}

export function getLocalTodayYmd(utcOffsetMinutes?: number): string {
  const now = new Date();
  if (typeof utcOffsetMinutes === 'number') {
    const shifted = new Date(now.getTime() + utcOffsetMinutes * 60_000);
    return formatYmd(shifted);
  }
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Honest Action Energy Score (0–100) inspired by timingastrology.com,
 * transparently combining your real physical check-in (50 pts) + today's sky (50 pts),
 * along with explicit Lean Into vs. Keep Distance From lists.
 */
export function computeActionEnergyScore(
  schedule: DayCosmicSchedule,
  wellness: DailyWellnessLog
): ActionEnergySummary {
  // Body half (0..50): sleep, hydration, movement, mood/energy, no-phone morning
  const sleepPts = Math.min(16, Math.round((wellness.sleepHours / 8) * 10 + (wellness.sleepQuality / 5) * 6));
  const waterPts = Math.min(10, Math.round((wellness.waterGlasses / 8) * 10));
  const movePts = Math.min(9, Math.round((wellness.gymMinutes / 30) * 9));
  const moodBonus =
    wellness.mood === 'radiant' || wellness.mood === 'focused'
      ? 5
      : wellness.mood === 'calm'
        ? 4
        : 2;
  const energyPts = Math.min(10, Math.round((wellness.energy / 5) * 5) + moodBonus);
  const phonePts = wellness.noPhoneMorning ? 5 : 0;
  const chartOnly = wellness.checkInConfirmed === false;
  const bodyContribution = chartOnly ? 0 : Math.max(8, Math.min(50, sleepPts + waterPts + movePts + energyPts + phonePts));

  // Sky half (0..50): focus & wealth rating, waxing flow, Sandhi & retrograde friction
  const baseSky = ((schedule.focusRating + schedule.wealthRating) / 10) * 34;
  const waxPts = schedule.isWaxing ? 8 : 3;
  const sandhiPenalty = schedule.isMoonSandhi ? -9 : 4;
  const retroPenalty = Math.min(10, schedule.retrogradePlanets.length * 2.5);
  const skyContribution = Math.max(10, Math.min(50, Math.round(baseSky + waxPts + sandhiPenalty - retroPenalty)));

  const score = chartOnly ? skyContribution * 2 : Math.max(18, Math.min(98, bodyContribution + skyContribution));
  const label: ActionEnergySummary['label'] =
    score >= 78 ? 'Peak Flow' : score >= 62 ? 'Steady Drive' : score >= 45 ? 'Gentle Pace' : 'Recover First';

  const leanInto = [`${schedule.reading.action} · ${schedule.preferredWindow}`];
  if (schedule.isWaxing) {
    leanInto.push('Pitching, publishing, starting fresh drafts, and asking directly');
  } else {
    leanInto.push('Finishing open loops, editing work, simplifying clutter, and clearing admin');
  }
  if (chartOnly) {
    leanInto.push(schedule.reading.interpretation);
  } else if (wellness.sleepHours >= 7) {
    leanInto.push('Deep, uninterrupted 25–45 minute focus blocks before checking messages');
  } else {
    leanInto.push('Short 15-minute wins, hydration, and an early bedtime tonight');
  }

  const distanceFrom: string[] = [schedule.reading.caution];
  if (schedule.cautionWindows[0]) {
    distanceFrom.push(`Big irreversible decisions during ${schedule.cautionWindows[0].label} (${schedule.cautionWindows[0].timeRange})`);
  }
  if (schedule.isMoonSandhi) {
    distanceFrom.push('Launching brand-new commitments while the Moon switches signs');
  }
  if (schedule.retrogradePlanets.includes('Mercury')) {
    distanceFrom.push('Sending rushed agreements or emotional texts without proofreading');
  }
  if (!chartOnly && (wellness.waterGlasses < 4 || wellness.sleepHours < 6.5)) {
    distanceFrom.push('Pushing heavy caffeine or guilt-driven hustle on low recovery');
  }
  if (distanceFrom.length < 3) {
    distanceFrom.push('Doomscrolling in the first 30 minutes after waking or comparing timelines');
  }

  const headlineAdvice = chartOnly
    ? 'Confirm your check-in below to include sleep, mood and activity.'
    : label === 'Peak Flow'
      ? 'You have both recovery and clear timing behind you — finish your boldest move early.'
      : label === 'Steady Drive'
        ? 'Solid momentum today. Protect one golden window and skip noisy busywork.'
        : label === 'Gentle Pace'
          ? 'Keep promises small today: edit, follow up, walk, and hydrate instead of forcing leaps.'
          : 'Your body or sky signals a reset. Rest, clear tiny loose ends, and reschedule big bets.';

  return {
    score,
    label,
    chartOnly,
    skyContribution,
    bodyContribution,
    headlineAdvice,
    leanInto: leanInto.slice(0, 3),
    distanceFrom: distanceFrom.slice(0, 3),
  };
}

/**
 * Real 7-day rolling Weekly Cosmic Plan with Golden Day, Caution Day,
 * Lean Into / Keep Distance From lists, and practical weekly to-dos.
 */
export function computeWeeklyCosmicPlan(
  startDateYmd: string,
  chart: FullChartResult,
  settings: CalculationSettings
): WeeklyCosmicPlan {
  const [y, m, d] = startDateYmd.split('-').map(Number);
  const startUtc = new Date(Date.UTC(y, m - 1, d, 12));
  const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const days: WeekDaySummary[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(startUtc.getTime() + i * 86_400_000);
    const ymd = formatYmd(dt);
    const sch = computeDayCosmicSchedule(ymd, chart, settings, 'money');
    const reading = sch.reading;
    const tag = reading.priority >= 3.65 ? 'Golden Day' : reading.priority < 2.8 ? 'Caution Day' : 'Steady';
    const hora = sch.horas.filter(h => !h.isCaution).sort((a,b) => {
      const fit = (h: HoraWindow) => chart.reliability.limited ? 0 : 2 * Number(h.planet === reading.ruler)
        + Number(reading.period.lords.includes(h.planet))
        + (chart.shadbala.find(p => p.planet === h.planet)?.strengthRatio ?? 0);
      return fit(b) - fit(a);
    })[0];
    days.push({
      dateYmd: ymd, reading,
      shortDay: shortDays[dt.getUTCDay()],
      dayNum: String(dt.getUTCDate()),
      moonSignName: sch.moonSignName,
      moonPhaseLabel: sch.moonPhaseLabel,
      isWaxing: sch.isWaxing,
      isMoonSandhi: sch.isMoonSandhi,
      wealthRating: sch.wealthRating,
      focusRating: sch.focusRating,
      tag,
      leanInto: reading.action,
      distanceFrom: reading.caution,
      bestWindow: `${hora.planet} · ${hora.timeRange}`,
      cautionWindow: sch.cautionWindows.find(w => w.label === 'Rahu Kaal')!.timeRange,
    });
  }

  const ranked = days.slice().sort((a,b) => b.reading.priority - a.reading.priority);
  const goldenDay = ranked[0];
  const cautionDay = ranked[6];
  const endDt = new Date(startUtc.getTime() + 6 * 86_400_000);
  const rangeLabel = `${MONTH_SHORT[startUtc.getUTCMonth()]} ${startUtc.getUTCDate()}${startUtc.getUTCFullYear() !== endDt.getUTCFullYear() ? ', ' + y : ''} – ${MONTH_SHORT[endDt.getUTCMonth()]} ${endDt.getUTCDate()}, ${endDt.getUTCFullYear()}`;
  const weekTheme = goldenDay.reading.topic;
  const chosen = [goldenDay];
  for (const day of [cautionDay, ...ranked]) {
    if (chosen.length === 3) break;
    if (chosen.some(d => d.dateYmd === day.dateYmd || d.leanInto === day.leanInto)) continue;
    chosen.push(day);
  }
  for (const day of ranked) {
    if (chosen.length === 3) break;
    if (!chosen.includes(day)) chosen.push(day);
  }
  chosen.sort((a,b) => a.dateYmd.localeCompare(b.dateYmd));
  const weekLeanInto = chosen.map(d => `${d.shortDay} · ${d.leanInto}`);
  const weekDistanceFrom = chosen.map(d => `${d.shortDay} · ${d.distanceFrom}`);
  const suggestedWeeklyTodos = chosen.map(d => ({
    title: d.leanInto, dateYmd: d.dateYmd, category: d.reading.category,
    timeWindow: d.bestWindow, why: d.reading.reason,
  }));

  return {
    startDateYmd,
    rangeLabel,
    goldenDay,
    cautionDay,
    weekTheme,
    weekLeanInto,
    weekDistanceFrom,
    days,
    suggestedWeeklyTodos,
  };
}

/**
 * Turns a desired goal + personal friction into a realistic 10-minute first step
 * specifically built to close the execution gap.
 */
export function suggestExecutionMicroStep(desire: string, friction: ExecutionFriction): string {
  const clean = desire.trim().replace(/\.$/, '') || 'your goal';
  switch (friction) {
    case 'Overthinking':
      return `Write a messy 3-bullet outline for "${clean}" in 10 minutes — no editing allowed.`;
    case 'Low Energy':
      return `Drink a glass of water, stand for 2 minutes, then do only 1 tiny 5-minute piece of "${clean}".`;
    case 'No Clear First Step':
      return `Open a blank note and list the 3 smallest physical clicks needed to start "${clean}", then do #1.`;
    case 'Phone & Distraction':
      return `Put your phone in another room for 15 minutes and work exclusively on "${clean}".`;
    case 'Fear of Starting':
      return `Set a 10-minute timer to make a private "zero-pressure rough draft" of "${clean}".`;
  }
}


export { WEEKDAY_DAY_NAMES };
