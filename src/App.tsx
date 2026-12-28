import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Compass,
  Menu,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
  X,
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
  computeYearAutoPlan,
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
import { NavagrahaOrrery3D } from './components/NavagrahaOrrery3D';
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

type PrimaryTab = 'today' | 'planner' | 'timing' | 'wealth' | 'universe';
type UniverseSubTab =
  | 'sky'
  | 'charts'
  | 'dashas'
  | 'panchang'
  | 'strengths'
  | 'matching'
  | 'settings';

const STORAGE_PROFILES_KEY = 'jyotish_kendra_profiles_v1';
const STORAGE_SETTINGS_KEY = 'jyotish_kendra_settings_v1';
const STORAGE_ACTIVE_KEY = 'jyotish_kendra_active_profile_v1';
const STORAGE_THEME_KEY = 'jyotish_kendra_theme_v3';
const STORAGE_TASKS_KEY = 'jyotish_kendra_tasks_v1';
const STORAGE_WELLNESS_KEY = 'jyotish_kendra_wellness_v1';
const STORAGE_CUSTOM_HABITS_KEY = 'jyotish_kendra_custom_habits_v1';
const STORAGE_GOALS_KEY = 'cozyastro_lifeos_goals_v1';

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
    completedHabitIds: ['remedy-sun-water'],
    waterGlasses: 3,
    gymMinutes: 30,
    gymType: 'Walk',
    sleepHours: 7.5,
    sleepQuality: 4,
    mood: 'calm',
    energy: 4,
    noPhoneMorning: false,
    journalEntry: '',
  };
}

function loadWellnessMap(): Record<string, DailyWellnessLog> {
  try {
    const raw = localStorage.getItem(STORAGE_WELLNESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, DailyWellnessLog>;
  } catch {
    return {};
  }
}

function loadCustomHabits(): RemedyHabit[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_HABITS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RemedyHabit[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function createStarterTasks(todayYmd: string): PlannerTask[] {
  return [
    {
      id: 'starter-sun',
      title: 'Offer morning water to Sun & plan your top 1 priority',
      dateYmd: todayYmd,
      timeWindow: 'Sunrise · First 30m',
      category: 'remedy',
      done: false,
      source: 'Daily Rhythm',
    },
    {
      id: 'starter-money',
      title: 'Spend 45 min on your highest-leverage income skill or outreach',
      dateYmd: todayYmd,
      timeWindow: 'Abhijit Golden Window',
      category: 'money',
      done: false,
      source: 'Wealth Blueprint',
    },
    {
      id: 'starter-body',
      title: 'Complete movement session & hit 8 glasses of water',
      dateYmd: todayYmd,
      timeWindow: 'Midday / Afternoon',
      category: 'health',
      done: false,
      source: 'Body Care',
    },
  ];
}

function loadTasks(todayYmd: string): PlannerTask[] {
  try {
    const raw = localStorage.getItem(STORAGE_TASKS_KEY);
    if (!raw) return createStarterTasks(todayYmd);
    const parsed = JSON.parse(raw) as PlannerTask[];
    return Array.isArray(parsed) ? parsed : createStarterTasks(todayYmd);
  } catch {
    return createStarterTasks(todayYmd);
  }
}

function loadExecutionGoals(todayYmd: string): ExecutionGoal[] {
  try {
    const raw = localStorage.getItem(STORAGE_GOALS_KEY);
    if (!raw) {
      return [
        {
          id: 'starter-goal-1',
          desire: 'Build one steady side-income asset this quarter',
          friction: 'Overthinking',
          microStep: suggestExecutionMicroStep('Build one steady side-income asset this quarter', 'Overthinking'),
          category: 'money',
          done: false,
          createdYmd: todayYmd,
        },
      ];
    }
    const parsed = JSON.parse(raw) as ExecutionGoal[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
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
  const [universeTab, setUniverseTab] = useState<UniverseSubTab>('sky');
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [isDark, setIsDark] = useState<boolean>(loadInitialDark);
  const [modalOpen, setModalOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Productivity & cosmic timing state
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalTodayYmd());
  const [scheduleGoal, setScheduleGoal] = useState<CosmicGoal>('money');
  const [plannerYear, setPlannerYear] = useState<number>(2027);
  const [tasks, setTasks] = useState<PlannerTask[]>(() => loadTasks(getLocalTodayYmd()));
  const [wellnessMap, setWellnessMap] = useState<Record<string, DailyWellnessLog>>(loadWellnessMap);
  const [customHabits, setCustomHabits] = useState<RemedyHabit[]>(loadCustomHabits);
  const [executionGoals, setExecutionGoals] = useState<ExecutionGoal[]>(() =>
    loadExecutionGoals(getLocalTodayYmd())
  );

  // Chart suite interactive states (Simple friendly view default!)
  const [chartMode, setChartMode] = useState<'simple' | 'pro'>('simple');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('north');
  const [divisionalCode, setDivisionalCode] = useState<DivisionalCode>('D1');
  const [showAspects, setShowAspects] = useState(true);
  const [showTransits, setShowTransits] = useState(false);
  const [selectedPlanetId, setSelectedPlanetId] = useState<PlanetId | null>('Sun');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const todayYmd = getLocalTodayYmd();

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

  // Listen for Google Maps Platform Demo Key quota exceeded events
  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Persist user data locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
      localStorage.setItem(STORAGE_ACTIVE_KEY, activeProfileId);
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks));
      localStorage.setItem(STORAGE_WELLNESS_KEY, JSON.stringify(wellnessMap));
      localStorage.setItem(STORAGE_CUSTOM_HABITS_KEY, JSON.stringify(customHabits));
      localStorage.setItem(STORAGE_GOALS_KEY, JSON.stringify(executionGoals));
    } catch {
      // ignore storage errors
    }
  }, [profiles, activeProfileId, settings, tasks, wellnessMap, customHabits, executionGoals]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0] || null,
    [profiles, activeProfileId]
  );

  const chart = useMemo(
    () => (activeProfile ? computeFullChart(activeProfile, settings) : null),
    [activeProfile, settings]
  );

  const liveTransits = useMemo(
    () => (chart ? computeTransits(new Date(), settings, chart.ascendantSignIndex) : null),
    [settings, chart]
  );

  const todaySchedule = useMemo(
    () => (chart ? computeDayCosmicSchedule(todayYmd, chart, settings, scheduleGoal) : null),
    [todayYmd, chart, settings, scheduleGoal]
  );

  const yearPlan = useMemo(
    () => (chart ? computeYearAutoPlan(plannerYear, chart, settings) : null),
    [plannerYear, chart, settings]
  );

  const wealthReport = useMemo(
    () => (chart && yearPlan ? computeWealthDirection(chart, yearPlan) : null),
    [chart, yearPlan]
  );

  const baseRemedyHabits = useMemo(() => (chart ? computeRemedyHabits(chart) : []), [chart]);
  const allHabits = useMemo(
    () => [...baseRemedyHabits, ...customHabits],
    [baseRemedyHabits, customHabits]
  );

  const todayWellness = wellnessMap[todayYmd] || createEmptyWellness(todayYmd);

  const activeDivChart = chart ? chart.divisionalCharts[divisionalCode] : null;
  const activeDivMeta = DIVISIONAL_METADATA.find((d) => d.code === divisionalCode)!;
  const selectedPlanet = chart
    ? chart.planets.find((p) => p.id === selectedPlanetId) || chart.planets[0]
    : null;

  const sun = chart ? chart.planets.find((p) => p.id === 'Sun')! : null;
  const moon = chart ? chart.planets.find((p) => p.id === 'Moon')! : null;
  const ascSign = chart ? RASHIS[chart.ascendantSignIndex] : null;
  const firstName = activeProfile
    ? activeProfile.name.replace(/\(.*?\)/g, '').trim().split(/\s+/)[0] || 'Friend'
    : 'Friend';
  const greeting = getTimeGreeting();

  // Handlers
  const handleSelectProfileAndEnter = (profileId: string) => {
    setActiveProfileId(profileId);
    setHasEnteredWorkspace(true);
    setPrimaryTab('today');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProfile = (profile: BirthProfile) => {
    setProfiles((prev) => [profile, ...prev]);
    setActiveProfileId(profile.id);
    setHasEnteredWorkspace(true);
    setPrimaryTab('today');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    pushToast(`Welcome, ${profile.name}`);
  };

  const handleDeleteProfile = (id: string) => {
    const next = profiles.filter((p) => p.id !== id);
    setProfiles(next);
    if (next.length === 0) {
      setActiveProfileId('');
      setHasEnteredWorkspace(false);
    } else if (activeProfileId === id) {
      setActiveProfileId(next[0].id);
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
    source?: string
  ) => {
    const newTask: PlannerTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      dateYmd,
      timeWindow,
      category,
      done: false,
      source,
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
      if (!mo.isGoldenMonth && !plan.wealthPeakMonths.includes(mo.monthIndex)) continue;
      const topSuggested = mo.suggestedTasks[0];
      if (!topSuggested) continue;
      const already = tasks.some((tk) => tk.title === topSuggested.title);
      if (already) continue;
      newItems.push({
        id: `auto-${plan.year}-${mo.monthIndex}-${Date.now()}`,
        title: topSuggested.title,
        dateYmd: `${plan.year}-${String(mo.monthIndex + 1).padStart(2, '0')}-05`,
        timeWindow: `${mo.shortName} ${plan.year} Golden Month`,
        category: topSuggested.category,
        done: false,
        source: `${plan.year} Auto-Plan`,
      });
    }
    if (newItems.length > 0) {
      setTasks((prev) => [...newItems, ...prev]);
      pushToast(`Auto-planned ${newItems.length} ${plan.year} Golden Month moves`);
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
    { id: 'sky', label: 'Sky & 3D' },
    { id: 'charts', label: 'Birth Chart' },
    { id: 'dashas', label: 'Life Chapters' },
    { id: 'panchang', label: 'Almanac' },
    { id: 'strengths', label: 'Strengths & Yogas' },
    { id: 'matching', label: 'Match' },
    { id: 'settings', label: 'Preferences' },
  ];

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
    !sun ||
    !moon ||
    !ascSign
  ) {
    return (
      <>
        <WelcomeProfileGate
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F0E9] dark:bg-[#0F0D18] cozy-paper-bg text-[#241F1C] dark:text-[#F5F0EA] transition-colors duration-300">
      {/* Subtle Google Maps Quota Banner if ever triggered */}
      {quotaExceeded && (
        <div
          role="alert"
          className="px-4 py-2 text-center text-xs bg-[#F6EDE0]/90 dark:bg-[#2E2219]/90 border-b border-[var(--glass-border)] text-[#7A4E16] dark:text-[#F0C886]"
        >
          Map search reached its temporary limit — you can still pick preset cities or enter coordinates directly.
        </div>
      )}

      {/* Glass Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-full glass-strong text-xs font-medium text-[#241F1C] dark:text-[#F5F0EA] flex items-center gap-2 shadow-xl"
          >
            <CheckCircle2 className="w-4 h-4 text-[#356649] dark:text-[#8ECBA4]" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Strict 3-Zone Frosted Glass Top Bar Contract */}
      <header className="sticky top-0 z-40 glass-strong border-b border-[var(--glass-border)]">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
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
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = primaryTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPrimaryTab(item.id)}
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

          {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Person
            </button>
            <button
              type="button"
              aria-label="Toggle mobile menu"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="md:hidden p-2 rounded-full glass-subtle text-[#241F1C] dark:text-[#F5F0EA] cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.nav
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="md:hidden px-5 pb-4 pt-1 flex flex-wrap gap-2 border-t border-[var(--border-hairline)]"
            >
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPrimaryTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer ${
                    primaryTab === item.id
                      ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C]'
                      : 'glass-subtle text-[#534941] dark:text-[#CFC6BC]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Cozy Workspace Context Strip */}
      <div className="border-b border-[var(--border-hairline)] bg-white/30 dark:bg-black/15 backdrop-blur-md">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-[11px] font-semibold shrink-0 ${AVATAR_TONES[0]}`}
            >
              {getInitials(activeProfile.name)}
            </span>
            <span className="text-[#786D63] dark:text-[#9E938A] hidden sm:inline">Planning for</span>
            <select
              aria-label="Select active birth chart"
              value={activeProfile.id}
              onChange={(e) => setActiveProfileId(e.target.value)}
              className="px-3 py-1 rounded-full glass-subtle text-xs font-medium text-[#241F1C] dark:text-[#F5F0EA] focus:outline-none cursor-pointer max-w-[200px] sm:max-w-[260px]"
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
              className="px-2.5 py-1 rounded-full glass-subtle text-[#534941] dark:text-[#CFC6BC] focus:outline-none cursor-pointer"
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
      <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 py-6 sm:py-9 pb-24 md:pb-10">
        {primaryTab === 'today' && (
          <TodaySanctuaryView
            firstName={firstName}
            greeting={greeting}
            placeName={activeProfile.placeName}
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
            onAddTask={(title, category, timeWindow, source) =>
              handleAddTask(title, category, timeWindow, todayYmd, source)
            }
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onAddExecutionGoal={handleAddExecutionGoal}
            onToggleExecutionGoal={handleToggleExecutionGoal}
            onDeleteExecutionGoal={handleDeleteExecutionGoal}
            onNavigate={(tab) => setPrimaryTab(tab)}
            onOpenMyCharts={openMyCharts}
          />
        )}

        {primaryTab === 'planner' && (
          <PlannerHubView
            chart={chart}
            settings={settings}
            todayYmd={todayYmd}
            yearPlan={yearPlan}
            year={plannerYear}
            onChangeYear={setPlannerYear}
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
            onOpenTiming={() => setPrimaryTab('timing')}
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

        {primaryTab === 'wealth' && (
          <WealthDirectionView
            wealth={wealthReport}
            year={plannerYear}
            todayYmd={todayYmd}
            onAddTask={(title, category, timeWindow, dateYmd, source) =>
              handleAddTask(title, category, timeWindow, dateYmd, source)
            }
            onOpenYearPlanner={() => setPrimaryTab('planner')}
            onOpenMyCharts={openMyCharts}
          />
        )}

        {/* MY UNIVERSE: Preserves every previous astrology version feature cleanly */}
        {primaryTab === 'universe' && (
          <div className="space-y-7">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <p className="text-xs font-medium text-[#A66C27] dark:text-[#E4B872]">
                  My Universe · Full Vedic Observatory & Saved Charts
                </p>
                <h1 className="text-2xl sm:text-3xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                  {activeProfile.name}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-full glass-subtle">
                {universeSubTabs.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setUniverseTab(st.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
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
                        Exact birth degrees on {activeProfile.date} ({activeProfile.time}). Drag to orbit or tap any planet.
                      </p>
                    </div>
                    <p className="text-xs font-mono text-[#A66C27] dark:text-[#E4B872]">
                      Selected: {selectedPlanet.name} · {selectedPlanet.signName} {formatDms(selectedPlanet.degreeInSign)}
                    </p>
                  </div>
                  <NavagrahaOrrery3D
                    planets={chart.planets}
                    ascendantSidereal={chart.ascendantSidereal}
                    selectedPlanetId={selectedPlanetId}
                    onSelectPlanet={(id) => setSelectedPlanetId(id)}
                  />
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
                            onClick={() => setActiveProfileId(p.id)}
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
                        ? 'Your Birth Chart, Simply Explained'
                        : `${activeDivMeta.code} — ${activeDivMeta.name} (${activeDivMeta.sanskrit})`}
                    </h2>
                    <p className="text-xs text-[#786D63] dark:text-[#9E938A]">
                      {chartMode === 'simple'
                        ? 'Tap any planet inside your chart to read its plain-English story.'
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

                    <button
                      type="button"
                      onClick={() => setShowAspects((a) => !a)}
                      className={`px-3 py-1.5 rounded-full text-xs cursor-pointer ${
                        showAspects ? 'cozy-tone-honey text-[#8C5618] dark:text-[#E4B872] font-medium' : 'glass-subtle text-[#534941] dark:text-[#CFC6BC]'
                      }`}
                    >
                      Aspects {showAspects ? 'On' : 'Off'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowTransits((tr) => !tr)}
                      className={`px-3 py-1.5 rounded-full text-xs cursor-pointer ${
                        showTransits ? 'cozy-tone-sage text-[#2E5D40] dark:text-[#9ED5B2] font-medium' : 'glass-subtle text-[#534941] dark:text-[#CFC6BC]'
                      }`}
                    >
                      Transits {showTransits ? 'On' : 'Off'}
                    </button>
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
                      chart={chartMode === 'simple' ? chart.divisionalCharts.D1 : activeDivChart}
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
                    <SpotlightCard tone="honey" className="p-6 space-y-4">
                      <div className="flex items-center gap-4">
                        <PlanetEmblem planetId={selectedPlanet.id} size={58} animated />
                        <div>
                          <p className="text-xs font-medium text-[#8C5618] dark:text-[#E4B872]">
                            {PLANET_COZY[selectedPlanet.id]?.role || 'Planetary Energy'}
                          </p>
                          <h3 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                            {selectedPlanet.name} in {selectedPlanet.signName}
                          </h3>
                          <p className="text-xs font-mono text-[#786D63] dark:text-[#CFC6BC]">
                            House {selectedPlanet.houseNumber} · {formatDms(selectedPlanet.degreeInSign)} · {selectedPlanet.dignity}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm text-[#534941] dark:text-[#CFC6BC] border-t border-[var(--border-hairline)] pt-3">
                        <p>
                          <strong className="text-[#241F1C] dark:text-[#F5F0EA]">Sign vibe:</strong>{' '}
                          {SIGN_VIBES[selectedPlanet.signIndex]?.tagline} — {SIGN_VIBES[selectedPlanet.signIndex]?.gift}
                        </p>
                        <p>
                          <strong className="text-[#241F1C] dark:text-[#F5F0EA]">
                            House {selectedPlanet.houseNumber} ({HOUSE_PLAIN[selectedPlanet.houseNumber]?.title}):
                          </strong>{' '}
                          {HOUSE_PLAIN[selectedPlanet.houseNumber]?.theme}
                        </p>
                      </div>
                      {chartMode === 'pro' && (
                        <div className="grid grid-cols-2 gap-3 text-xs font-mono border-t border-[var(--border-hairline)] pt-3 text-[#534941] dark:text-[#CFC6BC]">
                          <div>
                            <span className="block text-[10px] text-[#786D63]">Nakshatra / Pada</span>
                            {selectedPlanet.nakshatra.name} (P{selectedPlanet.nakshatra.pada})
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
                      <div className="flex flex-wrap gap-1.5">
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
              <DashaView
                chart={chart}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
              />
            )}
            {universeTab === 'panchang' && (
              <PanchangView activeProfile={activeProfile} settings={settings} />
            )}
            {universeTab === 'strengths' && <StrengthsYogasView chart={chart} />}
            {universeTab === 'matching' && (
              <MatchingView profiles={profiles} settings={settings} />
            )}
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
                  setPrimaryTab(item.id);
                  setMobileNavOpen(false);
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

      {/* Cozy Add Birth Profile Modal with Google Maps Picker */}
      <BirthProfileModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveProfile}
        isFirstProfile={profiles.length === 0}
      />
    </div>
  );
}
