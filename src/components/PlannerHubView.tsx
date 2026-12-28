import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarCheck2,
  Check,
  Clock,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { computeWeeklyCosmicPlan } from '../astro/cosmicPlannerEngine';
import type {
  MonthPlan,
  PlannerTask,
  YearAutoPlan,
} from '../astro/plannerTypes';
import type { CalculationSettings, FullChartResult } from '../astro/types';
import { SpotlightCard } from './SpotlightCard';

type PlannerMode = 'todos' | 'weekly' | 'monthly' | 'year';

interface PlannerHubViewProps {
  chart: FullChartResult;
  settings: CalculationSettings;
  todayYmd: string;
  yearPlan: YearAutoPlan;
  year: number;
  onChangeYear: (y: number) => void;
  tasks: PlannerTask[];
  onAddTask: (
    title: string,
    category: PlannerTask['category'],
    timeWindow: string,
    dateYmd: string,
    source?: string
  ) => void;
  onToggleTask: (id: string) => void;
  onUpdateTask: (id: string, patch: Partial<PlannerTask>) => void;
  onDeleteTask: (id: string) => void;
  onClearCompleted: () => void;
  onMoveOverdueToToday: () => void;
  onAutoPopulateYear: (plan: YearAutoPlan) => number;
  onOpenTiming: () => void;
  initialMode?: PlannerMode;
}

const YEAR_OPTIONS = [2025, 2026, 2027, 2028, 2029, 2030];

export const PlannerHubView: React.FC<PlannerHubViewProps> = ({
  chart,
  settings,
  todayYmd,
  yearPlan,
  year,
  onChangeYear,
  tasks,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  onClearCompleted,
  onMoveOverdueToToday,
  onAutoPopulateYear,
  onOpenTiming,
  initialMode = 'todos',
}) => {
  const [mode, setMode] = useState<PlannerMode>(initialMode);
  const [selectedMonth, setSelectedMonth] = useState<number>(
    yearPlan.wealthPeakMonths[0] ?? 0
  );
  const [autoMsg, setAutoMsg] = useState<string | null>(null);

  // All To-Dos filters + quick-add form + search + inline edit
  const [todoScope, setTodoScope] = useState<'all' | 'today' | 'upcoming' | 'overdue' | 'done'>('all');
  const [todoCategory, setTodoCategory] = useState<'all' | PlannerTask['category']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState(todayYmd);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(todayYmd);
  const [newCat, setNewCat] = useState<PlannerTask['category']>('career');

  // Weekly click-to-filter state
  const [selectedWeekDay, setSelectedWeekDay] = useState<string>(todayYmd);
  const [weekDayQuickTitle, setWeekDayQuickTitle] = useState('');

  const weeklyPlan = useMemo(
    () => computeWeeklyCosmicPlan(todayYmd, chart, settings),
    [todayYmd, chart, settings]
  );

  const activeMonth: MonthPlan = yearPlan.months[selectedMonth] || yearPlan.months[0];

  const sortedTasks = useMemo(() => {
    return tasks
      .slice()
      .sort((a, b) => Number(a.done) - Number(b.done) || a.dateYmd.localeCompare(b.dateYmd));
  }, [tasks]);

  const filteredTodos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedTasks.filter((t) => {
      if (todoScope === 'today' && t.dateYmd !== todayYmd) return false;
      if (todoScope === 'upcoming' && (t.done || t.dateYmd <= todayYmd)) return false;
      if (todoScope === 'overdue' && (t.done || t.dateYmd >= todayYmd)) return false;
      if (todoScope === 'done' && !t.done) return false;
      if (todoCategory !== 'all' && t.category !== todoCategory) return false;
      if (q) {
        const hay = `${t.title} ${t.category} ${t.source || ''} ${t.timeWindow}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sortedTasks, todoScope, todoCategory, todayYmd, searchQuery]);

  const startEditing = (task: PlannerTask) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDate(task.dateYmd);
  };

  const saveEdit = () => {
    if (!editingId) return;
    const clean = editTitle.trim();
    if (clean) {
      onUpdateTask(editingId, { title: clean, dateYmd: editDate });
    }
    setEditingId(null);
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean) return;
    onAddTask(clean, newCat, newDate === todayYmd ? 'Today Focus' : 'Planned Slot', newDate, 'Planner');
    setNewTitle('');
  };

  const handleWeekDayAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = weekDayQuickTitle.trim();
    if (!clean) return;
    onAddTask(clean, 'career', 'Weekly Slot', selectedWeekDay, 'Weekly Plan');
    setWeekDayQuickTitle('');
  };

  const handleAutoPlanClick = () => {
    const added = onAutoPopulateYear(yearPlan);
    setAutoMsg(
      added > 0
        ? `Added ${added} aligned ${year} tasks to your All To-Dos board.`
        : `Your ${year} Golden Month tasks are already in All To-Dos.`
    );
    window.setTimeout(() => setAutoMsg(null), 5000);
  };

  const doneCount = tasks.filter((t) => t.done).length;
  const openCount = tasks.length - doneCount;
  const overdueCount = tasks.filter((t) => !t.done && t.dateYmd < todayYmd).length;
  const completionPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const selectedWeekDayInfo =
    weeklyPlan.days.find((d) => d.dateYmd === selectedWeekDay) || weeklyPlan.days[0];
  const selectedWeekDayTasks = sortedTasks.filter((t) => t.dateYmd === selectedWeekDay);

  const modes: Array<{ id: PlannerMode; label: string }> = [
    { id: 'todos', label: `All To-Dos (${openCount})` },
    { id: 'weekly', label: 'Weekly' },
    { id: 'monthly', label: 'Monthly' },
    { id: 'year', label: `${year} Blueprint` },
  ];

  return (
    <motion.div
      key="planner-hub"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      {/* Clean Header + Mode Segmented Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#A66C27] dark:text-[#E4B872]">
            Planner · To-Dos, Weekly Rhythm & Honest Warnings
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
            Every Plan in One Calm Space
          </h1>
          <p className="text-sm text-[#534941] dark:text-[#CFC6BC] max-w-2xl">
            See every to-do alongside what each week and month supports — and what to keep distance from.
          </p>
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-full glass-subtle">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`min-h-[36px] px-3 rounded-full text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  mode === m.id
                    ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] font-semibold'
                    : 'text-[#534941] dark:text-[#CFC6BC] hover:opacity-85'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onOpenTiming}
            className="min-h-[38px] px-3.5 rounded-full glass-panel text-xs font-medium text-[#241F1C] dark:text-[#F5F0EA] cursor-pointer hover:opacity-85 whitespace-nowrap shrink-0"
          >
            Hourly Timing →
          </button>
        </div>
      </div>

      {/* 1. ALL TO-DOS BOARD */}
      {mode === 'todos' && (
        <div className="space-y-5">
          {/* Quick-Add To-Do Card */}
          <SpotlightCard tone="default" className="p-5 sm:p-6">
            <form onSubmit={handleQuickAdd} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Add a clear next action…"
                className="md:col-span-6 min-h-[44px] px-4 rounded-2xl glass-subtle text-sm text-[#241F1C] dark:text-[#F5F0EA] placeholder:text-[#786D63] focus:outline-none focus:ring-2 focus:ring-[#3D3160]/30"
              />
              <input
                type="date"
                value={newDate}
                onChange={(e) => e.target.value && setNewDate(e.target.value)}
                aria-label="Task due date"
                className="md:col-span-2 min-h-[44px] px-3 rounded-2xl glass-subtle text-xs font-mono text-[#241F1C] dark:text-[#F5F0EA] cursor-pointer focus:outline-none"
              />
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as PlannerTask['category'])}
                aria-label="Task category"
                className="md:col-span-2 min-h-[44px] px-3 rounded-2xl glass-subtle text-xs text-[#241F1C] dark:text-[#F5F0EA] cursor-pointer focus:outline-none"
              >
                <option value="career">Career</option>
                <option value="money">Money</option>
                <option value="health">Body</option>
                <option value="remedy">Ritual</option>
                <option value="personal">Personal</option>
              </select>
              <button
                type="submit"
                className="md:col-span-2 min-h-[44px] px-4 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold cursor-pointer hover:opacity-90 whitespace-nowrap"
              >
                + Add Plan
              </button>
            </form>
          </SpotlightCard>

          {/* Progress & Summary Bar */}
          <SpotlightCard tone="sage" className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
                <span className="text-[#241F1C] dark:text-[#F5F0EA] font-semibold">
                  {openCount} Open
                </span>
                <span className={overdueCount > 0 ? 'text-[#8C4140] dark:text-[#E5A09E] font-semibold' : 'text-[#786D63] dark:text-[#B9AFA6]'}>
                  {overdueCount} Overdue
                </span>
                <span className="text-[#2E5D40] dark:text-[#9ED5B2]">
                  {doneCount} Done ({completionPct}%)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {overdueCount > 0 && (
                  <button
                    type="button"
                    onClick={onMoveOverdueToToday}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-full glass-panel text-[11px] font-medium text-[#8C4140] dark:text-[#E5A09E] cursor-pointer hover:opacity-85 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Move Overdue to Today
                  </button>
                )}
                {doneCount > 0 && (
                  <button
                    type="button"
                    onClick={onClearCompleted}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-full glass-subtle text-[11px] font-medium text-[#534941] dark:text-[#CFC6BC] cursor-pointer hover:opacity-85 whitespace-nowrap"
                  >
                    Clear Done
                  </button>
                )}
              </div>
            </div>
            <div className="h-2 rounded-full bg-black/6 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#A66C27] via-[#7A62B8] to-[#2F7C67] transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </SpotlightCard>

          {/* Search + Filter Row */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#786D63] dark:text-[#9E938A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search plans by title, category, or source…"
                aria-label="Search plans"
                className="w-full min-h-[42px] pl-10 pr-4 rounded-full glass-subtle text-sm text-[#241F1C] dark:text-[#F5F0EA] placeholder:text-[#786D63] focus:outline-none focus:ring-2 focus:ring-[#3D3160]/30"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-full glass-subtle text-xs">
                {(['all', 'today', 'upcoming', 'overdue', 'done'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setTodoScope(s)}
                    className={`min-h-[34px] px-3 rounded-full capitalize cursor-pointer ${
                      todoScope === s
                        ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] font-medium'
                        : 'text-[#534941] dark:text-[#CFC6BC]'
                    }`}
                  >
                    {s === 'overdue' && overdueCount > 0 ? `overdue (${overdueCount})` : s}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(['all', 'money', 'career', 'health', 'remedy', 'personal'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTodoCategory(c)}
                    className={`min-h-[32px] px-3 rounded-full capitalize cursor-pointer ${
                      todoCategory === c
                        ? 'cozy-tone-honey font-medium text-[#8C5618] dark:text-[#E4B872]'
                        : 'glass-subtle text-[#786D63] dark:text-[#B9AFA6]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Unified Task List with Inline Edit & Reschedule */}
          <SpotlightCard className="p-5 sm:p-6">
            {filteredTodos.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-[#786D63] dark:text-[#9E938A]">
                  No plans match this filter yet.
                </p>
                <button
                  type="button"
                  onClick={() => setMode('year')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-medium cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Auto-Plan {year}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {filteredTodos.map((task) => {
                  const isEditing = editingId === task.id;
                  const isOverdue = !task.done && task.dateYmd < todayYmd;
                  return (
                    <div key={task.id} className="py-3.5 flex items-start sm:items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        aria-label={`Mark ${task.title} ${task.done ? 'open' : 'done'}`}
                        className={`mt-0.5 sm:mt-0 w-6 h-6 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          task.done
                            ? 'bg-[#2F7C67] dark:bg-[#7ED0B6] text-[#FFFDF9] dark:text-[#0E241E]'
                            : 'border border-[#241F1C]/25 dark:border-white/25 hover:border-[#3D3160]'
                        }`}
                      >
                        {task.done && <Check className="w-3.5 h-3.5" />}
                      </button>

                      {isEditing ? (
                        <div className="flex-1 flex flex-col sm:flex-row gap-2 min-w-0">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            aria-label="Edit task title"
                            className="flex-1 min-h-[38px] px-3 rounded-xl glass-subtle text-sm text-[#241F1C] dark:text-[#F5F0EA] focus:outline-none focus:ring-2 focus:ring-[#3D3160]/30"
                          />
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => e.target.value && setEditDate(e.target.value)}
                            aria-label="Reschedule task date"
                            className="min-h-[38px] px-2.5 rounded-xl glass-subtle text-xs font-mono text-[#241F1C] dark:text-[#F5F0EA]"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="min-h-[38px] px-3.5 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="Cancel edit"
                              className="min-h-[38px] min-w-[38px] rounded-full glass-subtle flex items-center justify-center text-[#786D63] cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-sm font-medium ${
                                task.done
                                  ? 'line-through text-[#786D63] dark:text-[#9E938A]'
                                  : 'text-[#241F1C] dark:text-[#F5F0EA]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="text-[11px] font-mono text-[#786D63] dark:text-[#9E938A]">
                              <span className={isOverdue ? 'text-[#8C4140] dark:text-[#E5A09E] font-semibold' : ''}>
                                {task.dateYmd}
                                {isOverdue ? ' (overdue)' : ''}
                              </span>{' '}
                              · {task.category} · {task.timeWindow}
                              {task.source ? ` · ${task.source}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditing(task)}
                              aria-label={`Edit task ${task.title}`}
                              className="p-2 text-[#786D63] hover:text-[#3D3160] dark:hover:text-[#E4B872] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTask(task.id)}
                              aria-label={`Delete task ${task.title}`}
                              className="p-2 text-[#786D63] hover:text-[#944644] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </SpotlightCard>
        </div>
      )}

      {/* 2. WEEKLY RHYTHM PLAN */}
      {mode === 'weekly' && (
        <div className="space-y-6">
          <SpotlightCard tone="lavender" className="p-6 sm:p-7 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#544480] dark:text-[#C8B8F2]">
                  {weeklyPlan.rangeLabel}
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA] mt-0.5">
                  This Week: {weeklyPlan.weekTheme}
                </h2>
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-mono">
                <span className="glass-subtle rounded-full px-3.5 py-1.5 text-[#2E5D40] dark:text-[#9ED5B2]">
                  Best Day: {weeklyPlan.goldenDay.shortDay} {weeklyPlan.goldenDay.dayNum}
                </span>
                <span className="glass-subtle rounded-full px-3.5 py-1.5 text-[#8C4140] dark:text-[#E5A09E]">
                  Keep Light: {weeklyPlan.cautionDay.shortDay} {weeklyPlan.cautionDay.dayNum}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="glass-subtle rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2E5D40] dark:text-[#9ED5B2]">
                  <ShieldCheck className="w-4 h-4" />
                  Lean Into This Week
                </div>
                <ul className="space-y-1.5 text-xs text-[#241F1C] dark:text-[#F5F0EA] leading-relaxed">
                  {weeklyPlan.weekLeanInto.map((it) => (
                    <li key={it}>· {it}</li>
                  ))}
                </ul>
              </div>
              <div className="glass-subtle rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#8C4140] dark:text-[#E5A09E]">
                  <AlertTriangle className="w-4 h-4" />
                  Keep Distance From
                </div>
                <ul className="space-y-1.5 text-xs text-[#241F1C] dark:text-[#F5F0EA] leading-relaxed">
                  {weeklyPlan.weekDistanceFrom.map((it) => (
                    <li key={it}>· {it}</li>
                  ))}
                </ul>
              </div>
            </div>
          </SpotlightCard>

          {/* 7-Day Clickable Card Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {weeklyPlan.days.map((dy) => {
              const selected = selectedWeekDay === dy.dateYmd;
              const dayTaskCount = tasks.filter((t) => t.dateYmd === dy.dateYmd && !t.done).length;
              const tone =
                dy.tag === 'Golden Day' ? 'sage' : dy.tag === 'Caution Day' ? 'rose' : 'default';
              return (
                <SpotlightCard
                  key={dy.dateYmd}
                  tone={tone}
                  onClick={() => setSelectedWeekDay(dy.dateYmd)}
                  className={`p-4 cursor-pointer transition-all ${
                    selected
                      ? 'ring-2 ring-inset ring-[#3D3160] dark:ring-[#E4B872] shadow-md'
                      : ''
                  }`}
                >
                  <div className="h-full flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-sm font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                        {dy.shortDay} {dy.dayNum}
                      </span>
                      <span className={`text-[10px] font-mono ${selected ? 'text-[#3D3160] dark:text-[#E4B872] font-semibold' : 'text-[#786D63] dark:text-[#CFC6BC]'}`}>
                        {dayTaskCount > 0 ? `${dayTaskCount} open` : `${dy.wealthRating}/${dy.focusRating}`}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-[#534941] dark:text-[#CFC6BC] mt-0.5">
                      {dy.tag} · {dy.moonSignName}
                    </p>
                  </div>
                  <p className="text-[11px] text-[#241F1C] dark:text-[#F5F0EA] leading-snug">
                    {dy.leanInto}
                  </p>
                  <p className="text-[10.5px] text-[#8C4140] dark:text-[#E5A09E] leading-snug border-t border-[var(--border-hairline)] pt-2">
                    {dy.distanceFrom}
                  </p>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>

          {/* Selected Day Tasks + 1-Line Quick Add */}
          <SpotlightCard className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono text-[#544480] dark:text-[#C8B8F2]">
                  {selectedWeekDay} · {selectedWeekDayInfo?.tag} · {selectedWeekDayInfo?.moonSignName} Moon
                </p>
                <h3 className="text-lg font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                  Plans for {selectedWeekDayInfo?.shortDay} {selectedWeekDayInfo?.dayNum} ({selectedWeekDayTasks.length})
                </h3>
              </div>
            </div>

            <form onSubmit={handleWeekDayAdd} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={weekDayQuickTitle}
                onChange={(e) => setWeekDayQuickTitle(e.target.value)}
                placeholder={`Add a task for ${selectedWeekDayInfo?.shortDay} ${selectedWeekDayInfo?.dayNum}…`}
                className="flex-1 min-h-[42px] px-4 rounded-2xl glass-subtle text-sm text-[#241F1C] dark:text-[#F5F0EA] placeholder:text-[#786D63] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                + Add for Day
              </button>
            </form>

            {selectedWeekDayTasks.length === 0 ? (
              <p className="text-xs text-[#786D63] dark:text-[#9E938A] py-2">
                No tasks scheduled on this day yet — add one above or pick from the recommended weekly list below.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {selectedWeekDayTasks.map((t) => (
                  <div key={t.id} className="py-2.5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleTask(t.id)}
                      aria-label={`Mark ${t.title} ${t.done ? 'open' : 'done'}`}
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                        t.done
                          ? 'bg-[#2F7C67] dark:bg-[#7ED0B6] text-[#FFFDF9] dark:text-[#0E241E]'
                          : 'border border-[#241F1C]/25 dark:border-white/25'
                      }`}
                    >
                      {t.done && <Check className="w-3 h-3" />}
                    </button>
                    <p
                      className={`flex-1 text-sm ${
                        t.done ? 'line-through text-[#786D63] dark:text-[#9E938A]' : 'text-[#241F1C] dark:text-[#F5F0EA]'
                      }`}
                    >
                      {t.title}
                    </p>
                    <span className="text-[11px] font-mono text-[#786D63] dark:text-[#9E938A]">
                      {t.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(t.id)}
                      aria-label={`Delete task ${t.title}`}
                      className="p-1.5 text-[#786D63] hover:text-[#944644] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </SpotlightCard>

          {/* Suggested Weekly To-Dos */}
          <SpotlightCard className="p-6 space-y-3">
            <h3 className="text-lg font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              Recommended Weekly To-Dos
            </h3>
            <div className="space-y-2.5">
              {weeklyPlan.suggestedWeeklyTodos.map((wt) => {
                const exists = tasks.some((t) => t.title === wt.title);
                return (
                  <div
                    key={wt.title}
                    className="glass-subtle rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#241F1C] dark:text-[#F5F0EA]">{wt.title}</p>
                      <p className="text-xs text-[#786D63] dark:text-[#B9AFA6] mt-0.5 flex items-center gap-1.5">
                        <Clock className="w-3 h-3" />
                        {wt.dateYmd} · {wt.timeWindow} — {wt.why}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={exists}
                      onClick={() => onAddTask(wt.title, wt.category, wt.timeWindow, wt.dateYmd, 'Weekly Plan')}
                      className={`min-h-[38px] inline-flex items-center gap-1.5 px-4 rounded-full text-xs font-medium shrink-0 whitespace-nowrap ${
                        exists
                          ? 'bg-[#2F7C67]/15 text-[#2E5D40] dark:text-[#9ED5B2]'
                          : 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] cursor-pointer hover:opacity-90'
                      }`}
                    >
                      {exists ? <CalendarCheck2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      {exists ? 'Planned' : 'Add to To-Dos'}
                    </button>
                  </div>
                );
              })}
            </div>
          </SpotlightCard>
        </div>
      )}

      {/* 3. MONTHLY & 4. YEAR BLUEPRINT */}
      {(mode === 'monthly' || mode === 'year') && (
        <div className="space-y-6">
          {/* Year Selector + Auto-Plan CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-full glass-subtle">
              {YEAR_OPTIONS.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => onChangeYear(y)}
                  className={`min-h-[34px] px-3 rounded-full text-xs font-mono cursor-pointer ${
                    year === y
                      ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] font-semibold'
                      : 'text-[#534941] dark:text-[#CFC6BC]'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {autoMsg && (
                <span className="text-xs font-medium text-[#2E5D40] dark:text-[#9ED5B2] flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  {autoMsg}
                </span>
              )}
              <button
                type="button"
                onClick={handleAutoPlanClick}
                className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold cursor-pointer hover:opacity-90 whitespace-nowrap"
              >
                <Wand2 className="w-4 h-4" />
                Auto-Plan My {year}
              </button>
            </div>
          </div>

          {mode === 'year' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {yearPlan.yearGoalsSuggested.map((q) => (
                <SpotlightCard key={q.quarter} className="p-5 space-y-1.5">
                  <p className="text-xs font-mono font-semibold text-[#A66C27] dark:text-[#E4B872]">
                    {q.quarter} {year} · {q.focus}
                  </p>
                  <h3 className="text-lg font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                    {q.title}
                  </h3>
                  <p className="text-xs text-[#534941] dark:text-[#CFC6BC] leading-relaxed">
                    {q.rationale}
                  </p>
                </SpotlightCard>
              ))}
            </div>
          )}

          {/* 12-Month Simple Heatmap Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {yearPlan.months.map((mo) => {
              const active = selectedMonth === mo.monthIndex;
              const tone =
                mo.overallTag === 'Golden Month'
                  ? 'honey'
                  : mo.overallTag === 'Momentum'
                    ? 'sage'
                    : mo.overallTag === 'Rest & Review'
                      ? 'rose'
                      : 'default';
              return (
                <SpotlightCard
                  key={mo.monthIndex}
                  tone={tone}
                  onClick={() => setSelectedMonth(mo.monthIndex)}
                  className={`p-4 space-y-1.5 ${active ? 'ring-2 ring-[#3D3160] dark:ring-[#E4B872]' : ''}`}
                >
                  <div className="flex items-start justify-between">
                    <p className="text-base font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                      {mo.monthName}
                    </p>
                    <span className="text-[11px] font-mono text-[#786D63] dark:text-[#CFC6BC]">
                      W{mo.wealthScore}
                    </span>
                  </div>
                  <p className="text-xs text-[#534941] dark:text-[#CFC6BC] line-clamp-2 min-h-[2rem]">
                    {mo.theme}
                  </p>
                  <p className="text-[11px] font-mono text-[#786D63] dark:text-[#B9AFA6]">
                    {mo.overallTag}
                  </p>
                </SpotlightCard>
              );
            })}
          </div>

          {/* Active Month Honest Detail: Do / Avoid + To-Dos */}
          <SpotlightCard className="p-6 sm:p-7 space-y-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <p className="text-xs font-mono text-[#A66C27] dark:text-[#E4B872]">
                  {activeMonth.overallTag} · {activeMonth.activeMaha} / {activeMonth.activeAntar}
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA] mt-0.5">
                  {activeMonth.monthName} {year} — {activeMonth.theme}
                </h2>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs shrink-0">
                {[
                  { k: 'Wealth', v: activeMonth.wealthScore },
                  { k: 'Career', v: activeMonth.careerScore },
                  { k: 'Love', v: activeMonth.relationshipScore },
                  { k: 'Energy', v: activeMonth.energyScore },
                ].map((s) => (
                  <div key={s.k} className="glass-subtle rounded-xl px-2.5 py-2">
                    <p className="text-[10px] text-[#786D63] dark:text-[#9E938A]">{s.k}</p>
                    <p className="text-base font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{s.v}/5</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="glass-subtle rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2E5D40] dark:text-[#9ED5B2]">
                  <ShieldCheck className="w-4 h-4" />
                  Lean Into ({activeMonth.shortName})
                </div>
                <p className="text-xs text-[#241F1C] dark:text-[#F5F0EA] leading-relaxed">
                  {activeMonth.bestFor}
                </p>
                <p className="text-[11px] font-mono text-[#786D63] dark:text-[#B9AFA6] flex items-center gap-1.5 pt-1">
                  <Moon className="w-3 h-3" />
                  New Moon: {activeMonth.newMoonDate || 'Adjacent'} · Full Moon: {activeMonth.fullMoonDate || 'Adjacent'}
                </p>
              </div>
              <div className="glass-subtle rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#8C4140] dark:text-[#E5A09E]">
                  <AlertTriangle className="w-4 h-4" />
                  Keep Distance From ({activeMonth.shortName})
                </div>
                <ul className="space-y-1 text-xs text-[#241F1C] dark:text-[#F5F0EA]">
                  {activeMonth.distanceFrom.map((d) => (
                    <li key={d}>· {d}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2.5">
              {activeMonth.suggestedTasks.map((st, idx) => {
                const targetDate = `${year}-${String(activeMonth.monthIndex + 1).padStart(2, '0')}-${String(Math.min(28, 5 + idx * 7)).padStart(2, '0')}`;
                const exists = tasks.some((t) => t.title === st.title);
                return (
                  <div
                    key={st.title}
                    className="glass-subtle rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#241F1C] dark:text-[#F5F0EA]">{st.title}</p>
                      <p className="text-xs text-[#786D63] dark:text-[#B9AFA6] mt-0.5">
                        {st.category} · {st.why}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={exists}
                      onClick={() =>
                        onAddTask(
                          st.title,
                          st.category,
                          `${activeMonth.shortName} ${year}`,
                          targetDate,
                          `${year} Monthly Plan`
                        )
                      }
                      className={`min-h-[38px] inline-flex items-center gap-1.5 px-4 rounded-full text-xs font-medium shrink-0 whitespace-nowrap ${
                        exists
                          ? 'bg-[#2F7C67]/15 text-[#2E5D40] dark:text-[#9ED5B2]'
                          : 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] cursor-pointer hover:opacity-90'
                      }`}
                    >
                      {exists ? <CalendarCheck2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      {exists ? 'Planned' : 'Add to To-Dos'}
                    </button>
                  </div>
                );
              })}
            </div>
          </SpotlightCard>
        </div>
      )}
    </motion.div>
  );
};
