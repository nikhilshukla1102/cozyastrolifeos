import { YearInput,DateField } from './ReadingDate';
import { yearDate,validDay } from '../astro/readingRequest';
import { PlanButton } from './PlanButton';
import { RASHIS } from '../astro/constants';
import type { ChartReading } from '../astro/chartGuidance';
import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, ChevronDown, Sparkles,
  Check,
  Clock,
  Pencil,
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
  onChangeDate: (d:string) => void;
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
  onOpenTiming: (date: string) => void;
  initialMode?: PlannerMode;
  initialDate:string;
}



export const PlannerHubView: React.FC<PlannerHubViewProps> = ({
  chart,
  settings,
  todayYmd,
  yearPlan,
  year,
  onChangeDate,
  tasks,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  onClearCompleted,
  onMoveOverdueToToday,
  onAutoPopulateYear,
  onOpenTiming,
  initialMode = 'todos', initialDate,
}) => {
  const [mode, setMode] = useState<PlannerMode>(initialMode);
  const selectedMonth=Number(initialDate.slice(5,7))-1;
  const changeMonth=(i:number)=>onChangeDate(year+'-'+String(i+1).padStart(2,'0')+'-01');
  const [autoMsg, setAutoMsg] = useState<string | null>(null);

  // All To-Dos filters + quick-add form + search + inline edit
  const [todoScope, setTodoScope] = useState<'all' | 'today' | 'upcoming' | 'overdue' | 'done'>('all');
  const [todoCategory, setTodoCategory] = useState<'all' | PlannerTask['category']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState(todayYmd);
  const [weekStart, setWeekStart] = useState(initialDate);
  const selectedWeekDay=initialDate;
  function selectDay(date:string){
    if(!validDay(date))return;
    setWeekStart(date);onChangeDate(date);
  }
  const limited=chart.reliability.limited;
  function openWeek(date:string){selectDay(date);setMode('weekly');window.scrollTo(0,0)}
  const weeklyPlan = useMemo(() => computeWeeklyCosmicPlan(weekStart, chart, settings), [weekStart, chart, settings]);
  const moveWeek = (delta: number) => {
    const next = delta === 0 ? todayYmd : new Date(Date.parse(weekStart) + delta * 86400000).toISOString().slice(0,10);
    selectDay(next);
  };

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

  const handleAutoPlanClick = () => {
    const added = onAutoPopulateYear(yearPlan);
    setAutoMsg(
      added > 0
        ? `Added ${added} aligned ${year} tasks to your All To-Dos board.`
        : `No new dates to schedule in ${year}.`
    );
    window.setTimeout(() => setAutoMsg(null), 5000);
  };

  const doneCount = tasks.filter((t) => t.done).length;
  const openCount = tasks.length - doneCount;
  const overdueCount = tasks.filter((t) => !t.done && t.dateYmd < todayYmd).length;
  const completionPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const day =
    weeklyPlan.days.find((d) => d.dateYmd === selectedWeekDay) || weeklyPlan.days[0];
  const selectedWeekDayTasks = sortedTasks.filter((t) => t.dateYmd === selectedWeekDay);

  const modes = [
    {id: 'todos', label: 'To-dos'}, {id: 'weekly', label: 'Weekly'},
    {id: 'monthly', label: 'Monthly'}, {id: 'year', label: 'Yearly'},
  ] as const;
  const monthStart = year + '-' + String(selectedMonth + 1).padStart(2, '0');
  const monthDefault = initialDate.startsWith(monthStart) ? initialDate : monthStart + '-01';
  const openMonth = (index: number) => { changeMonth(index); setMode('monthly'); window.scrollTo(0,0); };
  const suggestion = (task: MonthPlan['suggestedTasks'][number] & { timeWindow?: string }, source: string) => {
    const exists = tasks.some(t => t.title === task.title && t.dateYmd === task.dateYmd);
    return (
      <div key={task.dateYmd} className="flex gap-2 justify-between items-start border-t border-[var(--border-hairline)] pt-3">
        <div className="space-y-1">
          <p className="astro-kicker">{task.dateYmd} · {task.category}</p>
          <p className="text-sm font-semibold">{task.title}</p>
          <p className="astro-meta">{task.why}</p>
          {task.timeWindow && <p className="astro-meta">{task.timeWindow}</p>}
        </div>
        <button disabled={exists} className="astro-small" onClick={() => onAddTask(task.title, task.category, task.timeWindow || 'Flexible', task.dateYmd, source)}>{exists ? 'Planned' : '+ Plan'}</button>
      </div>
    );
  };

  return (
    <motion.div
      key="planner-hub"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-4 text-[var(--text-primary)]"
    >
      <header className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-semibold">Cosmic planner</h1>
            <p className="astro-meta">{limited?'Calendar prompts':RASHIS[chart.ascendantSignIndex].name+' rising · '+chart.planets.find(p => p.id === 'Moon')?.signName+' Moon'}</p>
          </div>
          <PlanButton date={mode === 'weekly' ? selectedWeekDay : mode === 'monthly' ? monthDefault : todayYmd}
            onSave={(title, category, date) => {
              onAddTask(title, category, 'Flexible', date, 'Planner');
              if (mode === 'todos') { setSearchQuery(''); setTodoScope('all'); setTodoCategory('all'); }
              if (mode === 'weekly' && weeklyPlan.days.some(d => d.dateYmd === date)) onChangeDate(date);
            }} />
        </div>
        <div className="flex flex-wrap justify-between items-center gap-2">
          <nav aria-label="Planner views" className="astro-segments grid grid-cols-4 w-full sm:max-w-md">
            {modes.map(m => (
              <button key={m.id} type="button" onClick={() => {if(m.id==='weekly')setWeekStart(initialDate);setMode(m.id)}} aria-pressed={mode === m.id}>{m.label}</button>
            ))}
          </nav>
          <button className="hidden sm:inline-flex astro-meta items-center gap-1" onClick={() => onOpenTiming(initialDate)}><Clock size={15}/> Hourly timing</button>
        </div>
        {mode !== 'todos' && (
          <details className="astro-meta">
            <summary>How this reading works · {(chart.profile.planningPlace??chart.profile).timezoneId}</summary>
            <p className="mt-2">We compare the sky at local noon with your D1 whole-sign houses, natal Moon, house rulers, strength ratios and Vimshottari periods. Each score blends these factors with transiting planets and the Ashtakavarga points in their signs. Month scores average all dates. Times use your planning location. Sign and motion changes are refined between daily samples. Shadbala is estimated.</p>
            <p className="mt-1">Scores are interpretive planning guides on a 1–5 scale. They do not measure the probability of an event.</p>
          </details>
        )}

      </header>

      {mode === 'todos' && (
        <div className="space-y-3">
          {/* Progress & Summary Bar */}
          <SpotlightCard tone="sage" className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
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
            <div className="mt-2 h-2 rounded-full bg-black/6 dark:bg-white/10 overflow-hidden">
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
                placeholder="Search plans"
                aria-label="Search plans"
                className="w-full min-h-[42px] pl-10 pr-4 rounded-full glass-subtle text-sm text-[#241F1C] dark:text-[#F5F0EA] placeholder:text-[#786D63] focus:outline-none focus:ring-2 focus:ring-[#3D3160]/30"
              />
            </div>

            <div className="flex gap-2">
              <select className="astro-small capitalize" aria-label="Filter by status" value={todoScope} onChange={e => setTodoScope(e.target.value as typeof todoScope)}>
                {['all','today','upcoming','overdue','done'].map(scope => <option value={scope} key={scope}>{scope === 'all' ? 'All dates' : scope}</option>)}
              </select>
              <select className="astro-small capitalize" aria-label="Filter by category" value={todoCategory} onChange={e => setTodoCategory(e.target.value as typeof todoCategory)}>
                {['all','money','career','health','remedy','personal'].map(c => <option value={c} key={c}>{c === 'all' ? 'All categories' : c}</option>)}
              </select>
            </div>
          </div>

          {/* Unified Task List with Inline Edit & Reschedule */}
          <SpotlightCard className="px-3 py-1 sm:px-5 sm:py-2">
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
                            className="flex-1 min-w-0 min-h-[38px] px-3 rounded-xl glass-subtle text-sm text-[#241F1C] dark:text-[#F5F0EA] focus:outline-none focus:ring-2 focus:ring-[#3D3160]/30"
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

      {mode === 'weekly' && (
        <section className="space-y-4">
          <DateField value={initialDate} change={selectDay} label="Selected day"/>
          <div className="flex items-center justify-between gap-1">
            <button className="astro-icon" aria-label="Previous week" onClick={() => moveWeek(-7)}><ChevronLeft size={17}/></button>
            <div className="text-center">
              <h2 className="font-semibold font-display sm:text-lg">{weeklyPlan.rangeLabel}</h2>
              {weekStart !== todayYmd && <button className="astro-meta underline" onClick={() => moveWeek(0)}>Back to today</button>}
            </div>
            <button className="astro-icon" aria-label="Next week" onClick={() => moveWeek(7)}><ChevronRight size={17}/></button>
          </div>
          {!limited && <div className="astro-card cozy-tone-lavender">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="astro-kicker">Week ahead</span>
              <h2 className="text-xl font-display font-semibold">{weeklyPlan.weekTheme}</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[weeklyPlan.goldenDay, weeklyPlan.cautionDay].map((d,i) => (
                <button key={d.dateYmd} onClick={() => onChangeDate(d.dateYmd)} className="text-left space-y-1">
                  <span className="flex gap-2 items-center text-sm font-semibold">
                    {i === 0 ? <Sparkles size={16}/> : <ShieldCheck size={16}/>}
                    {i === 0 ? 'Prioritize' : 'Review'} · {d.shortDay} {d.dayNum}
                  </span>
                  <span className="block astro-copy">{i === 0 ? d.leanInto : d.distanceFrom}</span>
                  <span className="block astro-meta">{d.reading.reason}</span>
                </button>
              ))}
            </div>
          </div>}

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {weeklyPlan.days.map(d => {
              const count = tasks.filter(t => t.dateYmd === d.dateYmd && !t.done).length;
              return (
                <button type="button" key={d.dateYmd} aria-label={d.dateYmd + ', ' + count + ' open plans'}
                  aria-pressed={selectedWeekDay === d.dateYmd} onClick={() => onChangeDate(d.dateYmd)}
                  className="astro-date glass-panel">
                  <span className="text-[11px]">{d.shortDay}</span>
                  <strong className="text-base">{d.dayNum}</strong>
                  <span className="hidden sm:block text-xs">{d.moonSignName}</span>
                  <span className={`block rounded-full size-1.5 mx-auto mt-1 ${count ? 'bg-current' : 'bg-transparent'}`}/>
                </button>
              );
            })}
          </div>
          <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] items-start">
            <article className="glass-panel astro-card">
              <div>
                <p className="astro-kicker">{day.shortDay} {day.dayNum} · {day.moonPhaseLabel}</p>
                <h3 className="font-display text-xl font-semibold mt-1">{day.reading.topic}</h3>
              </div>
              {!limited && <Scores scores={day.reading.scores} details={day.reading.scoreDetails}/>}
              {yearPlan.months.flatMap(m=>m.changes).concat(yearPlan.followingChanges).filter(e=>e.date===day.dateYmd).map(e=><p key={e.iso+e.title} className="astro-meta">{e.time} · {e.title}</p>)}
              <p className="astro-copy">{day.reading.interpretation}</p>
              <div className="space-y-1">
                <p className="text-sm font-semibold">{day.leanInto}</p>
                <p className="astro-meta">Suggested hora · {day.bestWindow}</p>
                <p className="astro-copy">Watch for {day.distanceFrom.toLowerCase()}.</p>
                <p className="astro-meta">Rahu Kaal · {day.cautionWindow}</p>
              </div>
              <Evidence reading={day.reading} open/>
              <button type="button" className="astro-small" onClick={() => onOpenTiming(day.dateYmd)}><Clock size={14}/> Hourly timing</button>
            </article>
            <div className="space-y-4">
              <article className="astro-card glass-panel">
                <h3 className="font-display text-lg font-semibold">Plans for {day.shortDay} {day.dayNum} ({selectedWeekDayTasks.length})</h3>
                {selectedWeekDayTasks.length === 0 && <p className="astro-meta">Use Add plan to schedule something for this day.</p>}
                {selectedWeekDayTasks.map(task => (
                  <div key={task.id} className="flex gap-2 items-center text-sm">
                    <button className="astro-icon" aria-label={`Mark ${task.title} ${task.done ? 'open' : 'done'}`} onClick={() => onToggleTask(task.id)}>{task.done && <Check size={15}/>}</button>
                    <span className={`flex-1 ${task.done ? 'line-through' : ''}`}>{task.title}</span>
                    <button className="astro-icon" aria-label={'Delete ' + task.title} onClick={() => onDeleteTask(task.id)}><Trash2 size={14}/></button>
                  </div>
                ))}
                {suggestion({title: day.leanInto, dateYmd: day.dateYmd, timeWindow: day.bestWindow, category: day.reading.category, why: day.reading.reason},'Daily reading')}
              </article>
              <article className="astro-card cozy-tone-sage">
                <h3 className="font-display text-lg font-semibold">Your weekly actions</h3>
                {weeklyPlan.suggestedWeeklyTodos.map(t => suggestion(t,'Weekly plan'))}
              </article>
            </div>
          </div>
        </section>
      )}

      {(mode === 'monthly' || mode === 'year') && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <YearInput label="Plan year" year={year} change={y=>onChangeDate(yearDate(initialDate,y))}/>
            {mode === 'year' && !limited && <button type="button" disabled={yearPlan.year !== year} onClick={handleAutoPlanClick} className="astro-small"><Wand2 size={14}/> Auto-plan {year}</button>}
            {mode === 'monthly' && <select className="astro-small" value={selectedMonth} aria-label="Plan month" onChange={e => changeMonth(Number(e.target.value))}>
              {yearPlan.months.map(m => <option key={m.monthIndex} value={m.monthIndex}>{m.monthName}</option>)}
            </select>}
          </div>
          {autoMsg && <p role="status" className="astro-meta">{autoMsg}</p>}
          {yearPlan.year !== year ? <p role="status" className="astro-card glass-panel">Comparing daily transits for {year}…</p> :
          mode === 'year' ? (
            <>
              <article className="astro-card cozy-tone-honey">
                <h2 className="font-display text-xl font-semibold">{yearPlan.headline}</h2>
                <p className="astro-copy">{yearPlan.overview}</p>
                {!limited && <p className="astro-meta">Auto-plan adds the first remaining suggested action in each month.</p>}
                {yearPlan.months.flatMap(m=>m.changes).filter(e=>e.kind==='period'||e.kind==='ingress' && ['Jupiter','Saturn','Rahu'].includes(e.planet)).map(e=>
                  <button key={e.iso+e.title} className="reading-choice" onClick={()=>openWeek(e.date)}>{e.date} · {e.title}<ChevronRight size={14}/></button>)}
              </article>
              <div className="grid gap-3 sm:grid-cols-2">
                {!limited && yearPlan.yearGoalsSuggested.map(q => (
                  <article key={q.quarter} className="astro-card glass-panel">
                    <p className="astro-kicker">{q.quarter} · {q.focus}</p>
                    <h3 className="font-display font-semibold text-lg">{q.title}</h3>
                    <p className="astro-copy">{q.rationale}</p>
                    <button className="astro-small" onClick={() => openMonth(q.monthIndex)}>View {yearPlan.months[q.monthIndex].monthName} <ChevronRight size={14}/></button>
                  </article>
                ))}
              </div>
              <h3 className="font-display text-lg font-semibold">All twelve months</h3>
              <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
                {yearPlan.months.map(m => (
                  <button key={m.monthIndex} onClick={() => openMonth(m.monthIndex)} className="astro-card glass-panel text-left">
                    <span className="astro-kicker">{m.monthName}</span>
                    <strong className="text-sm">{m.theme}</strong>
                    <span className="astro-meta">{m.overallTag}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <article className="astro-card cozy-tone-honey">
                <p className="astro-kicker">{activeMonth.monthName} {year} · {activeMonth.overallTag}</p>
                <h2 className="font-display text-2xl font-semibold">{activeMonth.theme}</h2>
                <p className="astro-copy">{activeMonth.solarReading}</p>
                {!limited && <Scores details={activeMonth.scoreDetails} scores={{money:activeMonth.wealthScore, career:activeMonth.careerScore, relationships:activeMonth.relationshipScore, health:activeMonth.energyScore}}/>}
                <p className="astro-meta">Averages across {activeMonth.dayCount} dates · New Moon {activeMonth.newMoonDate || '—'} · Full Moon {activeMonth.fullMoonDate || '—'}</p>
              </article>
              <div className="grid gap-4 lg:grid-cols-2 items-start">
                <article className="astro-card glass-panel">
                  <h3 className="font-display text-xl font-semibold">Three dates to plan around</h3>
                  {activeMonth.highlights.map((h,i) => (
                    <div key={h.dateYmd} className="space-y-2">
                      {suggestion(activeMonth.suggestedTasks[i], 'Monthly plan')}
                      <p className="astro-copy">{h.reading.interpretation}</p>
                      <Evidence reading={h.reading}/>
                      <button className="astro-small" onClick={()=>openWeek(h.dateYmd)}>Open week <ChevronRight size={13}/></button>
                    </div>
                  ))}
                </article>
                <div className="space-y-4">
                  {!limited && <article className="astro-card cozy-tone-sage">
                    <h3 className="font-display font-semibold text-lg">Strongest focus</h3>
                    <p className="astro-copy">{activeMonth.bestFor}</p>
                    <h3 className="font-display font-semibold text-lg">Leave room for review</h3>
                    <p className="astro-copy">{activeMonth.cautionNote}</p>
                    <Evidence reading={activeMonth.reviewDay.reading}/>
                  </article>}
                  <article className="astro-card glass-panel">
                    <h3 className="font-display font-semibold text-lg">Transit and period changes</h3>
                    {activeMonth.changes.filter(e=>e.planet!=='Moon'||e.kind==='period').map(e=><button className="reading-choice" key={e.iso+e.title} onClick={()=>openWeek(e.date)}>{e.date} · {e.time} · {e.title}<ChevronRight size={14}/></button>)}
                  </article>
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </motion.div>
  );
};

function Evidence({ reading, open = false }: { reading: ChartReading; open?: boolean }) {
  return (
    <details className="astro-meta" open={open}>
      <summary className="font-semibold text-[var(--accent)]">Why this date?</summary>
      <ol className="list-decimal pl-4 space-y-2 mt-2">{reading.evidence.map(item => <li key={item}>{item}</li>)}</ol>
    </details>
  );
}

function Scores({ scores, details }: { scores: ChartReading['scores']; details: ChartReading['scoreDetails'] }) {
  const [selected, setSelected] = useState<keyof ChartReading['scores'] | null>(null);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-1.5 text-center">
        {(['money','career','relationships','health'] as const).map((key,i) => (
          <button key={key} type="button" aria-expanded={selected === key} onClick={() => setSelected(selected === key ? null : key)}
            className={`rounded-xl py-2 cursor-pointer ${selected === key ? 'cozy-tone-lavender ring-1 ring-[var(--accent)]' : 'glass-subtle'}`}>
            <span className="block text-[11px] sm:text-xs text-[var(--text-secondary)]">{['Money','Career','Bonds','Routine'][i]}</span>
            <span className="inline-flex gap-0.5 items-center text-sm sm:text-base font-semibold tabular-nums">
              {scores[key]}<small className="font-normal">/5</small>
              <ChevronDown size={11} className={selected === key ? 'rotate-180' : undefined}/>
            </span>
          </button>
        ))}
      </div>
      {selected && <p className="astro-meta glass-subtle rounded-xl p-3">{details[selected]}</p>}
    </div>
  );
}
