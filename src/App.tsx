import { ReadingDate } from './components/ReadingDate';
import { validDay } from './astro/readingRequest';
import { LifeReportView } from './components/LifeReportView';
import { ReadingPreferences, RestoreProfile } from './components/ReadingPreferences';
import { timeNote } from './astro/reliability';
import type { PlannerData } from './useProfilePlanner';
import { ProfileProgress } from './components/ProfileProgress';
import { SwotView } from './components/SwotView';
import { planningClock,periodAt } from './astro/chartGuidance';
import { useProfilePlanner } from './useProfilePlanner';
import { useYearPlan } from './useYearPlan';
import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Compass,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  computeFullChart,
  computeTransits,
  DEFAULT_SETTINGS,
} from './astro/engine';
import {
  computeDayCosmicSchedule,
  computeRemedyHabits,
  computeWealthDirection,
  computeWeeklyCosmicPlan,
  getLocalTodayYmd,
  suggestExecutionMicroStep,
} from './astro/cosmicPlannerEngine';
import { DIVISIONAL_METADATA, PLANET_META, RASHIS } from './astro/constants';
import {
  getInitials,
  getTimeGreeting,
  HOUSE_PLAIN,
  PLANET_COZY,
  SIGN_VIBES,
} from './astro/friendlyGuides';
import { formatDms, formatUtcOffset } from './astro/timeAndAyanamsa';
import type {
  BirthProfile,
  CalculationSettings,
  ChartStyle,
  DivisionalCode,
  PlanetId,
  SupportedLanguage,
} from './astro/types';
import type {
  CosmicGoal,
  DailyWellnessLog,
  ExecutionFriction,
  ExecutionGoal,
  PlannerTask,
  RemedyHabit,
  YearAutoPlan,
} from './astro/plannerTypes';
import { SpotlightCard } from './components/SpotlightCard';
import { PlanetEmblem } from './components/PlanetEmblem';

import { InteractiveChartSvg } from './components/InteractiveChartSvg';
import { BirthProfileModal, formatGenderLabel } from './components/BirthProfileModal';
import { DashaView } from './components/DashaView';
import { StrengthsYogasView } from './components/StrengthsYogasView';
import { PanchangView } from './components/PanchangView';
import { MatchingView } from './components/MatchingView';
import { DocsAndSettingsView } from './components/DocsAndSettingsView';
import { TodaySanctuaryView } from './components/TodaySanctuaryView';
import { CosmicScheduleView } from './components/CosmicScheduleView';
import { PlannerHubView } from './components/PlannerHubView';
import { WealthDirectionView } from './components/WealthDirectionView';
import { CozyAstroWordmark } from './components/CozyAstroOrbitLogo';
import { WelcomeProfileGate } from './components/WelcomeProfileGate';
const AstroLifeAI = React.lazy(() => import('./astrolife-ai/AstroLifeAI'));

const NavagrahaOrrery3D = React.lazy(async () => {
  const module = await import('./components/NavagrahaOrrery3D');
  return {default: module.NavagrahaOrrery3D};
});

type PrimaryTab = 'today' | 'planner' | 'timing' | 'wealth' | 'universe';
type UniverseSubTab =
  | 'report'
  | 'ai'
  | 'sky'
  | 'charts'
  | 'swot'
  | 'dashas'
  | 'panchang'
  | 'strengths'
  | 'matching'
  | 'settings';

const STORAGE_PROFILES_KEY = 'jyotish_kendra_profiles_v1';
const STORAGE_SETTINGS_KEY = 'jyotish_kendra_settings_v1';
const STORAGE_ACTIVE_KEY = 'jyotish_kendra_active_profile_v1';
const STORAGE_THEME_KEY = 'jyotish_kendra_theme_v3';
const AVATAR_TONES = [
  'bg-[#E6D4B8] text-[#4E3718] dark:bg-[#493A27] dark:text-[#F4DEBA]',
  'bg-[#D7E4D5] text-[#28452A] dark:bg-[#273A2B] dark:text-[#CFE5CE]',
  'bg-[#DDD5EC] text-[#3B2E58] dark:bg-[#362C4B] dark:text-[#E2DAF7]',
  'bg-[#EBD5D2] text-[#5B2E29] dark:bg-[#492C2B] dark:text-[#F4D8D5]',
];

const LEGACY_SAMPLE_IDS = new Set(['profile-varanasi-1990', 'profile-mumbai-1993']);

function loadProfiles(): BirthProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BirthProfile[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p) => p && !LEGACY_SAMPLE_IDS.has(p.id));
  } catch {
    return [];
  }
}

function loadSettings(): CalculationSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<CalculationSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialDark(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // ignore storage errors
  }
  return false; // Cozy Pearlescent Aurora light glass default
}

function createEmptyWellness(dateYmd: string): DailyWellnessLog {
  return {
    dateYmd,
    completedHabitIds: [],
    checkInConfirmed: false,
    waterGlasses: 0,
    gymMinutes: 0,
    gymType: 'Rest',
    sleepHours: 7.5,
    sleepQuality: 4,
    mood: 'calm',
    energy: 4,
    noPhoneMorning: false,
    journalEntry: '',
  };
}

export default function App() {
  const [profiles, setProfiles] = useState<BirthProfile[]>(loadProfiles);
  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_KEY) || '';
      return LEGACY_SAMPLE_IDS.has(saved) ? '' : saved;
    } catch {
      return '';
    }
  });
  const [hasEnteredWorkspace, setHasEnteredWorkspace] = useState<boolean>(false);
  const [settings, setSettings] = useState<CalculationSettings>(loadSettings);
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('today');
  const [universeTab, setUniverseTab] = useState<UniverseSubTab>('report');
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [isDark, setIsDark] = useState<boolean>(loadInitialDark);
  const [modalOpen, setModalOpen] = useState(false);
  const [setupStep, setSetupStep] = useState<number | null>(null);
  const [plannerMode, setPlannerMode] = useState<'year' | 'weekly' | 'todos'>('todos');
  const [initialAsk,setInitialAsk]=useState(false);
  const [profileSaveError,setProfileSaveError]=useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Productivity & cosmic timing state
  const [selectedDate, setDay] = useState<string>(() => getLocalTodayYmd());
  const setSelectedDate=(value:string)=>{if(validDay(value))setDay(value)};
  const [scheduleGoal, setScheduleGoal] = useState<CosmicGoal>('money');
  const plannerYear=Number(selectedDate.slice(0,4));
  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0] || null;
  const {
    tasks, setTasks, wellnessMap, setWellnessMap, customHabits, setCustomHabits,
    executionGoals, setExecutionGoals, removePlanner, data, importPlanner, setJournal, setWork, storageError,
  } = useProfilePlanner(activeProfile?.id || '');

  // Chart suite interactive states (Simple friendly view default!)
  const [chartMode, setChartMode] = useState<'simple' | 'pro'>('simple');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('north');
  const [divisionalCode, setDivisionalCode] = useState<DivisionalCode>('D1');
  const [showAspects, setShowAspects] = useState(true);
  const [showTransits, setShowTransits] = useState(false);
  const [selectedPlanetId, setSelectedPlanetId] = useState<PlanetId | null>('Sun');

  const todayYmd = activeProfile ? planningClock(activeProfile).localDate(new Date()) : getLocalTodayYmd();

  const pushToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  // Sync Tailwind v4 class-based dark mode on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Persist user data locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
      localStorage.setItem(STORAGE_ACTIVE_KEY, activeProfileId);
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      setProfileSaveError(true);
    }
  }, [profiles, activeProfileId, settings]);

  const chart = useMemo(
    () => (hasEnteredWorkspace && activeProfile ? computeFullChart(activeProfile, settings) : null),
    [activeProfile, settings, hasEnteredWorkspace]
  );

  const [transitMinute, setTransitMinute] = useState(() => Date.now());
  useEffect(() => {
    if (!showTransits || primaryTab !== 'universe' || universeTab !== 'charts') return;
    setTransitMinute(Date.now());
    const timer = window.setInterval(() => setTransitMinute(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, [showTransits, primaryTab, universeTab]);
  const timingChart = setupStep === 0 ? null : chart;
  const readingInstant=useMemo(()=>timingChart?planningClock(timingChart.profile).noon(selectedDate):new Date(),[timingChart,selectedDate]);
  const liveTransits = useMemo(
    () => timingChart ? computeTransits(selectedDate===todayYmd?new Date(transitMinute):readingInstant, settings, timingChart.ascendantSignIndex) : null,
    [settings,timingChart,transitMinute,todayYmd,selectedDate,readingInstant]
  );
  const todaySchedule = useMemo(
    () => timingChart ? computeDayCosmicSchedule(todayYmd, timingChart, settings, scheduleGoal) : null,
    [todayYmd, timingChart, settings, scheduleGoal]
  );
  const readingYear = primaryTab === 'today' ? Number(todayYmd.slice(0,4)) : plannerYear;
  const yearPlan = useYearPlan(timingChart, readingYear);

  useEffect(() => {
    if (setupStep === null || !chart) return;
    if (setupStep === 2 && !chart.reliability.limited) {
      const week = computeWeeklyCosmicPlan(todayYmd, chart, settings);
      setTasks(previous => previous.length ? previous : week.suggestedWeeklyTodos.map((task, index) => ({
        id: `week-${chart.profile.id}-${index}`, title: task.title, dateYmd: task.dateYmd,
        category: task.category, timeWindow: task.timeWindow, notes: task.why, done: false, source: 'First week',
      })));
    }
    if (setupStep === 3 && (!yearPlan || yearPlan.year!==Number(todayYmd.slice(0,4)))) return;
    const timer = window.setTimeout(() => setSetupStep(setupStep < 3 ? setupStep + 1 : null), 560);
    return () => window.clearTimeout(timer);
  }, [setupStep, chart, todayYmd, settings, yearPlan]);

  const wealthReport = useMemo(
    () => (chart && yearPlan ? computeWealthDirection(chart, yearPlan) : null),
    [chart, yearPlan]
  );

  const habitChart = chart?.reliability.limited || (setupStep !== null && setupStep < 2) ? null : chart;
  const baseRemedyHabits = useMemo(() => habitChart ? computeRemedyHabits(habitChart) : [], [habitChart]);
  const allHabits = useMemo(
    () => [...baseRemedyHabits, ...customHabits],
    [baseRemedyHabits, customHabits]
  );

  const todayWellness = wellnessMap[todayYmd] || createEmptyWellness(todayYmd);

  const activeDivChart = chart?.divisionalCharts[chartMode === 'simple' ? 'D1' : divisionalCode] ?? null;
  const activeDivMeta = DIVISIONAL_METADATA.find((d) => d.code === divisionalCode)!;
  const selectedPlanet = chart
    ? chart.planets.find((p) => p.id === selectedPlanetId) || chart.planets[0]
    : null;

  const placement = activeDivChart?.placements.find(p => p.id === selectedPlanet?.id);
  const placementRuler = placement && activeDivChart?.placements.find(p => p.id === RASHIS[placement.signIndex].lord);
  const selectedStrength = chart?.shadbala.find(p => p.planet === selectedPlanetId);
  const selectedYogas = chart?.yogas.filter(y => y.present && y.strength !== 'Cancelled' && selectedPlanetId && y.involvedPlanets.includes(selectedPlanetId));
  const sun = chart ? chart.planets.find((p) => p.id === 'Sun')! : null;
  const moon = chart ? chart.planets.find((p) => p.id === 'Moon')! : null;
  const ascSign = chart ? RASHIS[chart.ascendantSignIndex] : null;
  const firstName = activeProfile
    ? activeProfile.name.replace(/\(.*?\)/g, '').trim().split(/\s+/)[0] || 'Friend'
    : 'Friend';
  const greeting = getTimeGreeting();

  // Handlers
  const selectProfile = (profile: BirthProfile) => {
    const localDate = planningClock(profile).localDate(new Date());
    setInitialAsk(false);
    setActiveProfileId(profile.id);
    setSelectedDate(localDate);
    setPlannerMode('todos');
    setToast(null);
  };

  function restore(profile:BirthProfile, backup:PlannerData) {
    setProfiles(all=>[profile,...all]);importPlanner(profile.id,backup);selectProfile(profile);
    setHasEnteredWorkspace(true);setPrimaryTab('today');window.scrollTo(0,0);
  }
  function openReport(ask=false) {
    setInitialAsk(ask);
    setUniverseTab('report');setPrimaryTab('universe');window.scrollTo(0,0);
  }
  const handleSelectProfileAndEnter = (profileId: string) => {
    selectProfile(profiles.find(p => p.id === profileId)!);
    setHasEnteredWorkspace(true);
    setPrimaryTab('today');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProfile = (profile: BirthProfile) => {
    setProfiles((prev) => [profile, ...prev]);
    selectProfile(profile);
    setSetupStep(0);
    setHasEnteredWorkspace(true);
    setPrimaryTab('today');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteProfile = (id: string) => {
    const next = profiles.filter((p) => p.id !== id);
    setProfiles(next);
    removePlanner(id);
    if (next.length === 0) {
      setActiveProfileId('');
      setHasEnteredWorkspace(false);
    } else if (activeProfileId === id) {
      selectProfile(next[0]);
    }
  };

  const handleUpdateSettings = (patch: Partial<CalculationSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateWellness = (patch: Partial<DailyWellnessLog>) => {
    setWellnessMap((prev) => {
      const curr = prev[todayYmd] || createEmptyWellness(todayYmd);
      return { ...prev, [todayYmd]: { ...curr, ...patch } };
    });
  };

  const handleToggleHabit = (habitId: string) => {
    setWellnessMap((prev) => {
      const curr = prev[todayYmd] || createEmptyWellness(todayYmd);
      const exists = curr.completedHabitIds.includes(habitId);
      return {
        ...prev,
        [todayYmd]: {
          ...curr,
          completedHabitIds: exists
            ? curr.completedHabitIds.filter((id) => id !== habitId)
            : [...curr.completedHabitIds, habitId],
        },
      };
    });
  };

  const handleAddCustomHabit = (title: string, timeSlot: RemedyHabit['timeSlot']) => {
    const newHabit: RemedyHabit = {
      id: `custom-habit-${Date.now()}`,
      title,
      planet: 'Moon',
      timeSlot,
      category: 'body',
      priority: 'Daily Support',
      whyChart: 'Personal daily anchor you added to your sanctuary.',
      durationLabel: 'Daily',
      isCustom: true,
    };
    setCustomHabits((prev) => [...prev, newHabit]);
    pushToast('Added custom ritual');
  };

  const handleDeleteCustomHabit = (habitId: string) => {
    setCustomHabits((prev) => prev.filter((h) => h.id !== habitId));
  };

  const handleAddTask = (
    title: string,
    category: PlannerTask['category'],
    timeWindow: string,
    dateYmd: string = todayYmd,
    source?: string,
    notes?: string
  ) => {
    if (tasks.some(t=>t.dateYmd===dateYmd && t.title===title && t.timeWindow===timeWindow)) {
      pushToast('That action is already on your plan.');return;
    }
    const newTask: PlannerTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      dateYmd,
      timeWindow,
      category,
      done: false,
      source, notes,
    };
    setTasks((prev) => [newTask, ...prev]);
    pushToast(`Scheduled: ${title.slice(0, 38)}${title.length > 38 ? '…' : ''}`);
  };

  const handleToggleTask = (taskId: string) => {
    setTasks((prev) => prev.map((tk) => (tk.id === taskId ? { ...tk, done: !tk.done } : tk)));
  };

  const handleUpdateTask = (taskId: string, patch: Partial<PlannerTask>) => {
    setTasks((prev) => prev.map((tk) => (tk.id === taskId ? { ...tk, ...patch } : tk)));
    pushToast('Updated plan');
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((tk) => tk.id !== taskId));
  };

  const handleClearCompletedTasks = () => {
    setTasks((prev) => prev.filter((tk) => !tk.done));
    pushToast('Cleared completed tasks');
  };

  const handleMoveOverdueToToday = () => {
    let moved = 0;
    setTasks((prev) =>
      prev.map((tk) => {
        if (!tk.done && tk.dateYmd < todayYmd) {
          moved += 1;
          return { ...tk, dateYmd: todayYmd, timeWindow: 'Moved to Today' };
        }
        return tk;
      })
    );
    if (moved > 0) pushToast(`Moved ${moved} overdue task${moved === 1 ? '' : 's'} to today`);
  };

  const openMyCharts = () => {
    setPrimaryTab('universe');
    setUniverseTab('charts');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAutoPopulateYear = (plan: YearAutoPlan): number => {
    const newItems: PlannerTask[] = [];
    for (const mo of plan.months) {
      const topSuggested = mo.suggestedTasks.find(task => task.dateYmd >= todayYmd);
      if (!topSuggested) continue;
      const already = tasks.some((tk) => tk.title === topSuggested.title && tk.dateYmd === topSuggested.dateYmd);
      if (already) continue;
      newItems.push({
        id: `auto-${plan.year}-${mo.monthIndex}-${Date.now()}`,
        title: topSuggested.title,
        dateYmd: topSuggested.dateYmd,
        timeWindow: 'Flexible',
        notes: topSuggested.why,
        category: topSuggested.category,
        done: false,
        source: `${plan.year} Auto-Plan`,
      });
    }
    if (newItems.length > 0) {
      setTasks((prev) => [...newItems, ...prev]);
      pushToast(`Auto-planned ${newItems.length} ${plan.year} plans`);
    }
    return newItems.length;
  };

  const handleAddExecutionGoal = (
    desire: string,
    friction: ExecutionFriction,
    category: PlannerTask['category']
  ) => {
    const newGoal: ExecutionGoal = {
      id: `goal-${Date.now()}`,
      desire,
      friction,
      microStep: suggestExecutionMicroStep(desire, friction),
      category,
      done: false,
      createdYmd: todayYmd,
    };
    setExecutionGoals((prev) => [newGoal, ...prev]);
    pushToast('Created your 10-minute bridge');
  };

  const handleToggleExecutionGoal = (id: string) => {
    setExecutionGoals((prev) => prev.map((g) => (g.id === id ? { ...g, done: !g.done } : g)));
  };

  const handleDeleteExecutionGoal = (id: string) => {
    setExecutionGoals((prev) => prev.filter((g) => g.id !== id));
  };

  // Strict 3-zone Top Bar: 5 clean single-line navigation links
  const navItems: Array<{ id: PrimaryTab; label: string; shortLabel: string; icon: React.ReactNode }> = [
    { id: 'today', label: 'Today', shortLabel: 'Today', icon: <Sun className="w-4 h-4" /> },
    { id: 'planner', label: 'Planner', shortLabel: 'Planner', icon: <CalendarCheck2 className="w-4 h-4" /> },
    { id: 'timing', label: 'Timing', shortLabel: 'Timing', icon: <Clock className="w-4 h-4" /> },
    { id: 'wealth', label: 'Wealth', shortLabel: 'Wealth', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'universe', label: 'My Universe', shortLabel: 'Universe', icon: <Sparkles className="w-4 h-4" /> },
  ];

  const universeSubTabs: Array<{ id: UniverseSubTab; label: string }> = [
    { id: 'report', label: 'Life report' },
    { id: 'ai', label: 'AstroLife AI' },
    { id: 'sky', label: 'Sky & 3D' },
    { id: 'charts', label: 'Birth Chart' },
    { id: 'swot', label: 'SWOT' },
    { id: 'dashas', label: 'Life Chapters' },
    { id: 'panchang', label: 'Almanac' },
    { id: 'strengths', label: 'Strengths & Yogas' },
    { id: 'matching', label: 'Match' },
    { id: 'settings', label: 'Preferences' },
  ];

  if (hasEnteredWorkspace && activeProfile && (setupStep !== null || !yearPlan)) {
    return <ProfileProgress name={firstName} step={setupStep} />;
  }

  // First Page: Calm Profile Picker / Creator (no confusing reference profiles)
  if (
    !hasEnteredWorkspace ||
    !activeProfile ||
    !chart ||
    !liveTransits ||
    !todaySchedule ||
    !yearPlan ||
    !wealthReport ||
    !activeDivChart ||
    !selectedPlanet ||
    !placement ||
    !placementRuler ||
    !sun ||
    !moon ||
    !ascSign
  ) {
    return (
      <>
        <WelcomeProfileGate
          restoreButton={<RestoreProfile restore={restore}/>}
          profiles={profiles}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onSelectProfile={handleSelectProfileAndEnter}
          onCreateNew={() => setModalOpen(true)}
          onDeleteProfile={handleDeleteProfile}
        />
        <BirthProfileModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveProfile}
          isFirstProfile={profiles.length === 0}
        />
      </>
    );
  }

  const limited=chart.reliability.limited;
  const changes=yearPlan.months.flatMap(m=>m.changes).filter(t=>t.date===todayYmd);
  const change=yearPlan.year!==Number(todayYmd.slice(0,4)) ? 'Checking the local calendar…' : changes.length ? changes.map(t=>t.title+' at '+t.time).join(' · ') :
    'No major sign or period change on this calendar. '+todaySchedule.reading.interpretation;
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F0E9] dark:bg-[#0F0D18] cozy-paper-bg text-[#241F1C] dark:text-[#F5F0EA] transition-colors duration-300">
      {/* Glass Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            className="fixed bottom-20 md:bottom-5 right-4 max-w-[calc(100vw-2rem)] z-50 px-4 py-2.5 rounded-full glass-strong text-xs font-medium text-[#241F1C] dark:text-[#F5F0EA] flex items-center gap-2 shadow-xl"
          >
            <CheckCircle2 className="w-4 h-4 text-[#356649] dark:text-[#8ECBA4]" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Strict 3-Zone Frosted Glass Top Bar Contract */}
      <header className="sticky top-0 z-40 glass-strong border-b border-[var(--glass-border)]">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 lg:gap-8">
          {/* Zone 1: Single-line Orbiting Brand Wordmark with softer OS */}
          <button
            type="button"
            onClick={() => setHasEnteredWorkspace(false)}
            aria-label="CozyAstro LifeOS — switch profile"
            className="inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer focus:outline-none"
          >
            <CozyAstroWordmark variant="sm" />
          </button>

          {/* Zone 2: 5 Single-line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-4 lg:gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = primaryTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setPlannerMode('todos'); setPrimaryTab(item.id); window.scrollTo(0, 0); }}
                  className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#3D3160] dark:text-[#E4B872] font-semibold'
                      : 'text-[#534941] dark:text-[#B9AFA6] hover:text-[#241F1C] dark:hover:text-[#F5F0EA]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-bar"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#3D3160] dark:bg-[#E4B872]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Add profile */}
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" aria-label="Chat with AstroLife AI" title="Chat with AstroLife AI"
              className="astro-small !px-2 gap-1 md:max-lg:!hidden"
              onClick={()=>{setUniverseTab('ai');setPrimaryTab('universe');window.scrollTo(0,0)}}>
              <Sparkles size={15}/><span className="hidden xl:inline">AstroLife</span> AI
            </button>
            <button
              type="button"
              aria-label="Add Person"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="max-[375px]:sr-only">Add Person</span>
            </button>
          </div>
        </div>
      </header>

      {/* Cozy Workspace Context Strip */}
      <div className="border-b border-[var(--border-hairline)] bg-white/30 dark:bg-black/15 backdrop-blur-md">
        <div className="max-w-[1220px] mx-auto px-3 sm:px-6 py-2 flex sm:flex-wrap items-center justify-between gap-1.5 sm:gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className={`w-7 h-7 rounded-full hidden min-[380px]:inline-flex items-center justify-center text-[11px] font-semibold shrink-0 ${AVATAR_TONES[0]}`}
            >
              {getInitials(activeProfile.name)}
            </span>
            <span className="text-[#786D63] dark:text-[#9E938A] hidden sm:inline">Planning for</span>
            <select
              aria-label="Select active birth chart"
              value={activeProfile.id}
              onChange={(e) => selectProfile(profiles.find(p => p.id === e.target.value)!)}
              className="px-3 py-1 rounded-full glass-subtle text-xs font-medium text-[#241F1C] dark:text-[#F5F0EA] focus:outline-none cursor-pointer min-w-0 max-w-[135px] sm:max-w-[220px]"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id} className="text-[#241F1C] bg-[#F5F0E9]">
                  {p.name}
                </option>
              ))}
            </select>
            <span className="text-[#786D63] dark:text-[#9E938A] hidden md:inline font-mono">
              · {activeProfile.date} · {activeProfile.placeName.split(',')[0]}
              {formatGenderLabel(activeProfile.gender) ? ` · ${formatGenderLabel(activeProfile.gender)}` : ''}
            </span>
            <button
              type="button"
              onClick={() => setHasEnteredWorkspace(false)}
              className="hidden sm:inline-flex text-[11px] font-medium text-[#3D3160] dark:text-[#C8B8F2] hover:underline cursor-pointer whitespace-nowrap"
            >
              Switch
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openMyCharts}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-panel text-xs font-medium text-[#3D3160] dark:text-[#E4B872] hover:opacity-85 cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              My Charts
            </button>
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="px-1 sm:px-2.5 py-1 rounded-full glass-subtle text-[#534941] dark:text-[#CFC6BC] focus:outline-none cursor-pointer"
            >
              <option value="en" className="text-[#241F1C]">EN</option>
              <option value="hi" className="text-[#241F1C]">HI</option>
              <option value="gu" className="text-[#241F1C]">GU</option>
            </select>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-1.5 rounded-full glass-subtle text-[#534941] dark:text-[#E4B872] hover:opacity-85 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area (extra bottom padding on mobile for fixed thumb tab bar) */}
      <main key={activeProfile.id} className="flex-1 min-w-0 w-full max-w-[1220px] mx-auto px-4 sm:px-6 py-4 sm:py-9 pb-24 md:pb-10">
        {(profileSaveError||storageError) && <p role="alert" className="astro-card cozy-tone-rose mb-4">Local storage unavailable. Export a backup in Preferences before leaving.</p>}
        {chart.reliability.approximate && <p className="astro-meta cozy-tone-honey rounded-2xl p-3 mb-4">{timeNote(chart)}</p>}
        {primaryTab === 'today' && (
          <TodaySanctuaryView
            firstName={firstName}
            greeting={greeting}
            onReport={openReport} limited={limited} change={change}
            placeName={(activeProfile.planningPlace??activeProfile).placeName}
            schedule={todaySchedule}
            wealth={wealthReport}
            habits={allHabits}
            wellness={todayWellness}
            tasks={tasks}
            executionGoals={executionGoals}
            onUpdateWellness={handleUpdateWellness}
            onToggleHabit={handleToggleHabit}
            onAddCustomHabit={handleAddCustomHabit}
            onDeleteCustomHabit={handleDeleteCustomHabit}
            onAddTask={(title, category, timeWindow, source, date) =>
              handleAddTask(title, category, timeWindow, date ?? todayYmd, source)
            }
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onAddExecutionGoal={handleAddExecutionGoal}
            onToggleExecutionGoal={handleToggleExecutionGoal}
            onDeleteExecutionGoal={handleDeleteExecutionGoal}
            onNavigate={(tab) => { if(tab==='timing')setSelectedDate(todayYmd); setPlannerMode('todos'); setPrimaryTab(tab); window.scrollTo(0, 0); }}
            onOpenMyCharts={openMyCharts}
          />
        )}

        {primaryTab === 'planner' && (
          <PlannerHubView
            initialMode={plannerMode} initialDate={selectedDate}
            chart={chart}
            settings={settings}
            todayYmd={todayYmd}
            yearPlan={yearPlan}
            year={plannerYear}
            onChangeDate={setSelectedDate}
            tasks={tasks}
            onAddTask={(title, category, timeWindow, dateYmd, source) =>
              handleAddTask(title, category, timeWindow, dateYmd, source)
            }
            onToggleTask={handleToggleTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onClearCompleted={handleClearCompletedTasks}
            onMoveOverdueToToday={handleMoveOverdueToToday}
            onAutoPopulateYear={handleAutoPopulateYear}
            onOpenTiming={(date) => { setSelectedDate(date); setPrimaryTab('timing'); window.scrollTo(0, 0); }}
          />
        )}

        {primaryTab === 'timing' && (
          <CosmicScheduleView
            chart={chart}
            settings={settings}
            selectedDate={selectedDate}
            onChangeDate={setSelectedDate}
            goal={scheduleGoal}
            onChangeGoal={setScheduleGoal}
            onScheduleTask={(title, category, timeWindow, dateYmd, source) =>
              handleAddTask(title, category, timeWindow, dateYmd, source)
            }
          />
        )}

        {primaryTab === 'wealth' && (limited || !chart.reliability.stableDivisions.includes('D2')) && <div className="astro-card glass-panel"><h2 className="font-display text-xl font-semibold">Birth time needed</h2><p>We can’t reliably compare career and money paths across your birth time range.</p><button className="astro-small" onClick={()=>openReport()}>See stable chart factors</button></div>}
        {primaryTab === 'wealth' && !limited && chart.reliability.stableDivisions.includes('D2') && (
          <WealthDirectionView
            wealth={wealthReport}
            year={yearPlan.year}
            todayYmd={selectedDate}
            onAddTask={(title, category, timeWindow, dateYmd, source) =>
              handleAddTask(title, category, timeWindow, dateYmd, source)
            }
            onOpenYearPlanner={() => { setPlannerMode('year'); setPrimaryTab('planner'); window.scrollTo(0, 0); }}
            onOpenMyCharts={openMyCharts}
          />
        )}

        {/* MY UNIVERSE: Preserves every previous astrology version feature cleanly */}
        {primaryTab === 'universe' && (
          <div className="space-y-3 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 sm:border-b border-[var(--border-hairline)] sm:pb-4">
              <div className="hidden sm:block">
                <p className="text-xs font-medium text-[#A66C27] dark:text-[#E4B872]">
                  My Universe
                </p>
                <h1 className="text-2xl sm:text-3xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                  {activeProfile.name}
                </h1>
              </div>

              <div className="universe-links flex flex-wrap items-center gap-1 p-1 rounded-2xl sm:rounded-3xl glass-subtle w-full lg:w-auto">
                {universeSubTabs.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {setInitialAsk(false);setUniverseTab(st.id)}}
                    aria-pressed={universeTab===st.id}
                    className={`px-2 sm:px-3 py-2 rounded-full text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      universeTab === st.id
                        ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C]'
                        : 'text-[#534941] dark:text-[#CFC6BC] hover:opacity-80'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {universeTab==='ai'&&<React.Suspense fallback={<p role="status">Opening AstroLife AI…</p>}>
              <AstroLifeAI chart={chart} language={language} today={todayYmd} date={selectedDate}/>
            </React.Suspense>}
            {['dashas','charts','swot'].includes(universeTab)&&<div className="glass-panel rounded-2xl p-3 mb-4">
              <ReadingDate day={selectedDate} today={todayYmd} change={setSelectedDate} zone={(activeProfile.planningPlace??activeProfile).timezoneId}/>
              {universeTab==='charts'&&<p className="astro-meta mt-1">Birth placements stay fixed · Transits {selectedDate===todayYmd?'live':'at local noon'}</p>}
            </div>}
            {universeTab === 'report' && <LifeReportView key={String(initialAsk)} chart={chart} today={todayYmd} plan={yearPlan} initialAsk={initialAsk}
              wellnessMap={wellnessMap} work={data.work} onWork={setWork} journal={data.journal} setJournal={setJournal} tasks={tasks} onAdd={handleAddTask}
              openChart={openMyCharts} openSWOT={()=>{setUniverseTab('swot');window.scrollTo(0,0)}}
              openDate={date=>{setSelectedDate(date);setPlannerMode('weekly');setPrimaryTab('planner');window.scrollTo(0,0)}}
              date={selectedDate} setDate={setSelectedDate}/>}
            {universeTab === 'swot' && (limited || !chart.reliability.stableDivisions.includes('D9')) && <p className="astro-card glass-panel">The house-based SWOT comparison needs a more precise birth time. Open Life report for stable factors.</p>}
            {universeTab === 'swot' && !limited && chart.reliability.stableDivisions.includes('D9') && <SwotView chart={chart} today={selectedDate} tasks={tasks} onAdd={handleAddTask} />}
            {universeTab === 'sky' && (
              <div className="space-y-8">
                {/* Observatory Hero Plate + Big Three */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <SpotlightCard className="lg:col-span-5 overflow-hidden relative min-h-[260px]">
                    <img
                      src="/src/assets/images/hero_cosmic_orrery_1798484962920.jpg"
                      alt="Warm brass celestial armillary sphere"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex flex-col justify-end p-5">
                      <p className="text-xs text-[#E4B872] font-mono">
                        {activeProfile.date} · {activeProfile.placeName.split(',')[0]}
                      </p>
                      <p className="text-lg font-display font-semibold text-white">
                        {ascSign.name} Rising · Moon in {moon.nakshatra.name}
                      </p>
                    </div>
                  </SpotlightCard>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <SpotlightCard
                      tone="honey"
                      className="p-5 flex flex-col justify-between gap-4"
                      onClick={() => {
                        setSelectedPlanetId('Sun');
                        setUniverseTab('charts');
                      }}
                    >
                      <PlanetEmblem planetId="Sun" size={50} animated />
                      <div>
                        <p className="text-[11px] font-medium text-[#8C5618] dark:text-[#E4B872]">Sun Sign</p>
                        <p className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{sun.signName}</p>
                        <p className="text-xs text-[#534941] dark:text-[#CFC6BC] mt-1">{SIGN_VIBES[sun.signIndex]?.tagline}</p>
                      </div>
                    </SpotlightCard>

                    <SpotlightCard
                      tone="lavender"
                      className="p-5 flex flex-col justify-between gap-4"
                      onClick={() => {
                        setSelectedPlanetId('Moon');
                        setUniverseTab('charts');
                      }}
                    >
                      <PlanetEmblem planetId="Moon" size={50} animated />
                      <div>
                        <p className="text-[11px] font-medium text-[#544480] dark:text-[#C8B8F2]">Moon Sign</p>
                        <p className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{moon.signName}</p>
                        <p className="text-xs text-[#534941] dark:text-[#CFC6BC] mt-1">{SIGN_VIBES[moon.signIndex]?.tagline}</p>
                      </div>
                    </SpotlightCard>

                    <SpotlightCard
                      tone="sage"
                      className="p-5 flex flex-col justify-between gap-4"
                      onClick={() => setUniverseTab('charts')}
                    >
                      <div className="w-12 h-12 rounded-full glass-strong flex items-center justify-center font-display text-lg font-semibold text-[#2E5D40] dark:text-[#9ED5B2]">
                        {ascSign.short}
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-[#2E5D40] dark:text-[#9ED5B2]">Rising Sign</p>
                        <p className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{ascSign.name}</p>
                        <p className="text-xs text-[#534941] dark:text-[#CFC6BC] mt-1">{SIGN_VIBES[ascSign.index]?.tagline}</p>
                      </div>
                    </SpotlightCard>
                  </div>
                </div>

                {/* Custom 3D Navagraha Orrery */}
                <section className="space-y-3">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <h2 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                        Your Sky in 3D Motion
                      </h2>
                      <p className="text-xs text-[#786D63] dark:text-[#9E938A]">
                        Chart positions on {activeProfile.date} ({activeProfile.time}). Drag to orbit or tap any planet.
                      </p>
                    </div>
                    <p className="text-xs font-mono text-[#A66C27] dark:text-[#E4B872]">
                      Selected: {selectedPlanet.name} · {selectedPlanet.signName} {formatDms(selectedPlanet.degreeInSign)}
                    </p>
                  </div>
                  <React.Suspense fallback={<p className="astro-copy" role="status">Loading the sky…</p>}>
                  <NavagrahaOrrery3D
                    planets={chart.planets}
                    ascendantSidereal={chart.ascendantSidereal}
                    selectedPlanetId={selectedPlanetId}
                    onSelectPlanet={(id) => setSelectedPlanetId(id)}
                  />
                  </React.Suspense>
                </section>

                {/* Nine Planets Grid */}
                <section className="space-y-4">
                  <h2 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                    Meet the Nine Planets
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {chart.planets
                      .filter((p) => !['Uranus', 'Neptune', 'Pluto'].includes(p.id))
                      .map((planet) => {
                        const meta = PLANET_META[planet.id];
                        const cozy = PLANET_COZY[planet.id];
                        return (
                          <SpotlightCard
                            key={planet.id}
                            className="p-5 space-y-3"
                            onClick={() => {
                              setSelectedPlanetId(planet.id);
                              setUniverseTab('charts');
                            }}
                          >
                            <div className="flex items-center gap-3.5">
                              <PlanetEmblem planetId={planet.id} size={52} animated />
                              <div className="min-w-0">
                                <div className="flex items-baseline justify-between gap-2">
                                  <h3 className="text-base font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                                    {meta.name}
                                  </h3>
                                  <span className="text-xs text-[#786D63] dark:text-[#9E938A]">{meta.sanskrit}</span>
                                </div>
                                <p className="text-xs font-mono text-[#A66C27] dark:text-[#E4B872]">
                                  {planet.signName} · House {planet.houseNumber}
                                  {planet.isRetrograde ? ' · R' : ''}
                                </p>
                                <p className="text-xs text-[#534941] dark:text-[#CFC6BC]">{cozy?.role}</p>
                              </div>
                            </div>
                            <p className="text-xs text-[#786D63] dark:text-[#B9AFA6]">{cozy?.prompt}</p>
                          </SpotlightCard>
                        );
                      })}
                  </div>
                </section>

                {/* Saved People Shelf */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                      Your People
                    </h2>
                    <button
                      type="button"
                      onClick={() => setModalOpen(true)}
                      className="text-xs font-medium text-[#3D3160] dark:text-[#C8B8F2] hover:underline cursor-pointer"
                    >
                      + Add another person
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {profiles.map((p, idx) => {
                      const active = p.id === activeProfile.id;
                      return (
                        <div
                          key={p.id}
                          className={`rounded-2xl p-4 flex items-center justify-between gap-3 ${
                            active ? 'cozy-tone-honey ring-1 ring-[#A66C27]/40' : 'glass-panel'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => selectProfile(p)}
                            className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                          >
                            <span
                              className={`w-9 h-9 rounded-full inline-flex items-center justify-center text-xs font-semibold shrink-0 ${
                                AVATAR_TONES[idx % AVATAR_TONES.length]
                              }`}
                            >
                              {getInitials(p.name)}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-medium text-[#241F1C] dark:text-[#F5F0EA] truncate">
                                {p.name}
                              </span>
                              <span className="block text-[11px] font-mono text-[#786D63] dark:text-[#B9AFA6] truncate">
                                {p.date} · {p.placeName.split(',')[0]}
                                {formatGenderLabel(p.gender) ? ` · ${formatGenderLabel(p.gender)}` : ''}
                              </span>
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${p.name}`}
                            onClick={() => handleDeleteProfile(p.id)}
                            className="p-1.5 text-[#786D63] hover:text-[#944644] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {universeTab === 'charts' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                      {chartMode === 'simple'
                        ? 'Your birth chart'
                        : `${activeDivMeta.code} — ${activeDivMeta.name} (${activeDivMeta.sanskrit})`}
                    </h2>
                    <p className="text-xs text-[#786D63] dark:text-[#9E938A]">
                      {chartMode === 'simple'
                        ? 'Select a planet to highlight its aspects and compare transits.'
                        : activeDivMeta.purpose}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 p-1 rounded-full glass-subtle text-xs">
                      <button
                        type="button"
                        onClick={() => setChartMode('simple')}
                        className={`px-3 py-1 rounded-full cursor-pointer ${
                          chartMode === 'simple'
                            ? 'bg-[#FFFDF9] dark:bg-[#282235] font-semibold text-[#241F1C] dark:text-[#F5F0EA]'
                            : 'text-[#534941] dark:text-[#CFC6BC]'
                        }`}
                      >
                        Simple View
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMode('pro')}
                        className={`px-3 py-1 rounded-full cursor-pointer ${
                          chartMode === 'pro'
                            ? 'bg-[#FFFDF9] dark:bg-[#282235] font-semibold text-[#241F1C] dark:text-[#F5F0EA]'
                            : 'text-[#534941] dark:text-[#CFC6BC]'
                        }`}
                      >
                        Full Vedic
                      </button>
                    </div>

                    <div className="flex items-center gap-1 p-1 rounded-full glass-subtle text-xs">
                      {(['north', 'south', 'east', 'western'] as ChartStyle[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setChartStyle(st)}
                          className={`px-2.5 py-1 rounded-full capitalize cursor-pointer ${
                            chartStyle === st
                              ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] font-medium'
                              : 'text-[#534941] dark:text-[#CFC6BC]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={showAspects}
                      onClick={() => setShowAspects((a) => !a)}
                      className={`px-3 py-1.5 rounded-full text-xs cursor-pointer ${
                        showAspects ? 'cozy-tone-honey text-[#8C5618] dark:text-[#E4B872] font-medium' : 'glass-subtle text-[#534941] dark:text-[#CFC6BC]'
                      }`}
                    >
                      Aspects {showAspects ? 'On' : 'Off'}
                    </button>

                    <button
                      type="button"
                      aria-pressed={showTransits}
                      onClick={() => setShowTransits((tr) => !tr)}
                      className={`px-3 py-1.5 rounded-full text-xs cursor-pointer ${
                        showTransits ? 'cozy-tone-sage text-[#2E5D40] dark:text-[#9ED5B2] font-medium' : 'glass-subtle text-[#534941] dark:text-[#CFC6BC]'
                      }`}
                    >
                      Transits {showTransits ? 'On' : 'Off'}
                    </button>
                    </div>
                  </div>
                </div>

                {chartMode === 'pro' && (
                  <div className="flex flex-wrap gap-1.5">
                    {DIVISIONAL_METADATA.map((d) => (
                      <button
                        key={d.code}
                        type="button"
                        onClick={() => setDivisionalCode(d.code)}
                        className={`px-3 py-1 rounded-full text-xs font-mono cursor-pointer transition-colors ${
                          divisionalCode === d.code
                            ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] font-semibold'
                            : 'glass-subtle text-[#534941] dark:text-[#CFC6BC]'
                        }`}
                      >
                        {d.code}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-7">
                    <InteractiveChartSvg
                      chart={activeDivChart}
                      style={chartStyle}
                      natalPlanets={chart.planets}
                      transitPlanets={liveTransits.planets}
                      showTransits={showTransits}
                      showAspects={showAspects}
                      selectedPlanetId={selectedPlanetId}
                      onSelectPlanet={(id) => setSelectedPlanetId(id)}
                    />
                  </div>

                  <div className="lg:col-span-5 space-y-4">
                    <SpotlightCard tone="honey" className="p-4 sm:p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <PlanetEmblem planetId={selectedPlanet.id} size={58} animated />
                        <div>
                          <p className="text-xs font-medium text-[#8C5618] dark:text-[#E4B872]">
                            {PLANET_COZY[selectedPlanet.id]?.role || 'Planetary Energy'}
                          </p>
                          <h3 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                            {selectedPlanet.name} in {placement.signName}
                          </h3>
                          <p className="text-xs font-mono text-[#786D63] dark:text-[#CFC6BC]">
                            {activeDivChart.code} · House {placement.houseNumber}
                            {activeDivChart.code === 'D1' && ` · ${formatDms(selectedPlanet.degreeInSign)} · ${selectedPlanet.dignity}`}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2 astro-copy border-t border-[var(--border-hairline)] pt-3 mb-3">
                        <p><strong>{SIGN_VIBES[placement.signIndex]?.tagline}</strong> · {SIGN_VIBES[placement.signIndex]?.gift}</p>
                        <p><strong>H{placement.houseNumber} · {HOUSE_PLAIN[placement.houseNumber]?.title}</strong> · {HOUSE_PLAIN[placement.houseNumber]?.theme}</p>
                        <p>{placementRuler.id === selectedPlanet.id
                          ? `${selectedPlanet.id} rules its own sign here.`
                          : `${placement.signName} is ruled by ${placementRuler.id}, placed in ${placementRuler.signName} (H${placementRuler.houseNumber}). This links the placement with ${HOUSE_PLAIN[placementRuler.houseNumber]?.theme.toLowerCase()}.`}</p>
                        <div className="astro-meta pt-2 border-t border-[var(--border-hairline)] space-y-1">
                          <p><strong>Natal D1</strong> · {selectedPlanet.nakshatra.name}, pada {selectedPlanet.nakshatra.pada} · ruled by {selectedPlanet.nakshatra.lord}{selectedPlanet.isCombust && ' · combust'}</p>
                          {selectedStrength && <p>Shadbala · {selectedStrength.rupas.toFixed(2)} of {selectedStrength.requiredRupas.toFixed(2)} required rupas · {selectedStrength.status}</p>}
                          {periodAt(chart,readingInstant).lords.includes(selectedPlanet.id) && <p>Active on {selectedDate} · {periodAt(chart,readingInstant).label}</p>}
                          {!!selectedYogas?.length && <details>
                            <summary>Related yogas ({selectedYogas.length})</summary>
                            <ul className="space-y-2 mt-2">{selectedYogas.map(y => <li key={y.id}><strong>{y.name}</strong> · {y.conditionsMet[0] || y.explanation}</li>)}</ul>
                          </details>}
                        </div>
                      </div>
                      {chartMode === 'pro' && (
                        <div className="grid grid-cols-2 gap-3 text-xs font-mono border-t border-[var(--border-hairline)] pt-3 text-[#534941] dark:text-[#CFC6BC]">
                          <div>
                            <span className="block text-[10px] text-[#786D63]">D1 longitude</span>
                            {formatDms(selectedPlanet.siderealLongitude)}
                          </div>
                          <div>
                            <span className="block text-[10px] text-[#786D63]">Motion / Speed</span>
                            {selectedPlanet.isRetrograde ? 'Retrograde' : 'Direct'} · {selectedPlanet.speedDegPerDay.toFixed(3)}°/d
                          </div>
                          <div>
                            <span className="block text-[10px] text-[#786D63]">KP Star / Sub</span>
                            {selectedPlanet.kp.starLord} / {selectedPlanet.kp.subLord}
                          </div>
                          <div>
                            <span className="block text-[10px] text-[#786D63]">KP Sub-Sub</span>
                            {selectedPlanet.kp.subSubLord}
                          </div>
                        </div>
                      )}
                    </SpotlightCard>

                    <SpotlightCard className="p-5 space-y-3">
                      <h3 className="text-base font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                        Explore another planet
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {chart.planets
                          .filter((p) => !['Uranus', 'Neptune', 'Pluto'].includes(p.id))
                          .map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setSelectedPlanetId(p.id)}
                              className={`px-3 py-1 rounded-full text-xs cursor-pointer transition-colors ${
                                selectedPlanetId === p.id
                                  ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] font-medium'
                                  : 'glass-subtle text-[#534941] dark:text-[#CFC6BC]'
                              }`}
                            >
                              {p.name}
                            </button>
                          ))}
                      </div>
                    </SpotlightCard>

                    {chartMode === 'pro' && (
                      <SpotlightCard className="p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                            Jaimini Karakas
                          </h3>
                          <span className="text-[11px] font-mono text-[#786D63] dark:text-[#9E938A]">
                            AL: {chart.jaimini.arudhaLagna.signName} · UL: {chart.jaimini.upapadaLagna.signName}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono">
                          {chart.jaimini.charaKarakas.map((k) => (
                            <div key={k.code} className="flex justify-between gap-2 text-[#534941] dark:text-[#CFC6BC]">
                              <span>{k.code} · {k.rank.slice(0, 6)}</span>
                              <span className="font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                                {k.planet} {k.degreeInSign.toFixed(1)}°
                              </span>
                            </div>
                          ))}
                        </div>
                      </SpotlightCard>
                    )}
                  </div>
                </div>
              </div>
            )}

            {universeTab === 'dashas' && (
              <DashaView key={selectedDate}
                day={selectedDate} chart={chart}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
              />
            )}
            {universeTab === 'panchang' && (
              <PanchangView dateYmd={selectedDate} setDateYmd={setSelectedDate} activeProfile={activeProfile} settings={settings} />
            )}
            {universeTab === 'strengths' && <StrengthsYogasView chart={chart} />}
            {universeTab === 'matching' && (
              <MatchingView profiles={profiles} settings={settings} />
            )}
            {universeTab === 'settings' && <ReadingPreferences profile={activeProfile} data={data} restore={restore}
              update={profile=>{setProfiles(all=>all.map(p=>p.id===profile.id ? profile : p));selectProfile(profile)}}/>}
            {universeTab === 'settings' && (
              <DocsAndSettingsView
                settings={settings}
                language={language}
                isDark={isDark}
                onChangeLanguage={setLanguage}
                onToggleTheme={() => setIsDark((d) => !d)}
                onUpdateSettings={handleUpdateSettings}
              />
            )}
          </div>
        )}
      </main>

      {/* Quiet Glass Footer */}
      <footer className="hidden md:block border-t border-[var(--border-hairline)] bg-white/25 dark:bg-black/15 backdrop-blur-md">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#786D63] dark:text-[#9E938A]">
          <p className="max-w-2xl">
            CozyAstro LifeOS blends everyday habit design with real astronomical sky timing for calm reflection — always pair with your own judgment and real-world facts.
          </p>
          <p className="font-mono whitespace-nowrap inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            CozyAstro LifeOS · {formatUtcOffset(activeProfile.utcOffsetMinutes)}
          </p>
        </div>
      </footer>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar (under 15% cap with compact top header) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-strong border-t border-[var(--glass-border)] pb-safe"
      >
        <div className="grid grid-cols-5 h-[58px] items-center px-1">
          {navItems.map((item) => {
            const active = primaryTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPlannerMode('todos');
                  setPrimaryTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
                  active
                    ? 'text-[#3D3160] dark:text-[#E4B872]'
                    : 'text-[#786D63] dark:text-[#9E938A]'
                }`}
              >
                {item.icon}
                <span className={`text-[10px] tracking-tight ${active ? 'font-semibold' : 'font-medium'}`}>
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Add birth profile */}
      <BirthProfileModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveProfile}
        isFirstProfile={profiles.length === 0}
      />
    </div>
  );
}
