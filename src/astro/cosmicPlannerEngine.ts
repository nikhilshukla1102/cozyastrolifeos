import * as Astronomy from 'astronomy-engine';
import { RASHIS } from './constants';
import { computeTransits } from './engine';
import { computePanchang } from './panchang';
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
  const hourMs = Math.max(30 * 60_000, (ssMs - srMs) / 12);

  const startIdx = Math.max(0, CHALDEAN_ORDER.indexOf(varaLord));
  const preferred = GOAL_BENEFIC_PLANETS[goal];

  return Array.from({ length: 12 }, (_, i) => {
    const planet = CHALDEAN_ORDER[(startIdx + i) % 7];
    const sMs = srMs + i * hourMs;
    const eMs = srMs + (i + 1) * hourMs;
    const startLocal = formatLocalClock(sMs, utcOffsetMinutes);
    const endLocal = formatLocalClock(eMs, utcOffsetMinutes);
    const isGoldenForGoal = preferred[0] === planet || preferred[1] === planet;
    const isCaution = planet === 'Saturn' && goal === 'relationships';
    const qualityLabel: HoraWindow['qualityLabel'] = isGoldenForGoal
      ? 'Golden'
      : preferred.includes(planet)
        ? 'Supportive'
        : isCaution
          ? 'Rest'
          : 'Gentle';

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
  const { latitude, longitude, utcOffsetMinutes, placeName } = chart.profile;
  const panchang = computePanchang(dateYmd, latitude, longitude, utcOffsetMinutes, placeName, settings.ayanamsa);

  const [y, m, d] = dateYmd.split('-').map(Number);
  const noonUtc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0) - utcOffsetMinutes * 60_000);
  const transits = computeTransits(noonUtc, settings, chart.ascendantSignIndex);

  const moonT = transits.planets.find((p) => p.id === 'Moon')!;
  const elongation = ((moonT.siderealLongitude - panchang.sunSidereal) + 360) % 360;
  const phase = getMoonPhaseLabel(elongation);
  const isMoonSandhi = moonT.degreeInSign >= 27.5;

  const moonHouseFromLagna = ((moonT.signIndex - chart.ascendantSignIndex + 12) % 12) + 1;
  const bindus = chart.ashtakavarga.sarva[moonT.signIndex] ?? 28;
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

  // Build ranked Golden Windows (Abhijit + Auspicious Choghadiya + Top Goal Hora)
  const goldenWindows: DayCosmicSchedule['goldenWindows'] = [
    {
      label: 'Abhijit Victory Window',
      timeRange: panchang.abhijitMuhurat,
      reason: 'Midday solar peak — ideal for high-stakes moves, launches, and key decisions.',
      planet: 'Sun',
    },
  ];
  const topChog = panchang.choghadiyaDay.filter((c) => c.quality === 'Auspicious');
  if (topChog[0]) {
    goldenWindows.push({
      label: `${topChog[0].name} Flow Window`,
      timeRange: topChog[0].timeRange,
      reason: 'Auspicious daytime slot suited for steady execution and productive momentum.',
      planet: panchang.vara.lord,
    });
  }
  const topHora = horas.find((h) => h.isGoldenForGoal);
  if (topHora) {
    goldenWindows.push({
      label: `${topHora.planet} Power Hora (${goal})`,
      timeRange: topHora.timeRange,
      reason: topHora.bestFor,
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
      reason: 'Pause risky financial commitments; focus on wrapping up existing tasks.',
    },
  ];
  if (isMoonSandhi) {
    cautionWindows.unshift({
      label: 'Moon Sign Transition (Sandhi)',
      timeRange: 'Next few hours',
      reason: `Moon is at ${moonT.degreeInSign.toFixed(1)}° ${moonT.signName} — finish open loops before starting fresh ventures.`,
    });
  }

  const focusRating = Math.max(
    2,
    Math.min(5, Math.round(3 + (bindus >= 30 ? 1 : bindus < 24 ? -1 : 0) + (isMoonSandhi ? -1 : 0) + (panchang.tithi.paksha === 'Shukla Paksha' ? 0.5 : 0)))
  );
  const wealthRating = Math.max(
    2,
    Math.min(5, Math.round(3 + ([2, 9, 10, 11].includes(moonHouseFromLagna) ? 1 : 0) + (bindus >= 29 ? 1 : 0) + (retrogradePlanets.includes('Mercury') ? -0.5 : 0) + (isMoonSandhi ? -1 : 0)))
  );

  const dayTone = isMoonSandhi
    ? 'Gentle Transition Day'
    : wealthRating >= 5
      ? 'Golden Money & Action Day'
      : phase.isWaxing
        ? 'Growth & Momentum Day'
        : 'Refine, Review & Restore Day';

  const daySummary = `Moon moves through ${moonT.signName} (your House ${moonHouseFromLagna}) during ${panchang.tithi.name} · ${panchang.nakshatra.name}. ${
    phase.isWaxing
      ? 'Waxing light supports starting, pitching, and building new momentum.'
      : 'Waning light favors finishing, auditing money, releasing clutter, and deep rest.'
  }`;

  const journalPrompt = [
    `Where in House ${moonHouseFromLagna} (${RASHIS[moonT.signIndex].name} Moon) do you feel ready for more calm and clarity today?`,
    `What one small money or career step during Abhijit (${panchang.abhijitMuhurat}) would make future-you proud?`,
    `Which habit or distraction is quietly draining your energy this ${panchang.vara.name}?`,
  ][panchang.vara.index % 3];

  return {
    dateYmd,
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

function getDashaAtDate(chart: FullChartResult, targetDate: Date): { maha: string; antar: string } {
  const ts = targetDate.getTime();
  for (const maha of chart.vimshottariDashas) {
    const ms = new Date(maha.startDate).getTime();
    const me = new Date(maha.endDate).getTime();
    if (ts >= ms && ts <= me) {
      let antar = '';
      if (maha.children) {
        for (const a of maha.children) {
          const as = new Date(a.startDate).getTime();
          const ae = new Date(a.endDate).getTime();
          if (ts >= as && ts <= ae) {
            antar = a.lord;
            break;
          }
        }
      }
      return { maha: maha.lord, antar: antar || maha.lord };
    }
  }
  return { maha: chart.vimshottariDashas[0]?.lord || 'Sun', antar: 'Moon' };
}

/**
 * Real 12-month Dream Auto-Planner for any target year (e.g., 2027).
 * Uses real astronomy-engine planetary transits + moon phase searches + natal Ashtakavarga & Dashas.
 */
export function computeYearAutoPlan(
  year: number,
  chart: FullChartResult,
  settings: CalculationSettings
): YearAutoPlan {
  const months: MonthPlan[] = [];
  const ascIdx = chart.ascendantSignIndex;

  for (let m = 0; m < 12; m++) {
    const midDate = new Date(Date.UTC(year, m, 15, 12, 0, 0));
    const transits = computeTransits(midDate, settings, ascIdx);
    const byId = (id: PlanetPosition['id']) => transits.planets.find((p) => p.id === id)!;

    const jup = byId('Jupiter');
    const sat = byId('Saturn');
    const sun = byId('Sun');
    const mar = byId('Mars');
    const ven = byId('Venus');
    const mer = byId('Mercury');

    const jupHouse = ((jup.signIndex - ascIdx + 12) % 12) + 1;
    const satHouse = ((sat.signIndex - ascIdx + 12) % 12) + 1;
    const sunHouse = ((sun.signIndex - ascIdx + 12) % 12) + 1;
    const marHouse = ((mar.signIndex - ascIdx + 12) % 12) + 1;
    const venHouse = ((ven.signIndex - ascIdx + 12) % 12) + 1;

    const sunBindus = chart.ashtakavarga.sarva[sun.signIndex] ?? 28;
    const jupBindus = chart.ashtakavarga.sarva[jup.signIndex] ?? 28;

    const retrogrades: string[] = [];
    if (mer.isRetrograde) retrogrades.push('Mercury');
    if (ven.isRetrograde) retrogrades.push('Venus');
    if (mar.isRetrograde) retrogrades.push('Mars');
    if (jup.isRetrograde) retrogrades.push('Jupiter');
    if (sat.isRetrograde) retrogrades.push('Saturn');

    // Real New Moon & Full Moon inside this month via astronomy-engine
    const startMonth = new Date(Date.UTC(year, m, 1, 0, 0, 0));
    const nm = Astronomy.SearchMoonPhase(0, startMonth, 31);
    const fm = Astronomy.SearchMoonPhase(180, startMonth, 31);
    const newMoonDate = nm && nm.date.getUTCMonth() === m ? formatYmd(nm.date) : null;
    const fullMoonDate = fm && fm.date.getUTCMonth() === m ? formatYmd(fm.date) : null;

    const dasha = getDashaAtDate(chart, midDate);

    // Deterministic scores grounded in house activation + Ashtakavarga + retrogrades
    let wealthScore = 3;
    if ([2, 5, 9, 10, 11].includes(jupHouse)) wealthScore += 1;
    if ([2, 11, 10, 1].includes(sunHouse)) wealthScore += 1;
    if ([2, 11, 7, 1].includes(venHouse)) wealthScore += 0.5;
    if (jupBindus >= 30) wealthScore += 0.5;
    if (mer.isRetrograde) wealthScore -= 0.7;
    if (ven.isRetrograde) wealthScore -= 0.5;

    let careerScore = 3;
    if ([1, 6, 10, 11].includes(sunHouse)) careerScore += 1;
    if ([1, 10, 11, 9].includes(jupHouse)) careerScore += 0.8;
    if ([3, 6, 10, 11].includes(marHouse)) careerScore += 0.6;
    if (sunBindus >= 30) careerScore += 0.5;
    if (mar.isRetrograde) careerScore -= 0.6;

    let relationshipScore = 3;
    if ([1, 5, 7, 11].includes(venHouse)) relationshipScore += 1;
    if ([1, 5, 7, 9].includes(jupHouse)) relationshipScore += 0.8;
    if (ven.isRetrograde) relationshipScore -= 0.8;

    let energyScore = 3;
    if ([1, 3, 6, 10, 11].includes(sunHouse)) energyScore += 0.8;
    if ([6, 8, 12].includes(marHouse)) energyScore -= 0.5;
    if ([8, 12].includes(sunHouse)) energyScore -= 0.4;
    if (retrogrades.length >= 3) energyScore -= 0.6;

    const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));
    const wS = clamp(wealthScore);
    const cS = clamp(careerScore);
    const rS = clamp(relationshipScore);
    const eS = clamp(energyScore);

    const avg = (wS + cS + rS + eS) / 4;
    const isGoldenMonth = avg >= 3.9 || (wS >= 5 && cS >= 4);
    const overallTag: MonthPlan['overallTag'] = isGoldenMonth
      ? 'Golden Month'
      : avg >= 3.4
        ? 'Momentum'
        : mer.isRetrograde || ven.isRetrograde || avg < 2.8
          ? 'Rest & Review'
          : 'Steady Build';

    const dominantPlanet: ClassicalPlanetId =
      wS >= cS && wS >= rS ? 'Jupiter' : cS >= rS ? 'Sun' : 'Venus';

    const theme =
      wS >= 5
        ? 'Peak Income & Opportunity Window'
        : cS >= 5
          ? 'Visibility, Launches & Promotion'
          : isGoldenMonth && mer.isRetrograde
            ? 'Golden Opportunity · Verify Details'
            : mer.isRetrograde
              ? 'Audit, Edit & Renegotiate'
              : ven.isRetrograde
                ? 'Values, Pricing & Heart Alignment'
                : jupHouse === 10 || jupHouse === 11
                  ? 'Scale What Already Works'
                  : sunHouse === 12 || sunHouse === 8
                    ? 'Deep Rest, Strategy & Inner Reset'
                    : 'Consistent Systems & Habit Building';

    const bestFor =
      wS >= 4 && cS >= 4
        ? 'Pitching, raising rates, launching products, closing key deals'
        : mer.isRetrograde
          ? 'Fixing bottlenecks, updating portfolios, reconnecting with past leads'
          : rS >= 4
            ? 'Partnerships, collaborations, client trust, creative polish'
            : 'Building steady assets, gym/sleep discipline, deep focus blocks';

    const cautionNote =
      retrogrades.length > 0
        ? `${retrogrades.join(', ')} retrograde — double-check details, budgets, and timelines.`
        : sunHouse === 8 || sunHouse === 12
          ? 'Protect sleep and lower overwhelm; avoid impulsive commitments.'
          : 'Clean forward sky — execute your top 1–2 priorities without distraction.';

    const suggestedTasks: MonthPlan['suggestedTasks'] = [
      {
        title:
          wS >= 4
            ? `Launch or pitch a high-leverage money offer in ${MONTH_SHORT[m]}`
            : `Audit income, expenses, and recurring leaks in ${MONTH_SHORT[m]}`,
        category: 'money',
        why: `Wealth flow rated ${wS}/5 · Sun in H${sunHouse}, Jupiter in H${jupHouse}.`,
      },
      {
        title:
          cS >= 4
            ? `Publish your flagship work or ask for expanded scope`
            : `Refine systems, portfolio, and skill stack quietly`,
        category: 'career',
        why: `Career momentum ${cS}/5 under ${dasha.maha}/${dasha.antar} chapter.`,
      },
      {
        title:
          energyScore <= 2.6
            ? `Prioritize 7.5+ hrs sleep & restorative walks all month`
            : `Lock in 4× weekly strength/movement + morning sunlight`,
        category: 'health',
        why: `Body energy score ${eS}/5 · Mars in H${marHouse}.`,
      },
    ];

    const distanceFrom: string[] = [];
    if (mer.isRetrograde) distanceFrom.push('Signing vague contracts without a second read');
    if (ven.isRetrograde) distanceFrom.push('Impulse luxury purchases or hasty relationship ultimatums');
    if (mar.isRetrograde) distanceFrom.push('Forcing arguments or rushing physical overload');
    if (sunHouse === 8 || sunHouse === 12) distanceFrom.push('Late-night overwork and high-ego confrontations');
    if (wS <= 2) distanceFrom.push('Speculative bets or big unresearched financial leaps');
    if (distanceFrom.length === 0) {
      distanceFrom.push('Scattering attention across too many side projects at once');
      distanceFrom.push('Skipping sleep or recovery just because energy feels high');
    }

    months.push({
      monthIndex: m,
      monthName: MONTH_NAMES[m],
      shortName: MONTH_SHORT[m],
      year,
      theme,
      dominantPlanet,
      wealthScore: wS,
      careerScore: cS,
      relationshipScore: rS,
      energyScore: eS,
      overallTag,
      isGoldenMonth,
      jupiterHouse: jupHouse,
      saturnHouse: satHouse,
      sunHouse,
      marsHouse: marHouse,
      retrogrades,
      newMoonDate,
      fullMoonDate,
      activeMaha: dasha.maha,
      activeAntar: dasha.antar,
      bestFor,
      cautionNote,
      distanceFrom,
      suggestedTasks,
    });
  }

  const goldenMonths = months.filter((mo) => mo.isGoldenMonth).map((mo) => mo.monthIndex);
  const wealthPeakMonths = months
    .slice()
    .sort((a, b) => b.wealthScore - a.wealthScore || b.careerScore - a.careerScore)
    .slice(0, 3)
    .map((mo) => mo.monthIndex)
    .sort((a, b) => a - b);

  const quarterThemes = (['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q, qi) => {
    const slice = months.slice(qi * 3, qi * 3 + 3);
    const best = slice.slice().sort((a, b) => b.wealthScore + b.careerScore - (a.wealthScore + a.careerScore))[0];
    return {
      quarter: q,
      title:
        qi === 0
          ? `Set Foundations & Seed ${best.shortName}`
          : qi === 1
            ? `Expand Reach Around ${best.shortName}`
            : qi === 2
              ? `Harvest Deals & Refine Systems`
              : `Compound Gains & Plan Next Cycle`,
      focus: (best.wealthScore >= best.careerScore ? 'money' : 'career') as 'money' | 'career',
      rationale: `${best.monthName} stands out in ${q} (Wealth ${best.wealthScore}/5, Career ${best.careerScore}/5, ${best.activeMaha}/${best.activeAntar} chapter).`,
    };
  });

  const peakNames = wealthPeakMonths.map((i) => MONTH_SHORT[i]).join(', ');

  return {
    year,
    headline: `Your ${year} Divine Blueprint`,
    overview: `Based on your ${RASHIS[ascIdx].name} Rising chart and real ${year} planetary transits, your strongest wealth & growth peaks cluster around ${peakNames}. Align big launches with Golden Months and treat retrograde windows as calm upgrade seasons.`,
    goldenMonths,
    wealthPeakMonths,
    months,
    yearGoalsSuggested: quarterThemes,
  };
}

/**
 * Signature USP: Personalized Wealth & Money-Making Direction Engine
 * derived from 2nd, 10th, 11th houses, D2 Hora, D10 Dashamsha, Shadbala, Ashtakavarga, and Dhana Yogas.
 */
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
  const d10H6Count = d10.placements.filter((p) => p.id !== 'Ascendant' && p.houseNumber === 6).length;
  const d10H7Count = d10.placements.filter((p) => p.id !== 'Ascendant' && p.houseNumber === 7).length;
  const d10H10Count = d10.placements.filter((p) => p.id !== 'Ascendant' && p.houseNumber === 10).length;

  // Jaimini Amatyakaraka (AmK = career significator)
  const amk = chart.jaimini.charaKarakas.find((k) => k.code === 'AmK');
  const amkPlanetId = amk?.planet || h10Lord;
  const amkPos = chart.planets.find((p) => p.id === amkPlanetId);

  // Raw multi-factor scores
  let rawJob = b6 * 1.15 + r6 * 18 + planetsInH(6).length * 6 + d10H6Count * 5 + (d2Moon > d2Sun ? 7 : 0);
  if (amkPos && [6, 2, 11].includes(amkPos.houseNumber)) rawJob += 8;
  if ([6, 10, 11].includes(p6.houseNumber)) rawJob += 6;
  if (['Saturn', 'Mercury'].includes(h10Lord)) rawJob += 3;

  let rawBusiness = b7 * 1.15 + r7 * 18 + planetsInH(7).length * 6 + d10H7Count * 5 + (b11 >= 30 ? 6 : 0) + (d2Sun > d2Moon ? 8 : 0);
  if (amkPos && [7, 11, 1, 3].includes(amkPos.houseNumber)) rawBusiness += 8;
  if ([7, 10, 11, 2].includes(p7.houseNumber)) rawBusiness += 6;
  if (planetsInH(7).some((p) => ['Rahu', 'Mercury', 'Venus'].includes(p.id))) rawBusiness += 5;

  let rawProf = b10 * 1.18 + r10 * 18 + planetsInH(10).length * 6 + d10H10Count * 6 + (Math.abs(d2Sun - d2Moon) <= 1 ? 6 : 0);
  if (amkPos && [10, 9, 5, 1].includes(amkPos.houseNumber)) rawProf += 8;
  if ([1, 9, 10, 5, 11].includes(p10.houseNumber)) rawProf += 7;
  if (['Jupiter', 'Sun', 'Mars', 'Venus'].includes(h10Lord)) rawProf += 4;

  // Normalize smoothly to 52..94% for clear human comparison
  const maxRaw = Math.max(rawJob, rawBusiness, rawProf, 1);
  const toPct = (v: number) => Math.max(44, Math.min(94, Math.round((v / maxRaw) * 86 + (v === maxRaw ? 4 : 0))));

  const style10 = SIGN_MONEY_STYLE[h10Sign];

  const modes: CareerModeScore[] = [
    {
      id: 'job' as CareerModeId,
      label: 'Salaried Job & Leadership',
      shortLabel: 'Job',
      score: toPct(rawJob),
      bindus: b6,
      lordPlanet: h6Lord,
      lordHouse: p6.houseNumber,
      lordStrengthRatio: Number(r6.toFixed(2)),
      summary: `House 6 holds ${b6} bindus with lord ${h6Lord} in H${p6.houseNumber} (Shadbala ${r6.toFixed(2)}×).`,
    },
    {
      id: 'business' as CareerModeId,
      label: 'Business & Partnerships',
      shortLabel: 'Business',
      score: toPct(rawBusiness),
      bindus: b7,
      lordPlanet: h7Lord,
      lordHouse: p7.houseNumber,
      lordStrengthRatio: Number(r7.toFixed(2)),
      summary: `House 7 holds ${b7} bindus with lord ${h7Lord} in H${p7.houseNumber} (Shadbala ${r7.toFixed(2)}×) & H11 gains at ${b11} bindus.`,
    },
    {
      id: 'profession' as CareerModeId,
      label: 'Specialized Profession',
      shortLabel: 'Profession',
      score: toPct(rawProf),
      bindus: b10,
      lordPlanet: h10Lord,
      lordHouse: p10.houseNumber,
      lordStrengthRatio: Number(r10.toFixed(2)),
      summary: `House 10 holds ${b10} bindus with lord ${h10Lord} in H${p10.houseNumber} (Shadbala ${r10.toFixed(2)}×) & D10 ${d10LagnaSign} rising.`,
    },
  ].sort((a, b) => b.score - a.score);

  const winner = modes[0];
  const runnerUp = modes[1];
  const gap = winner.score - runnerUp.score;

  const marginNote =
    gap >= 10
      ? `Clear #1 match (+${gap} pts over ${runnerUp.shortLabel})`
      : gap >= 4
        ? `Strongest lead (+${gap} pts over ${runnerUp.shortLabel})`
        : `Slight edge (+${gap} pts over ${runnerUp.shortLabel} — hybrid friendly)`;

  const winningHeadline =
    winner.id === 'job'
      ? `Your #1 Path: Salaried Job & Structured Growth`
      : winner.id === 'business'
        ? `Your #1 Path: Business, Trade & Ownership`
        : `Your #1 Path: Specialized Independent Profession`;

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
    `${winner.label} scores highest across Sarvashtakavarga (${winner.bindus} bindus), lord strength (${winner.lordPlanet} at ${winner.lordStrengthRatio}× Shadbala), and D10 career alignment.`,
    `Your Jaimini career planet (Amatyakaraka) is ${amkPlanetId}${amkPos ? ` in House ${amkPos.houseNumber}` : ''}, paired with D10 ${d10LagnaSign} rising.`,
    `D2 wealth Hora split (${d2Sun} Sun / ${d2Moon} Moon) ${
      d2Sun > d2Moon
        ? 'favors independent ownership and direct leverage.'
        : d2Moon > d2Sun
          ? 'favors steady, collaborative, trust-based compensation.'
          : 'supports blending mastery with strong client partnerships.'
    }`,
  ];

  return {
    winningMode: winner.id,
    winningLabel: winner.label,
    winningHeadline,
    marginNote,
    bestField: style10.archetype,
    bestRoles,
    avoidInCareer,
    first30DayMove,
    amatyakaraka: amkPlanetId,
    d10LagnaSign,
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

  const library: RemedyHabit[] = [
    {
      id: 'remedy-sun-water',
      title: 'Offer water to the morning Sun (Surya Arghya) & get 5 min daylight',
      planet: 'Sun',
      timeSlot: 'Morning',
      category: 'remedy',
      priority: weakSet.has('Sun') ? 'Core Remedy' : 'Daily Support',
      whyChart: weakSet.has('Sun')
        ? 'Sun is a developing planet in your Shadbala — sunrise water & light build confidence and vitality.'
        : 'Anchors circadian energy, clarity, and leadership presence.',
      durationLabel: '5 min',
    },
    {
      id: 'remedy-mercury-nophone',
      title: 'No phone for the first 45 min + read 10 pages',
      planet: 'Mercury',
      timeSlot: 'Morning',
      category: 'mind',
      priority: weakSet.has('Mercury') ? 'Core Remedy' : 'Daily Support',
      whyChart: weakSet.has('Mercury')
        ? 'Calms mental scatter and directly sharpens Mercury focus, speech, and deal clarity.'
        : 'Protects deep cognitive sharpness before messages pull attention away.',
      durationLabel: '20 min',
    },
    {
      id: 'remedy-moon-water',
      title: 'Hydrate 8 glasses of water + 5 slow breaths before meals',
      planet: 'Moon',
      timeSlot: 'Midday',
      category: 'body',
      priority: weakSet.has('Moon') ? 'Core Remedy' : 'Daily Support',
      whyChart: weakSet.has('Moon')
        ? 'Supports Moon emotional balance, calm digestion, and steady intuition.'
        : 'Keeps emotional rhythm grounded across busy hours.',
      durationLabel: 'All day',
    },
    {
      id: 'remedy-mars-gym',
      title: 'Strength workout, brisk walk, or gym session',
      planet: 'Mars',
      timeSlot: 'Midday',
      category: 'body',
      priority: weakSet.has('Mars') ? 'Core Remedy' : 'Daily Support',
      whyChart: weakSet.has('Mars')
        ? 'Channels Mars into disciplined strength, courage, and clear follow-through.'
        : 'Builds physical stamina and burns nervous tension.',
      durationLabel: '40 min',
    },
    {
      id: 'remedy-jupiter-wisdom',
      title: 'Ship 1 high-leverage money/career action in Golden Window',
      planet: 'Jupiter',
      timeSlot: 'Midday',
      category: 'wealth',
      priority: weakSet.has('Jupiter') ? 'Core Remedy' : 'Daily Support',
      whyChart: weakSet.has('Jupiter')
        ? 'Strengthens Jupiter through purposeful growth and generous contribution.'
        : 'Turns timing awareness into real compounding income.',
      durationLabel: '60 min',
    },
    {
      id: 'remedy-venus-joy',
      title: 'Tidy your desk + 10 min evening gratitude or creative calm',
      planet: 'Venus',
      timeSlot: 'Evening',
      category: 'remedy',
      priority: weakSet.has('Venus') ? 'Core Remedy' : 'Daily Support',
      whyChart: weakSet.has('Venus')
        ? 'Balances Venus with beauty, gratitude, and calm self-worth.'
        : 'Closes the workday gracefully and welcomes restful sleep.',
      durationLabel: '10 min',
    },
    {
      id: 'remedy-saturn-sleep',
      title: 'Screens off 30 min before bed & consistent lights-out',
      planet: 'Saturn',
      timeSlot: 'Evening',
      category: 'body',
      priority: weakSet.has('Saturn') ? 'Core Remedy' : 'Daily Support',
      whyChart: weakSet.has('Saturn')
        ? 'Honors Saturn discipline with restorative rhythm and steady consistency.'
        : 'Locks in deep recovery so tomorrow’s focus stays sharp.',
      durationLabel: 'Evening',
    },
  ];

  // Bubble core remedies first, keeping natural Morning -> Midday -> Evening flow inside each group
  return library.sort((a, b) => {
    if (a.priority === b.priority) return 0;
    return a.priority === 'Core Remedy' ? -1 : 1;
  });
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
  const bodyContribution = Math.max(8, Math.min(50, sleepPts + waterPts + movePts + energyPts + phonePts));

  // Sky half (0..50): focus & wealth rating, waxing flow, Sandhi & retrograde friction
  const baseSky = ((schedule.focusRating + schedule.wealthRating) / 10) * 34;
  const waxPts = schedule.isWaxing ? 8 : 3;
  const sandhiPenalty = schedule.isMoonSandhi ? -9 : 4;
  const retroPenalty = Math.min(10, schedule.retrogradePlanets.length * 2.5);
  const skyContribution = Math.max(10, Math.min(50, Math.round(baseSky + waxPts + sandhiPenalty - retroPenalty)));

  const score = Math.max(18, Math.min(98, bodyContribution + skyContribution));
  const label: ActionEnergySummary['label'] =
    score >= 78 ? 'Peak Flow' : score >= 62 ? 'Steady Drive' : score >= 45 ? 'Gentle Pace' : 'Recover First';

  const leanInto: string[] = [];
  if (schedule.goldenWindows[0]) {
    leanInto.push(`Your single highest-leverage move during ${schedule.goldenWindows[0].timeRange}`);
  }
  if (schedule.isWaxing) {
    leanInto.push('Pitching, publishing, starting fresh drafts, and asking directly');
  } else {
    leanInto.push('Finishing open loops, editing work, simplifying clutter, and clearing admin');
  }
  if (wellness.sleepHours >= 7) {
    leanInto.push('Deep, uninterrupted 25–45 minute focus blocks before checking messages');
  } else {
    leanInto.push('Short 15-minute wins, hydration, and an early bedtime tonight');
  }

  const distanceFrom: string[] = [];
  if (schedule.cautionWindows[0]) {
    distanceFrom.push(`Big irreversible decisions during ${schedule.cautionWindows[0].label} (${schedule.cautionWindows[0].timeRange})`);
  }
  if (schedule.isMoonSandhi) {
    distanceFrom.push('Launching brand-new commitments while the Moon switches signs');
  }
  if (schedule.retrogradePlanets.includes('Mercury')) {
    distanceFrom.push('Sending rushed agreements or emotional texts without proofreading');
  }
  if (wellness.waterGlasses < 4 || wellness.sleepHours < 6.5) {
    distanceFrom.push('Pushing heavy caffeine or guilt-driven hustle on low recovery');
  }
  if (distanceFrom.length < 3) {
    distanceFrom.push('Doomscrolling in the first 30 minutes after waking or comparing timelines');
  }

  const headlineAdvice =
    label === 'Peak Flow'
      ? 'You have both recovery and clear timing behind you — finish your boldest move early.'
      : label === 'Steady Drive'
        ? 'Solid momentum today. Protect one golden window and skip noisy busywork.'
        : label === 'Gentle Pace'
          ? 'Keep promises small today: edit, follow up, walk, and hydrate instead of forcing leaps.'
          : 'Your body or sky signals a reset. Rest, clear tiny loose ends, and reschedule big bets.';

  return {
    score,
    label,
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
  const startUtc = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0));
  const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const days: WeekDaySummary[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(startUtc.getTime() + i * 86_400_000);
    const ymd = formatYmd(dt);
    const sch = computeDayCosmicSchedule(ymd, chart, settings, 'money');
    const combined = sch.wealthRating + sch.focusRating - (sch.isMoonSandhi ? 2 : 0);
    const tag: WeekDaySummary['tag'] =
      sch.isMoonSandhi || combined <= 5
        ? 'Caution Day'
        : combined >= 8
          ? 'Golden Day'
          : 'Steady';

    days.push({
      dateYmd: ymd,
      shortDay: shortDays[dt.getUTCDay()],
      dayNum: String(dt.getUTCDate()),
      moonSignName: sch.moonSignName,
      moonPhaseLabel: sch.moonPhaseLabel,
      isWaxing: sch.isWaxing,
      isMoonSandhi: sch.isMoonSandhi,
      wealthRating: sch.wealthRating,
      focusRating: sch.focusRating,
      tag,
      leanInto: sch.isWaxing
        ? `Move forward on ${sch.moonSignName} Moon tasks & book ${sch.goldenWindows[0]?.label || 'midday focus'}.`
        : `Finish open loops, review numbers, and simplify on ${sch.moonSignName} Moon.`,
      distanceFrom: sch.isMoonSandhi
        ? 'Pause brand-new starts during the Moon sign shift.'
        : `Avoid big promises inside ${sch.cautionWindows[0]?.label || 'Rahu Kaal'} (${sch.cautionWindows[0]?.timeRange || 'low hour'}).`,
      bestWindow: sch.goldenWindows[0]?.timeRange || 'Midday peak',
      cautionWindow: sch.cautionWindows[0]?.timeRange || 'Rahu Kaal',
    });
  }

  const goldenDay = days
    .slice()
    .sort((a, b) => (b.wealthRating + b.focusRating - (b.isMoonSandhi ? 3 : 0)) - (a.wealthRating + a.focusRating - (a.isMoonSandhi ? 3 : 0)))[0];

  const cautionDay = days
    .slice()
    .sort((a, b) => (a.wealthRating + a.focusRating - (a.isMoonSandhi ? 3 : 0)) - (b.wealthRating + b.focusRating - (b.isMoonSandhi ? 3 : 0)))[0];

  const waxingCount = days.filter((dy) => dy.isWaxing).length;
  const endDt = new Date(startUtc.getTime() + 6 * 86_400_000);
  const rangeLabel = `${MONTH_SHORT[startUtc.getUTCMonth()]} ${startUtc.getUTCDate()} – ${MONTH_SHORT[endDt.getUTCMonth()]} ${endDt.getUTCDate()}`;

  const weekTheme =
    waxingCount >= 4
      ? 'Build, Pitch & Follow Through'
      : waxingCount <= 2
        ? 'Simplify, Audit & Restore Energy'
        : 'Balance Output with Smart Editing';

  const weekLeanInto = [
    `Schedule your hardest call or creative ship on ${goldenDay.shortDay} (${goldenDay.dayNum}) · ${goldenDay.bestWindow}`,
    'Lock in morning water + 10-minute movement before opening social apps',
    'Close 1 overdue task you have been procrastinating on since last week',
  ];

  const weekDistanceFrom = [
    `Keep ${cautionDay.shortDay} (${cautionDay.dayNum}) light — skip high-stakes debates or rushed signings`,
    'Saying yes to draining favors that crowd out your Golden Day window',
    'Judging progress only by mood instead of small completed reps',
  ];

  const suggestedWeeklyTodos: WeeklyCosmicPlan['suggestedWeeklyTodos'] = [
    {
      title: `Ship your #1 money or career priority on ${goldenDay.shortDay}`,
      dateYmd: goldenDay.dateYmd,
      category: 'money',
      timeWindow: goldenDay.bestWindow,
      why: `Strongest flow day of the week (Wealth ${goldenDay.wealthRating}/5, Focus ${goldenDay.focusRating}/5).`,
    },
    {
      title: `Mid-week money & inbox cleanup`,
      dateYmd: days[2].dateYmd,
      category: 'career',
      timeWindow: days[2].bestWindow,
      why: 'Clears mental drag so your execution gap stays tiny.',
    },
    {
      title: `Protect rest, walk & early bedtime on ${cautionDay.shortDay}`,
      dateYmd: cautionDay.dateYmd,
      category: 'health',
      timeWindow: 'Evening Wind-Down',
      why: `Lowest-force day of the week — great for recovery & reflection.`,
    },
  ];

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
