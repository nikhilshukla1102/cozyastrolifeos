import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Moon,
  Plus,
} from 'lucide-react';
import { computeDayCosmicSchedule } from '../astro/cosmicPlannerEngine';
import type { CosmicGoal, PlannerTask } from '../astro/plannerTypes';
import type { CalculationSettings, FullChartResult } from '../astro/types';
import { SpotlightCard } from './SpotlightCard';
import { PlanetEmblem } from './PlanetEmblem';

interface CosmicScheduleViewProps {
  chart: FullChartResult;
  settings: CalculationSettings;
  selectedDate: string;
  onChangeDate: (ymd: string) => void;
  goal: CosmicGoal;
  onChangeGoal: (g: CosmicGoal) => void;
  onScheduleTask: (title: string, category: PlannerTask['category'], timeWindow: string, dateYmd: string, source: string) => void;
}

const GOALS: Array<{ id: CosmicGoal; label: string }> = [
  { id: 'money', label: 'Money & Deals' },
  { id: 'career', label: 'Career Launch' },
  { id: 'focus', label: 'Deep Focus' },
  { id: 'relationships', label: 'Relationships' },
  { id: 'health', label: 'Health & Rest' },
];

export const CosmicScheduleView: React.FC<CosmicScheduleViewProps> = ({
  chart,
  settings,
  selectedDate,
  onChangeDate,
  goal,
  onChangeGoal,
  onScheduleTask,
}) => {
  const schedule = useMemo(
    () => computeDayCosmicSchedule(selectedDate, chart, settings, goal),
    [selectedDate, chart, settings, goal]
  );

  const taskCatFromGoal = (g: CosmicGoal): PlannerTask['category'] =>
    g === 'money' ? 'money' : g === 'career' ? 'career' : g === 'health' ? 'health' : 'personal';

  return (
    <motion.div
      key="cosmic-schedule"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* Header + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <p className="text-xs font-medium text-[#A66C27] dark:text-[#E4B872]">
            Daily Timing · Do vs. Avoid Windows
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA] mt-1">
            Simple Hourly Timing for Your Day
          </h1>
          <p className="text-sm text-[#534941] dark:text-[#CFC6BC] mt-1 max-w-2xl">
            Pick one goal to see the calmest hours to act — and the low-clarity hours to step back, review, or rest.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && onChangeDate(e.target.value)}
            aria-label="Choose schedule date"
            className="px-4 py-2 rounded-full glass-panel text-xs font-mono text-[#241F1C] dark:text-[#F5F0EA] focus:outline-none cursor-pointer"
          />
        </div>
      </div>

      {/* Goal Electional Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#786D63] dark:text-[#9E938A] mr-1">Optimize hours for:</span>
        {GOALS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => onChangeGoal(g.id)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              goal === g.id
                ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C]'
                : 'glass-panel text-[#534941] dark:text-[#CFC6BC] hover:opacity-85'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {/* Moon Flow & Daily Briefing */}
      <SpotlightCard tone={schedule.isMoonSandhi ? 'rose' : 'lavender'} className="p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-medium text-[#544480] dark:text-[#C8B8F2]">
              <Moon className="w-4 h-4" />
              {schedule.moonPhaseLabel} · {schedule.paksha}
            </div>
            <h2 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              {schedule.dayTone}
            </h2>
            <p className="text-sm text-[#534941] dark:text-[#CFC6BC] leading-relaxed">
              {schedule.daySummary}
            </p>
            {schedule.retrogradePlanets.length > 0 && (
              <p className="text-xs font-mono text-[#786D63] dark:text-[#B9AFA6]">
                Retrograde sky today: {schedule.retrogradePlanets.join(', ')} — double-check agreements.
              </p>
            )}
          </div>
          <div className="flex items-center gap-6 shrink-0 font-mono text-xs text-[#534941] dark:text-[#CFC6BC]">
            <div>
              <p className="text-[#786D63] dark:text-[#9E938A]">Wealth</p>
              <p className="text-2xl font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{schedule.wealthRating}/5</p>
            </div>
            <div>
              <p className="text-[#786D63] dark:text-[#9E938A]">Focus</p>
              <p className="text-2xl font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{schedule.focusRating}/5</p>
            </div>
            <div>
              <p className="text-[#786D63] dark:text-[#9E938A]">Next Sign</p>
              <p className="text-2xl font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{schedule.moonNextSignAtDeg}°</p>
            </div>
          </div>
        </div>
      </SpotlightCard>

      {/* Golden Windows vs Caution / Rest Windows */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SpotlightCard tone="sage" className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#2E5D40] dark:text-[#9ED5B2]" />
            <h2 className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              Golden Windows to Act
            </h2>
          </div>

          <div className="space-y-3">
            {schedule.goldenWindows.map((w) => (
              <div
                key={w.label}
                className="glass-subtle rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <PlanetEmblem planetId={w.planet} size={36} animated={false} />
                  <div>
                    <p className="text-sm font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{w.label}</p>
                    <p className="text-xs font-mono text-[#2E5D40] dark:text-[#9ED5B2] mt-0.5">{w.timeRange}</p>
                    <p className="text-xs text-[#534941] dark:text-[#CFC6BC] mt-1">{w.reason}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onScheduleTask(
                      `Focused ${goal} session`,
                      taskCatFromGoal(goal),
                      w.timeRange,
                      selectedDate,
                      w.label
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#356649] dark:bg-[#8ECBA4] text-[#FFFDF9] dark:text-[#102018] text-xs font-medium shrink-0 cursor-pointer hover:opacity-90 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Book Slot
                </button>
              </div>
            ))}
          </div>
        </SpotlightCard>

        <SpotlightCard tone="honey" className="lg:col-span-5 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#8C5618] dark:text-[#E4B872]" />
              <h2 className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                Pause, Review & Rest Windows
              </h2>
            </div>

            <div className="space-y-3">
              {schedule.cautionWindows.map((c) => (
                <div key={c.label} className="glass-subtle rounded-2xl p-4 space-y-1">
                  <p className="text-sm font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{c.label}</p>
                  <p className="text-xs font-mono text-[#8C5618] dark:text-[#E4B872]">{c.timeRange}</p>
                  <p className="text-xs text-[#534941] dark:text-[#CFC6BC]">{c.reason}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-[#786D63] dark:text-[#CFC6BC] pt-3 border-t border-[var(--border-hairline)]">
            Sunrise {schedule.sunriseLocal} · Sunset {schedule.sunsetLocal} · Tithi {schedule.tithiName} · Nakshatra {schedule.nakshatraName}
          </p>
        </SpotlightCard>
      </div>

      {/* 12-Hour Planetary Hora Timeline */}
      <SpotlightCard className="p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#3D3160] dark:text-[#C8B8F2]" />
            <h2 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              Daytime Planetary Hora Schedule
            </h2>
          </div>
          <span className="text-xs text-[#786D63] dark:text-[#9E938A]">
            Click Book on any hour to add it to your task list
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {schedule.horas.map((h) => (
            <div
              key={h.index}
              className={`rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                h.isGoldenForGoal
                  ? 'cozy-tone-sage'
                  : h.isCaution
                    ? 'cozy-tone-rose'
                    : 'glass-subtle'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <PlanetEmblem planetId={h.planet} size={32} animated={false} />
                  <div>
                    <p className="text-sm font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                      Hora {h.index} · {h.planet}
                    </p>
                    <p className="text-[11px] font-mono text-[#786D63] dark:text-[#CFC6BC] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {h.timeRange}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-[#534941] dark:text-[#CFC6BC]">
                  {h.qualityLabel}
                </span>
              </div>

              <p className="text-xs text-[#534941] dark:text-[#CFC6BC] leading-relaxed">
                {h.bestFor}
              </p>

              <button
                type="button"
                onClick={() =>
                  onScheduleTask(
                    `${h.planet} Hora focus (${goal})`,
                    taskCatFromGoal(goal),
                    h.timeRange,
                    selectedDate,
                    `Hora ${h.index}`
                  )
                }
                className="self-start px-3 py-1 rounded-full glass-strong text-[11px] font-medium text-[#241F1C] dark:text-[#F5F0EA] cursor-pointer hover:opacity-85"
              >
                + Book Hora
              </button>
            </div>
          ))}
        </div>
      </SpotlightCard>
    </motion.div>
  );
};
