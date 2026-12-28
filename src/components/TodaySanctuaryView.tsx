import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BookHeart,
  CalendarCheck2,
  Check,
  Compass,
  Dumbbell,
  Flame,
  Minus,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { computeActionEnergyScore } from '../astro/cosmicPlannerEngine';
import type {
  DailyWellnessLog,
  DayCosmicSchedule,
  ExecutionFriction,
  ExecutionGoal,
  PlannerTask,
  RemedyHabit,
  WealthDirectionReport,
} from '../astro/plannerTypes';
import { SpotlightCard } from './SpotlightCard';
import { AnimatedWaterGlass } from './AnimatedWaterGlass';
import { SleepCycleMeter } from './SleepCycleMeter';
import { EnergyReadinessRing } from './EnergyReadinessRing';
import { ExecutionGapCard } from './ExecutionGapCard';

interface TodaySanctuaryViewProps {
  firstName: string;
  greeting: string;
  placeName: string;
  schedule: DayCosmicSchedule;
  wealth: WealthDirectionReport;
  habits: RemedyHabit[];
  wellness: DailyWellnessLog;
  tasks: PlannerTask[];
  executionGoals: ExecutionGoal[];
  onUpdateWellness: (patch: Partial<DailyWellnessLog>) => void;
  onToggleHabit: (habitId: string) => void;
  onAddCustomHabit: (title: string, timeSlot: RemedyHabit['timeSlot']) => void;
  onDeleteCustomHabit: (habitId: string) => void;
  onAddTask: (title: string, category: PlannerTask['category'], timeWindow: string, source?: string) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddExecutionGoal: (desire: string, friction: ExecutionFriction, category: PlannerTask['category']) => void;
  onToggleExecutionGoal: (id: string) => void;
  onDeleteExecutionGoal: (id: string) => void;
  onNavigate: (tab: 'planner' | 'timing' | 'wealth' | 'universe') => void;
  onOpenMyCharts: () => void;
}

const MOODS: Array<{ id: DailyWellnessLog['mood']; label: string }> = [
  { id: 'radiant', label: 'Radiant' },
  { id: 'calm', label: 'Calm' },
  { id: 'focused', label: 'Focused' },
  { id: 'tired', label: 'Tired' },
  { id: 'heavy', label: 'Heavy' },
];

const GYM_TYPES: DailyWellnessLog['gymType'][] = ['Strength', 'Walk', 'Yoga', 'Cardio', 'Rest'];

export const TodaySanctuaryView: React.FC<TodaySanctuaryViewProps> = ({
  firstName,
  greeting,
  placeName,
  schedule,
  wealth,
  habits,
  wellness,
  tasks,
  executionGoals,
  onUpdateWellness,
  onToggleHabit,
  onAddCustomHabit,
  onDeleteCustomHabit,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddExecutionGoal,
  onToggleExecutionGoal,
  onDeleteExecutionGoal,
  onNavigate,
  onOpenMyCharts,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<PlannerTask['category']>('career');
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [showHabitForm, setShowHabitForm] = useState(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'active' | 'done'>('all');

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const energy = useMemo(
    () => computeActionEnergyScore(schedule, wellness),
    [schedule, wellness]
  );

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const todayTasks = tasks.filter((t) => t.dateYmd === schedule.dateYmd);
  const openTasksAll = tasks.filter((t) => !t.done);
  const todayOpenCount = todayTasks.filter((t) => !t.done).length;
  const filteredTasks = todayTasks.filter((t) =>
    taskFilter === 'active' ? !t.done : taskFilter === 'done' ? t.done : true
  );
  const completedTasksCount = todayTasks.filter((t) => t.done).length;
  const completedHabitsCount = habits.filter((h) => wellness.completedHabitIds.includes(h.id)).length;
  const habitPct = habits.length > 0 ? Math.round((completedHabitsCount / habits.length) * 100) : 0;
  const topCareerMode = wealth.careerVerdict.modes[0];

  const primaryGolden = schedule.goldenWindows[0];
  const bestWindowLabel = primaryGolden ? primaryGolden.timeRange : 'Morning Golden Hour';

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = newTaskTitle.trim();
    if (!t) return;
    onAddTask(t, newTaskCategory, bestWindowLabel, 'Today');
    setNewTaskTitle('');
  };

  const handleHabitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = newHabitTitle.trim();
    if (!t) return;
    onAddCustomHabit(t, 'Morning');
    setNewHabitTitle('');
    setShowHabitForm(false);
  };

  return (
    <motion.div
      key="today-lifeos"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      {/* 1. Self-Help Hero Row: Calm Greeting + Action Energy Ring + Focus Sprint */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <SpotlightCard tone="default" className="lg:col-span-7 p-6 sm:p-8">
          <div className="h-full flex flex-col justify-between gap-6">
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-[#A66C27] dark:text-[#E4B872]">
              {greeting}, {firstName} · {schedule.varaName} · {placeName.split(',')[0]}
            </p>
            <h1 className="text-[clamp(1.9rem,3.4vw,2.9rem)] font-display font-semibold leading-[1.08] tracking-tight text-shimmer">
              Small honest steps beat loud wishes.
            </h1>
            <p className="text-sm text-[#534941] dark:text-[#CFC6BC] max-w-xl leading-relaxed">
              Today’s sky reads <span className="font-medium text-[#241F1C] dark:text-[#F5F0EA]">{schedule.dayTone}</span> ({schedule.moonSignName} Moon · {schedule.moonPhaseLabel}). Pair your real body energy with one focused window.
            </p>
          </div>

          <div className="space-y-5">
            <EnergyReadinessRing energy={energy} size={104} />
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                Open All Plans
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('timing')}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-full glass-subtle text-[#241F1C] dark:text-[#F5F0EA] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                Hourly Do / Avoid
              </button>
            </div>
          </div>
          </div>
        </SpotlightCard>

        {/* Focused Sprint Card */}
        <SpotlightCard tone="honey" className="lg:col-span-5 p-6 sm:p-7">
          <div className="h-full flex flex-col justify-between gap-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#8C5618] dark:text-[#E4B872]">
              Best Window to Start
            </p>
            <h2 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              {primaryGolden ? primaryGolden.label : 'Midday Focus Window'}
            </h2>
            <p className="text-xs font-mono text-[#786D63] dark:text-[#CFC6BC]">
              {bestWindowLabel}
            </p>
          </div>

          <div className="glass-subtle rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#786D63] dark:text-[#CFC6BC] whitespace-nowrap">Deep work sprint</p>
              <p className="text-3xl font-mono font-semibold text-[#241F1C] dark:text-[#F5F0EA] tracking-tight">
                {mins}:{secs}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {timerRunning ? 'Pause' : 'Start Focus'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(25 * 60);
                }}
                aria-label="Reset focus timer"
                className="min-h-[40px] min-w-[40px] rounded-full glass-subtle text-[#534941] dark:text-[#CFC6BC] flex items-center justify-center hover:opacity-80 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
            <p className="text-xs text-[#534941] dark:text-[#CFC6BC] leading-relaxed">
              {primaryGolden?.reason || 'Guard this window for one meaningful action instead of busywork.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('wealth')}
              className="text-xs font-medium text-[#8C5618] dark:text-[#E4B872] hover:underline cursor-pointer"
            >
              #1 Career Fit: {topCareerMode.shortLabel} ({topCareerMode.score}%) · {wealth.moneyDayOfWeek} power day →
            </button>
          </div>
          </div>
        </SpotlightCard>
      </section>

      {/* 1b. Unified At-a-Glance LifeOS Dashboard Strip + Prominent My Charts Button */}
      <section aria-label="LifeOS overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <SpotlightCard
          tone="honey"
          onClick={() => onNavigate('wealth')}
          className="p-4 flex flex-col justify-between gap-2.5 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#8C5618] dark:text-[#E4B872]">
              #1 Career Match
            </span>
            <TrendingUp className="w-4 h-4 text-[#8C5618] dark:text-[#E4B872]" />
          </div>
          <div>
            <p className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA] leading-tight">
              {topCareerMode.shortLabel} · <span className="font-mono">{topCareerMode.score}%</span>
            </p>
            <p className="text-[11px] text-[#534941] dark:text-[#CFC6BC] mt-0.5 truncate">
              {wealth.careerVerdict.bestField}
            </p>
          </div>
        </SpotlightCard>

        <SpotlightCard
          tone="lavender"
          onClick={() => onNavigate('planner')}
          className="p-4 flex flex-col justify-between gap-2.5 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#544480] dark:text-[#C8B8F2]">
              Open Plans
            </span>
            <CalendarCheck2 className="w-4 h-4 text-[#544480] dark:text-[#C8B8F2]" />
          </div>
          <div>
            <p className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA] leading-tight">
              <span className="font-mono">{openTasksAll.length}</span> open
            </p>
            <p className="text-[11px] text-[#534941] dark:text-[#CFC6BC] mt-0.5">
              {todayOpenCount} due today · View planner →
            </p>
          </div>
        </SpotlightCard>

        <SpotlightCard tone="sage" className="p-4 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#2E5D40] dark:text-[#9ED5B2]">
              Daily Rituals
            </span>
            <Sun className="w-4 h-4 text-[#2E5D40] dark:text-[#9ED5B2]" />
          </div>
          <div className="space-y-2">
            <p className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA] leading-tight">
              <span className="font-mono">{completedHabitsCount}/{habits.length}</span> done
            </p>
            <div className="h-1.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2F7C67] dark:bg-[#7ED0B6] transition-all duration-300"
                style={{ width: `${habitPct}%` }}
              />
            </div>
          </div>
        </SpotlightCard>

        <SpotlightCard tone="default" className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#3D3160] dark:text-[#C8B8F2]">
              Vedic Blueprint
            </span>
            <Compass className="w-4 h-4 text-[#3D3160] dark:text-[#C8B8F2]" />
          </div>
          <button
            type="button"
            onClick={onOpenMyCharts}
            className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 px-4 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            My Charts
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </SpotlightCard>
      </section>

      {/* 2. Honest Dual Card: What to Lean Into vs. What to Keep Distance From */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SpotlightCard tone="sage" className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2E5D40] dark:text-[#9ED5B2]">
            <ShieldCheck className="w-4 h-4" />
            Lean Into Today
          </div>
          <ul className="space-y-2 text-sm text-[#241F1C] dark:text-[#F5F0EA] leading-snug">
            {energy.leanInto.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="text-[#2E5D40] dark:text-[#9ED5B2] font-bold">·</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </SpotlightCard>

        <SpotlightCard tone="rose" className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8C4140] dark:text-[#E5A09E]">
            <AlertTriangle className="w-4 h-4" />
            Keep Distance From Today
          </div>
          <ul className="space-y-2 text-sm text-[#241F1C] dark:text-[#F5F0EA] leading-snug">
            {energy.distanceFrom.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="text-[#8C4140] dark:text-[#E5A09E] font-bold">·</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </SpotlightCard>
      </section>

      {/* 3. Signature Tactile Body Meters: Animated Water Glass + Sleep Cycles + Movement + Mood */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              Body & Habit Check-In
            </h2>
            <p className="text-xs sm:text-sm text-[#786D63] dark:text-[#9E938A]">
              Tap the glass to pour water, track 90-minute sleep cycles, and log movement & mood.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateWellness({ noPhoneMorning: !wellness.noPhoneMorning })}
            className={`min-h-[40px] inline-flex items-center gap-2 px-4 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              wellness.noPhoneMorning
                ? 'bg-[#2F7C67] dark:bg-[#7ED0B6] text-[#FFFDF9] dark:text-[#0E241E]'
                : 'glass-panel text-[#534941] dark:text-[#CFC6BC]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            {wellness.noPhoneMorning ? 'No-phone morning done' : 'No-phone morning'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          <SpotlightCard tone="sage" className="p-5">
            <AnimatedWaterGlass
              glasses={wellness.waterGlasses}
              goal={8}
              onChange={(next) => onUpdateWellness({ waterGlasses: next })}
            />
          </SpotlightCard>

          <SpotlightCard tone="lavender" className="p-5">
            <SleepCycleMeter
              hours={wellness.sleepHours}
              quality={wellness.sleepQuality}
              onChangeHours={(next) => onUpdateWellness({ sleepHours: next })}
              onChangeQuality={(next) => onUpdateWellness({ sleepQuality: next })}
            />
          </SpotlightCard>

          <SpotlightCard tone="honey" className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8C5618] dark:text-[#E4B872]">Movement / Gym</span>
              <Dumbbell className="w-4 h-4 text-[#8C5618] dark:text-[#E4B872]" />
            </div>
            <div>
              <p className="text-3xl font-mono font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                {wellness.gymMinutes}
                <span className="text-sm font-normal text-[#786D63] dark:text-[#CFC6BC]"> min</span>
              </p>
              <div className="grid grid-cols-3 gap-1.5 mt-3">
                {GYM_TYPES.map((gt) => (
                  <button
                    key={gt}
                    type="button"
                    onClick={() => onUpdateWellness({ gymType: gt })}
                    className={`min-h-[32px] px-2 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                      wellness.gymType === gt
                        ? 'bg-[#A66C27] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#1A140C]'
                        : 'bg-black/5 dark:bg-white/8 text-[#534941] dark:text-[#CFC6BC]'
                    }`}
                  >
                    {gt}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#786D63] dark:text-[#B9AFA6] mt-3 leading-snug">
                Target: 30+ min daily movement clears mental fog and lifts focus.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Subtract 15 minutes workout"
                onClick={() => onUpdateWellness({ gymMinutes: Math.max(0, wellness.gymMinutes - 15) })}
                className="min-h-[40px] flex-1 rounded-full glass-subtle flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Add 15 minutes workout"
                onClick={() => onUpdateWellness({ gymMinutes: Math.min(240, wellness.gymMinutes + 15) })}
                className="min-h-[40px] flex-[1.5] rounded-full bg-[#A66C27] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#1A140C] flex items-center justify-center text-xs font-semibold cursor-pointer"
              >
                +15m
              </button>
            </div>
          </SpotlightCard>

          <SpotlightCard tone="rose" className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8C4140] dark:text-[#E5A09E]">Mood & Drive</span>
              <Flame className="w-4 h-4 text-[#8C4140] dark:text-[#E5A09E]" />
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onUpdateWellness({ mood: m.id })}
                    className={`min-h-[34px] px-3 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                      wellness.mood === m.id
                        ? 'bg-[#944644] dark:bg-[#E5A09E] text-[#FFFDF9] dark:text-[#231011]'
                        : 'bg-black/5 dark:bg-white/8 text-[#534941] dark:text-[#CFC6BC]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#786D63] dark:text-[#B9AFA6] leading-snug">
                Check in honestly — mood adjusts your Action Energy Score in real time.
              </p>
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] text-[#786D63] dark:text-[#CFC6BC] mb-1.5">
                <span>Felt energy</span>
                <span className="font-mono">{wellness.energy}/5</span>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((e) => (
                  <button
                    key={e}
                    type="button"
                    aria-label={`Energy level ${e} out of 5`}
                    onClick={() => onUpdateWellness({ energy: e })}
                    className={`flex-1 h-3 rounded-full cursor-pointer transition-colors ${
                      e <= wellness.energy
                        ? 'bg-[#944644] dark:bg-[#E5A09E]'
                        : 'bg-black/10 dark:bg-white/10'
                    }`}
                  />
                ))}
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* 4. Close the Execution Gap */}
      <ExecutionGapCard
        goals={executionGoals}
        bestWindow={bestWindowLabel}
        onAddGoal={onAddExecutionGoal}
        onToggleGoal={onToggleExecutionGoal}
        onDeleteGoal={onDeleteExecutionGoal}
        onSendToTodo={(title, category, timeWindow) =>
          onAddTask(title, category, timeWindow, 'Execution Gap')
        }
      />

      {/* 5. Daily Rituals (Habits as Gentle Remedies) + Today's Tasks */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <SpotlightCard className="lg:col-span-6 p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#A66C27] dark:text-[#E4B872]">
                <Sun className="w-3.5 h-3.5" />
                Daily Habits & Gentle Remedies
              </div>
              <h2 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA] mt-0.5">
                Rituals ({completedHabitsCount}/{habits.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowHabitForm((v) => !v)}
              className="min-h-[36px] px-3.5 rounded-full glass-subtle text-xs font-medium text-[#241F1C] dark:text-[#F5F0EA] cursor-pointer whitespace-nowrap"
            >
              {showHabitForm ? 'Close' : '+ Custom'}
            </button>
          </div>

          <div className="h-2 rounded-full bg-black/6 dark:bg-white/8 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#A66C27] via-[#7A62B8] to-[#2F7C67] transition-all duration-300"
              style={{ width: `${habitPct}%` }}
            />
          </div>

          {showHabitForm && (
            <form onSubmit={handleHabitSubmit} className="flex gap-2">
              <input
                type="text"
                value={newHabitTitle}
                onChange={(e) => setNewHabitTitle(e.target.value)}
                placeholder="Add a simple daily habit…"
                className="flex-1 min-h-[42px] px-4 rounded-2xl glass-subtle text-sm text-[#241F1C] dark:text-[#F5F0EA] placeholder:text-[#786D63] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </form>
          )}

          <div className="divide-y divide-[var(--border-hairline)]">
            {habits.map((h) => {
              const checked = wellness.completedHabitIds.includes(h.id);
              return (
                <div key={h.id} className="py-3 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleHabit(h.id)}
                    aria-label={`Mark ${h.title} ${checked ? 'incomplete' : 'complete'}`}
                    className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      checked
                        ? 'bg-[#2F7C67] dark:bg-[#7ED0B6] text-[#FFFDF9] dark:text-[#0E241E]'
                        : 'border border-[#241F1C]/25 dark:border-white/25 hover:border-[#A66C27]'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        checked
                          ? 'line-through text-[#786D63] dark:text-[#9E938A]'
                          : 'text-[#241F1C] dark:text-[#F5F0EA]'
                      }`}
                    >
                      {h.title}
                    </p>
                    <p className="text-[11px] text-[#786D63] dark:text-[#9E938A] mt-0.5">
                      {h.planet} · {h.timeSlot} · {h.durationLabel}
                    </p>
                  </div>
                  {h.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomHabit(h.id)}
                      aria-label={`Delete habit ${h.title}`}
                      className="p-2 text-[#786D63] hover:text-[#944644] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </SpotlightCard>

        <SpotlightCard className="lg:col-span-6 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#544480] dark:text-[#C8B8F2]">
                <Sparkles className="w-3.5 h-3.5" />
                Today’s Focus List
              </div>
              <h2 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA] mt-0.5">
                Tasks ({completedTasksCount}/{todayTasks.length})
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-full glass-subtle text-xs">
                {(['all', 'active', 'done'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTaskFilter(f)}
                    className={`min-h-[30px] px-2.5 rounded-full capitalize cursor-pointer ${
                      taskFilter === f
                        ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] font-medium'
                        : 'text-[#534941] dark:text-[#CFC6BC]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="text-xs font-medium text-[#3D3160] dark:text-[#C8B8F2] hover:underline cursor-pointer whitespace-nowrap"
              >
                All plans →
              </button>
            </div>
          </div>

          <form onSubmit={handleTaskSubmit} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add one clear action…"
              className="flex-1 min-h-[42px] px-4 rounded-2xl glass-subtle text-sm text-[#241F1C] dark:text-[#F5F0EA] placeholder:text-[#786D63] focus:outline-none"
            />
            <div className="flex gap-2">
              <select
                value={newTaskCategory}
                onChange={(e) => setNewTaskCategory(e.target.value as PlannerTask['category'])}
                aria-label="Task category"
                className="min-h-[42px] px-3 rounded-2xl glass-subtle text-xs text-[#241F1C] dark:text-[#F5F0EA] focus:outline-none cursor-pointer"
              >
                <option value="career">Career</option>
                <option value="money">Money</option>
                <option value="health">Body</option>
                <option value="remedy">Ritual</option>
                <option value="personal">Personal</option>
              </select>
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Add
              </button>
            </div>
          </form>

          {filteredTasks.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#786D63] dark:text-[#9E938A]">
              All clear for today — check{' '}
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="underline font-medium text-[#3D3160] dark:text-[#C8B8F2] cursor-pointer"
              >
                Planner
              </button>{' '}
              for weekly & monthly tasks.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {filteredTasks.map((task) => (
                <div key={task.id} className="py-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={`Mark ${task.title} ${task.done ? 'incomplete' : 'done'}`}
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      task.done
                        ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C]'
                        : 'border border-[#241F1C]/25 dark:border-white/25 hover:border-[#3D3160]'
                    }`}
                  >
                    {task.done && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm ${
                        task.done
                          ? 'line-through text-[#786D63] dark:text-[#9E938A]'
                          : 'text-[#241F1C] dark:text-[#F5F0EA]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-[11px] font-mono text-[#786D63] dark:text-[#9E938A]">
                      {task.category} · {task.timeWindow}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete task ${task.title}`}
                    className="p-2 text-[#786D63] hover:text-[#944644] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SpotlightCard>
      </section>

      {/* 6. Cozy Reflection Journal */}
      <SpotlightCard className="p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookHeart className="w-4 h-4 text-[#A66C27] dark:text-[#E4B872]" />
            <h2 className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              Daily Check-In Journal · {schedule.dateYmd}
            </h2>
          </div>
          <span className="text-xs text-[#786D63] dark:text-[#9E938A]">
            Saved privately on this device
          </span>
        </div>
        <p className="text-sm text-[#534941] dark:text-[#CFC6BC]">
          {schedule.journalPrompt}
        </p>
        <textarea
          rows={3}
          value={wellness.journalEntry}
          onChange={(e) => onUpdateWellness({ journalEntry: e.target.value })}
          placeholder="What felt easy today? What drained you? Write freely…"
          className="w-full p-4 rounded-2xl glass-subtle text-sm leading-relaxed text-[#241F1C] dark:text-[#F5F0EA] placeholder:text-[#786D63] focus:outline-none focus:ring-2 focus:ring-[#A66C27]/30 resize-y"
        />
      </SpotlightCard>
    </motion.div>
  );
};
