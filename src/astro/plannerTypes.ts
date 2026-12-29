import type { ChartReading } from './chartGuidance';
import type { ClassicalPlanetId } from './types';

export type CosmicGoal = 'money' | 'career' | 'focus' | 'relationships' | 'health';

export interface HoraWindow {
  index: number;
  planet: ClassicalPlanetId;
  startLocal: string;
  endLocal: string;
  timeRange: string;
  isGoldenForGoal: boolean;
  isCaution: boolean;
  qualityLabel: 'Golden' | 'Supportive' | 'Gentle' | 'Rest';
  bestFor: string;
}

export interface DayCosmicSchedule {
  reading: ChartReading;
  dateYmd: string;
  moonSignName: string;
  moonSignIndex: number;
  moonHouseFromLagna: number;
  moonPhaseLabel: string;
  moonElongationDeg: number;
  isWaxing: boolean;
  isMoonSandhi: boolean; // last 2.5 deg of a sign (void-style caution)
  moonNextSignAtDeg: number;
  dayTone: string;
  daySummary: string;
  focusRating: number; // 1..5
  wealthRating: number; // 1..5
  abhijit: { timeRange: string; caution: boolean };
  preferredWindow: string;
  goldenWindows: Array<{ label: string; timeRange: string; reason: string; planet: ClassicalPlanetId }>;
  cautionWindows: Array<{ label: string; timeRange: string; reason: string }>;
  horas: HoraWindow[];
  sunriseLocal: string;
  sunsetLocal: string;
  tithiName: string;
  paksha: string;
  nakshatraName: string;
  nakshatraLord: ClassicalPlanetId;
  varaName: string;
  varaLord: ClassicalPlanetId;
  retrogradePlanets: string[];
  activeGoal: CosmicGoal;
  journalPrompt: string;
}

export interface ForecastDay {
  dateYmd: string;
  reading: ChartReading;
}

export interface MonthPlan {
  solarReading: string;
  scoreDetails: ChartReading['scoreDetails'];
  highlights: ForecastDay[];
  reviewDay: ForecastDay;
  events: string[];
  changes: import('./timeline').SkyChange[];
  dayCount: number;
  monthIndex: number; // 0..11
  monthName: string;
  shortName: string;
  year: number;
  theme: string;
  dominantPlanet: ClassicalPlanetId;
  wealthScore: number; // 1..5
  careerScore: number; // 1..5
  relationshipScore: number; // 1..5
  energyScore: number; // 1..5
  overallTag: 'Golden Month' | 'Momentum' | 'Steady Build' | 'Rest & Review';
  isGoldenMonth: boolean;
  jupiterHouse: number;
  saturnHouse: number;
  sunHouse: number;
  marsHouse: number;
  retrogrades: string[];
  newMoonDate: string | null;
  fullMoonDate: string | null;
  activeMaha: string;
  activeAntar: string;
  bestFor: string;
  cautionNote: string;
  distanceFrom: string[];
  suggestedTasks: Array<{
    dateYmd: string;
    title: string;
    category: 'money' | 'career' | 'health' | 'remedy' | 'personal';
    why: string;
  }>;
}

export interface YearAutoPlan {
  followingChanges: import('./timeline').SkyChange[];
  year: number;
  headline: string;
  overview: string;
  goldenMonths: number[]; // 0..11 indices
  wealthPeakMonths: number[]; // 0..11 indices
  months: MonthPlan[];
  yearGoalsSuggested: Array<{
    monthIndex: number;
    quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
    title: string;
    focus: 'money' | 'career' | 'health' | 'relationships';
    rationale: string;
  }>;
}

export interface MoneyPathCard {
  id: string;
  title: string;
  fit: 'Primary Path' | 'Strong Side Stream' | 'Long-Term Asset';
  drivenBy: string;
  whyItFitsYou: string;
  practicalMoves: string[];
  idealDay: string;
}

export type CareerModeId = 'job' | 'business' | 'profession';

export interface CareerModeScore {
  id: CareerModeId;
  label: string; // e.g., "Salaried Job"
  shortLabel: string; // "Job" | "Business" | "Profession"
  score: number; // Internal comparison only, never a probability
  bindus: number;
  lordPlanet: ClassicalPlanetId;
  lordHouse: number;
  lordStrengthRatio: number;
  summary: string;
}

export interface CareerVerdictReport {
  close: boolean;
  winningMode: CareerModeId;
  winningLabel: string;
  winningHeadline: string;
  marginNote: string; // e.g., "Clear lead (+14 pts over Business)"
  bestField: string;
  bestRoles: string[];
  avoidInCareer: string[];
  first30DayMove: string;
  amatyakaraka: string;
  d10LagnaSign: string;
  whyThisWins: string[];
  modes: CareerModeScore[]; // sorted descending by score
}

export interface WealthDirectionReport {
  headline: string;
  wealthStyle: 'Self-Built & Independent' | 'Collaborative & Network-Led' | 'Balanced Creator-Advisor';
  summary: string;
  d2Summary: string;
  house2Summary: string;
  house10Summary: string;
  house11Summary: string;
  strongestMoneyPlanet: ClassicalPlanetId;
  moneyDayOfWeek: string;
  bindus2: number;
  bindus10: number;
  bindus11: number;
  careerVerdict: CareerVerdictReport;
  moneyPaths: MoneyPathCard[];
  watchouts: string[];
  topWealthMonths: Array<{ monthName: string; year: number; score: number; reason: string }>;
  wealthRituals: Array<{ title: string; planet: ClassicalPlanetId; frequency: string; why: string }>;
}

export interface RemedyHabit {
  id: string;
  title: string;
  planet: ClassicalPlanetId;
  timeSlot: 'Morning' | 'Midday' | 'Evening';
  category: 'remedy' | 'body' | 'mind' | 'wealth';
  priority: 'Core Remedy' | 'Daily Support';
  whyChart: string;
  durationLabel: string;
  isCustom?: boolean;
}

export interface DailyWellnessLog {
  checkInConfirmed?: boolean;
  dateYmd: string;
  completedHabitIds: string[];
  waterGlasses: number; // goal 8
  gymMinutes: number;
  gymType: 'Strength' | 'Walk' | 'Yoga' | 'Cardio' | 'Rest';
  sleepHours: number;
  sleepQuality: number; // 1..5
  mood: 'radiant' | 'calm' | 'focused' | 'tired' | 'heavy';
  energy: number; // 1..5
  noPhoneMorning: boolean;
  journalEntry: string;
}

export interface PlannerTask {
  id: string;
  title: string;
  dateYmd: string; // YYYY-MM-DD
  timeWindow: string; // e.g. "Morning Golden Hour" or "11:45 AM"
  category: 'money' | 'career' | 'health' | 'remedy' | 'personal';
  done: boolean;
  source?: string; // e.g. "2027 Auto-Plan · Jan" or "Wealth Blueprint"
  notes?: string;
}

export interface ActionEnergySummary {
  chartOnly: boolean;
  score: number; // 0..100 honest readiness blend
  label: 'Peak Flow' | 'Steady Drive' | 'Gentle Pace' | 'Recover First';
  skyContribution: number; // 0..50
  bodyContribution: number; // 0..50
  headlineAdvice: string;
  leanInto: string[];
  distanceFrom: string[];
}

export interface WeekDaySummary {
  reading: ChartReading;
  dateYmd: string;
  shortDay: string; // Mon, Tue...
  dayNum: string; // 28
  moonSignName: string;
  moonPhaseLabel: string;
  isWaxing: boolean;
  isMoonSandhi: boolean;
  wealthRating: number;
  focusRating: number;
  tag: 'Golden Day' | 'Steady' | 'Caution Day';
  leanInto: string;
  distanceFrom: string;
  bestWindow: string;
  cautionWindow: string;
}

export interface WeeklyCosmicPlan {
  startDateYmd: string;
  rangeLabel: string;
  goldenDay: WeekDaySummary;
  cautionDay: WeekDaySummary;
  weekTheme: string;
  weekLeanInto: string[];
  weekDistanceFrom: string[];
  days: WeekDaySummary[];
  suggestedWeeklyTodos: Array<{
    title: string;
    dateYmd: string;
    category: PlannerTask['category'];
    timeWindow: string;
    why: string;
  }>;
}

export type ExecutionFriction =
  | 'Overthinking'
  | 'Low Energy'
  | 'No Clear First Step'
  | 'Phone & Distraction'
  | 'Fear of Starting';

export interface ExecutionGoal {
  id: string;
  desire: string;
  friction: ExecutionFriction;
  microStep: string;
  category: PlannerTask['category'];
  done: boolean;
  createdYmd: string;
}

