import { RASHIS } from './constants';
import { signedDelta } from './timeAndAyanamsa';
import type { BirthProfile, ClassicalPlanetId, FullChartResult, PlanetPosition } from './types';
import type { PlannerTask } from './plannerTypes';

// Calendar dates and phase events belong to the profile's location, even when the
// browser is somewhere else or the birth and planning dates have different DST.
export function planningClock(birth: BirthProfile) {
  const profile = birth.planningPlace ?? birth;
  let formatter: Intl.DateTimeFormat | undefined;
  try {
    if (profile.timezoneId && profile.timezoneId !== 'Manual') {
      formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: profile.timezoneId, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      });
    }
  } catch { /* Older browsers may lack this IANA zone. */ }
  const offsetAt = (date: Date) => {
    if (!formatter) return profile.utcOffsetMinutes;
    const parts = Object.fromEntries(formatter.formatToParts(date).map(p => [p.type, Number(p.value)]));
    const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    return Math.round(wall / 60000) - Math.floor(date.getTime() / 60000);
  };
  const localDate = (instant: Date) =>
    new Date(instant.getTime() + offsetAt(instant) * 60000).toISOString().slice(0, 10);
  const noon = (ymd: string) => {
    const wall = new Date(ymd + 'T12:00Z');
    const approx = new Date(wall.getTime() - offsetAt(wall) * 60000);
    return new Date(wall.getTime() - offsetAt(approx) * 60000);
  };
  return { offsetAt, localDate, noon };
}

export function periodAt(chart: FullChartResult, date: Date) {
  const iso = date.toISOString();
  const contains = (node: {startDate: string; endDate: string}) => node.startDate <= iso && iso < node.endDate;
  const major = chart.reliability.approximate ? undefined : chart.vimshottariDashas.find(contains);
  const sub = major?.children?.find(contains);
  const minor = sub?.children?.find(contains);
  const lords = [major, sub, minor].flatMap(p => p ? [p.lord] : []);
  return {
    maha: major?.lord ?? '—', antar: sub?.lord ?? '—',
    label: lords.length ? lords.join(' / ') : chart.reliability.approximate ? 'Timing withheld · birth time uncertain' : 'Outside calculated dasha range',
    lords,
  };
}

type Theme = {
  topic: string;
  category: PlannerTask['category'];
  reading: string;
  start: string;
  review: string;
  caution: string;
};

export const houses: Record<number, Theme> = {
  1: { topic: 'Personal direction', category: 'personal', reading: 'Your own priorities may be easier to distinguish from what others expect.', start: 'Write one personal goal and block the first 20 minutes for it', review: 'Remove a commitment that no longer fits your priorities', caution: 'Taking on a new role without deciding what it replaces' },
  2: { topic: 'Resources and values', category: 'money', reading: 'A conversation about what you value may bring an overlooked cost into focus.', start: 'List the real cost of one goal, including your time', review: 'Check the last three recurring charges against what you actually use', caution: 'Treating an estimate as an agreed amount' },
  3: { topic: 'Writing and outreach', category: 'career', reading: 'A direct message could move a stalled conversation further than another round of planning.', start: 'Send a short proposal with one clear question', review: 'Edit an unsent draft and follow up with one contact', caution: 'Adding more context when the reader needs a simple request' },
  4: { topic: 'Home and stability', category: 'personal', reading: 'A small change to your surroundings could make it easier to settle into work.', start: 'Prepare a distraction-free corner for tomorrow’s first task', review: 'Clear one surface and put away the work you have finished', caution: 'Letting unfinished work crowd out time at home' },
  5: { topic: 'Creative practice', category: 'personal', reading: 'Play and experimentation may reveal which of your ideas deserves sustained attention.', start: 'Make a rough prototype and show it to one person', review: 'Revisit an old idea and save the part worth developing', caution: 'Abandoning a promising draft because it looks unfinished' },
  6: { topic: 'Routine and upkeep', category: 'health', reading: 'An everyday obstacle may point to a routine that would work better in smaller steps.', start: 'Attach a ten-minute movement break to a regular calendar event', review: 'Identify the habit you skip most and shorten its first step', caution: 'Trying to change several routines at once' },
  7: { topic: 'Partnerships', category: 'personal', reading: 'Differences in expectations may surface in one-to-one conversations.', start: 'Ask a collaborator what a good outcome looks like for them', review: 'Confirm who owns the next step in a shared project', caution: 'Assuming silence means agreement' },
  8: { topic: 'Shared responsibilities', category: 'money', reading: 'Hidden dependencies may become clearer when you review what you share with others.', start: 'List shared deadlines and agree on a backup owner', review: 'Check one shared expense or agreement for missing details', caution: 'Making a promise on someone else’s behalf' },
  9: { topic: 'Learning and guidance', category: 'career', reading: 'Someone with a different perspective could help you reframe a difficult question.', start: 'Ask a mentor for feedback on one specific decision', review: 'Turn a lesson from a recent project into a reusable checklist', caution: 'Collecting more advice without trying any of it' },
  10: { topic: 'Visible work', category: 'career', reading: 'Making your contribution visible may open a more useful discussion about your role.', start: 'Show one completed result and ask for a specific next responsibility', review: 'Document the outcome of your last project with one concrete example', caution: 'Promising an ambitious deadline before checking capacity' },
  11: { topic: 'Community and goals', category: 'career', reading: 'A connection you already have may be a better starting point than a cold introduction.', start: 'Invite a trusted peer to exchange feedback on a shared goal', review: 'Reconnect with a former teammate and share a useful update', caution: 'Agreeing to every invitation at the expense of your own goals' },
  12: { topic: 'Reflection and rest', category: 'remedy', reading: 'A quiet interval may help you notice which unfinished obligations are draining attention.', start: 'Reserve a screen-free interval and write down what can wait', review: 'Close one unfinished task and set a stopping time for the evening', caution: 'Filling every free moment with extra work' },
};

export const talent: Record<ClassicalPlanetId, [string, string, string, string]> = {
  Sun: ['Taking ownership', 'Carrying decisions alone', 'Name a decision you can own and explain why it matters', 'Ask for one dissenting view before settling on an answer'],
  Moon: ['Reading emotional cues', 'Absorbing other people’s moods', 'Check in with someone whose perspective has been missing', 'Write your own preference before hearing the group’s'],
  Mars: ['Starting difficult work', 'Acting before checking the scope', 'Take a first concrete step on the hardest open item', 'Define a stopping point before you start'],
  Mercury: ['Explaining complex ideas', 'Overthinking the wording', 'Explain one difficult idea in three sentences', 'Limit your draft to two passes and ask a reader what is unclear'],
  Jupiter: ['Connecting ideas', 'Expanding the scope too quickly', 'Teach someone the most useful lesson from a recent project', 'Test a single assumption before adding a new goal'],
  Venus: ['Building agreement', 'Avoiding useful disagreement', 'Identify a shared interest in a difficult conversation', 'Name one boundary before you offer a compromise'],
  Saturn: ['Following through', 'Setting an inflexible standard', 'Turn a recurring responsibility into a repeatable process', 'Define the smallest acceptable outcome and schedule a review'],
  Rahu: ['Exploring unfamiliar options', 'Chasing novelty', 'Try a small experiment outside your usual routine', 'Check an unfamiliar claim against a second source'],
  Ketu: ['Spotting what is unnecessary', 'Withdrawing too soon', 'Remove one needless step in a routine', 'Explain your reasoning before stepping away'],
};

// A closer contact calls for a more specific step in the same house topic.
const focusedActions: Record<number, string> = {
  1: 'Choose one decision you have been deferring and set a deadline',
  2: 'Agree on a spending limit for a shared goal before discussing options',
  3: 'Rewrite your opening sentence around what you need from the reader',
  4: 'Agree on a quiet hour at home with the people who share your space',
  5: 'Ask a reader or viewer which part of your draft held their attention',
  6: 'Move one recurring chore to a time when you can actually finish it',
  7: 'Tell a partner what you need and ask them to name one need in return',
  8: 'Write down who can resolve a delay in one shared responsibility',
  9: 'Apply one idea from a recent conversation to your current work',
  10: 'Share a short progress update that credits everyone who contributed',
  11: 'Introduce two people who could help each other with a specific goal',
  12: 'List your open tasks and move one out of this week to protect downtime',
};

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const rating = (n: number) => clamp(Math.round(n * 10) / 10, 1, 5);
const place = (p: PlanetPosition) => `${p.id} at ${p.degreeInSign.toFixed(1)}° ${p.signName} in H${p.houseNumber}`;

export function chartReading(chart: FullChartResult, transits: PlanetPosition[], instant: Date) {
  const natal = chart.planets.filter(p => p.dignity !== 'Outer');
  const moon = transits.find(p => p.id === 'Moon')!;
  const birthMoon = natal.find(p => p.id === 'Moon')!;
  const period = periodAt(chart, instant);
  const lordId = RASHIS[moon.signIndex].lord;
  const lord = natal.find(p => p.id === lordId)!;
  const strength = chart.shadbala.find(s => s.planet === lordId)!;
  const support = chart.ashtakavarga.sarva[moon.signIndex];
  if (chart.reliability.limited) {
    // The day may be organized around the sky, never the assumed noon houses.
    const theme = houses[moon.signIndex+1];
    const note = `The Moon is in ${moon.signName} at local noon. House and period predictions are omitted because the birth time is uncertain.`;
    const stable = natal.filter(p=>chart.reliability.stableSigns.includes(p.id) && p.signIndex === moon.signIndex);
    const reason = `${moon.signName} Moon` + (stable.length ? ' · same sign as natal '+stable.map(p=>p.id).join(', ') : ' · general reflection');
    return {topic: theme.topic, category: theme.category, house:0, ruler:lordId, action:theme.review, caution:theme.caution,
      interpretation: note, evidence:[reason,note],reason,period,priority:3,focus:3,
      scores:{money:3,career:3,health:3,relationships:3},
      scoreDetails:{money:note,career:note,relationships:note,health:note}};
  }
  const moonDistance = 1 + (moon.signIndex - birthMoon.signIndex + 12) % 12;
  const contacts = natal.map(p => ({ p, distance: Math.abs(signedDelta(moon.siderealLongitude, p.siderealLongitude)) }))
    .sort((a,b) => a.distance - b.distance);
  const closest = contacts[0];
  const close = !chart.reliability.approximate && closest.distance <= 4;
  const periodLink = period.lords.find(id => id === lordId || natal.some(p => p.id === id && p.signIndex === moon.signIndex));
  const edge = moon.degreeInSign >= 27.5;
  const pressure = close && ['Mars','Saturn','Rahu','Ketu'].includes(closest.p.id);
  // Planning weights are editorial heuristics, not probabilities. Keep unrounded
  // values for comparing dates so that rounded scores don't force the first day.
  const base = 3 + clamp((support - 28) / 9, -0.85, 0.85) + clamp((strength.strengthRatio - 1) * 1.5, -0.45, 0.45)
    + (periodLink ? 0.38 : 0) + ([1,3,6,7,10,11].includes(moonDistance) ? 0.24 : -0.15)
    + (close ? (pressure ? -0.62 : 0.45) * (1 - closest.distance / 5) : 0) - (edge ? 0.65 : 0);
  const driver = (id: ClassicalPlanetId) => transits.find(p => p.id === id)!;
  function domain(ids: ClassicalPlanetId[], targets: number[], act: string, review: string) {
    const planets = ids.map(driver);
    const activated = planets.reduce((total, p) => total +
      (targets.includes(p.houseNumber) ? 0.65 : -0.13) +
      clamp((chart.ashtakavarga.sarva[p.signIndex] - 28) / 24, -0.35, 0.35) +
      (period.lords.includes(p.id) ? 0.18 : 0) - (p.isRetrograde ? 0.26 : 0), 0);
    const score = rating(3 + (base - 3) * 0.55 + activated + (targets.includes(moon.houseNumber) ? 0.45 : -0.1));
    const support = planets.map(p => {
      const signals = [
        targets.includes(p.houseNumber) && 'supportive house',
        period.lords.includes(p.id) && 'active dasha',
        p.isRetrograde && 'retrograde',
      ].filter(Boolean);
      return `${p.id} in ${p.signName} H${p.houseNumber} (${chart.ashtakavarga.sarva[p.signIndex]} points${signals.length ? ', '+signals.join(', ') : ''})`;
    });
    return { score, detail: `${support.join(' · ')}. ${score >= 3.5 && !edge && !pressure ? act : review}` };
  }
  const money = domain(['Jupiter','Venus'], [2,5,9,11],
    'Set a measurable target for a savings goal.', 'Compare one recurring expense with the value you get from it.');
  const career = domain(['Sun','Mercury'], [1,3,6,10,11],
    'Share a recent result with someone who can act on it.', 'Check what is still missing from your next deliverable.');
  const relationships = domain(['Venus','Moon'], [4,5,7,11],
    'Make a specific invitation and leave room for a different suggestion.', 'Check whether both people understood a recent agreement the same way.');
  const health = domain(['Sun','Mars'], [1,3,5,6,9],
    'Set aside a time for a routine you want to keep.', 'Make the next repetition of a habit easier to start.');
  const scores = { money: money.score, career: career.score, relationships: relationships.score, health: health.score };
  const scoreDetails = { money: money.detail, career: career.detail, relationships: relationships.detail, health: health.detail };
  // Prefer the natal house of a close contact or an active period planet
  // when that planet is also activated by the day's sky.
  const active = period.lords.map(id=>natal.find(p=>p.id===id)!).filter(Boolean);
  const anchor = (close && !chart.reliability.approximate ? closest.p : undefined) ??
    active.find(p => p.signIndex === moon.signIndex || p.id === lordId) ??
    active.find(p => driver(p.id as ClassicalPlanetId).houseNumber === moon.houseNumber) ??
    active[0] ?? lord;
  const lead = close || periodLink || edge || !active.length ? anchor.houseNumber : moon.houseNumber;
  const theme = houses[lead];
  const linked = close ? talent[closest.p.id as ClassicalPlanetId] : null;
  const review = base < 2.85 || edge || pressure;
  const action = review ? theme.review : close || periodLink ? focusedActions[lead] : theme.start;
  const caution = linked && pressure ? linked[1] : theme.caution;
  const natalDetail = `H${moon.houseNumber} is ruled by ${lordId}. Your natal ${place(lord)} has an estimated strength ratio of ${strength.strengthRatio.toFixed(2)}× (${lord.dignity.toLowerCase()}).`;
  const movingLord = driver(lordId);
  const rulerTopic = houses[movingLord.houseNumber].topic.toLowerCase();
  const emphasis = `${anchor.id} in natal H${anchor.houseNumber} brings ${houses[anchor.houseNumber].topic.toLowerCase()} into focus.`;
  const interpretation = lead !== moon.houseNumber ? `${theme.reading} ${emphasis}` : movingLord.houseNumber === moon.houseNumber
    ? `${theme.reading} ${lordId === 'Moon' ? 'The Moon is in its own sign.' : 'The Moon shares this sign with its ruler, ' + lordId + '.'}`
    : `${theme.reading} ${lordId} now moves through H${movingLord.houseNumber}, bringing ${rulerTopic} into the picture.`;
  const evidence = [
    `${place(moon)}, ${moon.nakshatra.name} pada ${moon.nakshatra.pada}. This is house ${moonDistance} from your natal ${birthMoon.signName} Moon, with ${support} Ashtakavarga points in ${moon.signName}.`,
    natalDetail,
    `${place(anchor)} · ${close && !chart.reliability.approximate ? 'closest lunar contact' : active.includes(anchor) ? 'active period ruler' : 'ruler of the Moon’s sign'}. ${talent[anchor.id as ClassicalPlanetId][0]} is a useful skill here.`,
    `Transiting ${place(movingLord)}${movingLord.isRetrograde ? ' is retrograde' : ' is direct'}. ${movingLord.isRetrograde ? 'Revisit an earlier decision about ' + rulerTopic + '.' : 'Consider how ' + rulerTopic + ' could support this step.'}`,
    period.lords.length ? `Vimshottari period · ${period.label}.${periodLink ? ` ${periodLink} rules or occupies the Moon’s current sign in your birth chart.` : ''}` : period.label,
  ];
  if (close) evidence.push(`The Moon is ${closest.distance.toFixed(2)}° from your natal ${closest.p.id}. Watch for ${linked![pressure ? 1 : 0].toLowerCase()}.`);
  if (edge) evidence.push('The Moon is in the last 2.5° of this sign. Allow extra room for a change of plan.');
  return {
    topic: theme.topic + ' · ' + anchor.id, category: theme.category, house: lead, ruler: lordId,
    action, caution, interpretation, evidence, scores, scoreDetails, period,
    reason: `${moon.signName} Moon in H${moon.houseNumber} · ${close ? `${closest.distance.toFixed(1)}° from natal ${closest.p.id}` : `natal ${anchor.id} in H${anchor.houseNumber}`} · ${support} points`,
    priority: base, focus: rating(base + (scores.career - 3) * 0.35),
  };
}

export type ChartReading = ReturnType<typeof chartReading>;

export function natalTraits(chart: FullChartResult) {
  const entries = chart.shadbala.map(s => {
    const p = chart.planets.find(planet => planet.id === s.planet)!;
    const division = chart.divisionalCharts.D9.placements.find(item => item.id === p.id)!;
    const dignity = ['Own Sign','Moolatrikona','Exalted'].includes(p.dignity) ? 0.18 :
      p.dignity === 'Debilitated' ? -0.18 : p.dignity === 'Enemy' ? -0.08 : 0;
    const repeated = division.signIndex === p.signIndex;
    const ranking = s.strengthRatio + dignity + (repeated ? 0.08 : 0) - (p.isCombust ? 0.12 : 0);
    const evidence = [
      `Natal ${place(p)} · ${p.dignity}${p.isCombust ? ' · combust' : ''}`,
      `Shadbala ${s.rupas.toFixed(2)} / ${s.requiredRupas.toFixed(2)} rupas (${s.strengthRatio.toFixed(2)}×). D9 places ${p.id} in ${division.signName}, H${division.houseNumber}${repeated ? ', repeating the D1 sign' : ''}.`,
    ];
    const yoga = chart.yogas.find(y => y.present && y.strength !== 'Cancelled' && y.involvedPlanets.includes(p.id));
    if (yoga) evidence.push(`${yoga.name} · ${yoga.conditionsMet[0] || yoga.explanation}`);
    return { planet: s.planet, ranking, evidence, theme: houses[p.houseNumber], talent: talent[s.planet] };
  }).sort((a,b) => b.ranking - a.ranking);
  return { strengths: entries.slice(0,2), weaknesses: entries.slice(-2).reverse() };
}
