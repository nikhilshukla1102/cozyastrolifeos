import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarCheck2,
  Check,
  Moon,
  Plus,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { MonthPlan, PlannerTask, YearAutoPlan } from '../astro/plannerTypes';
import { SpotlightCard } from './SpotlightCard';

interface YearAutoPlannerViewProps {
  yearPlan: YearAutoPlan;
  year: number;
  onChangeYear: (y: number) => void;
  tasks: PlannerTask[];
  onAddTask: (title: string, category: PlannerTask['category'], timeWindow: string, dateYmd: string, source: string) => void;
  onAutoPopulateYear: (plan: YearAutoPlan) => number;
}

const YEAR_OPTIONS = [2025, 2026, 2027, 2028, 2029, 2030];

export const YearAutoPlannerView: React.FC<YearAutoPlannerViewProps> = ({
  yearPlan,
  year,
  onChangeYear,
  tasks,
  onAddTask,
  onAutoPopulateYear,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number>(
    yearPlan.wealthPeakMonths[0] ?? 0
  );
  const [autoMsg, setAutoMsg] = useState<string | null>(null);

  const activeMonth: MonthPlan = yearPlan.months[selectedMonth] || yearPlan.months[0];

  const handleAutoPlanClick = () => {
    const added = onAutoPopulateYear(yearPlan);
    setAutoMsg(
      added > 0
        ? `Added ${added} aligned ${year} actions across your Golden Months.`
        : `All ${year} Golden Month actions are already in your plan.`
    );
    window.setTimeout(() => setAutoMsg(null), 5000);
  };

  const monthTaskCount = (mIdx: number) => {
    const prefix = `${year}-${String(mIdx + 1).padStart(2, '0')}`;
    return tasks.filter((t) => t.dateYmd.startsWith(prefix)).length;
  };

  return (
    <motion.div
      key={`year-planner-${year}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* Hero Banner */}
      <SpotlightCard tone="lavender" className="p-7 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-medium text-[#544480] dark:text-[#C8B8F2]">
              Dream Auto-Planner · Real Annual Transits & Moon Cycles
            </p>
            <h1 className="text-3xl sm:text-4xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              {yearPlan.headline}
            </h1>
            <p className="text-sm text-[#534941] dark:text-[#CFC6BC] leading-relaxed">
              {yearPlan.overview}
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
            <div className="flex items-center gap-1 p-1 rounded-full glass-subtle">
              {YEAR_OPTIONS.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => onChangeYear(y)}
                  className={`px-3 py-1.5 rounded-full text-xs font-mono cursor-pointer transition-colors ${
                    year === y
                      ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] font-semibold'
                      : 'text-[#534941] dark:text-[#CFC6BC]'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleAutoPlanClick}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-sm font-medium hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Wand2 className="w-4 h-4" />
              Auto-Plan My {year}
            </button>
            {autoMsg && (
              <p className="text-xs font-medium text-[#2E5D40] dark:text-[#9ED5B2] flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                {autoMsg}
              </p>
            )}
          </div>
        </div>
      </SpotlightCard>

      {/* Quarterly Roadmap */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {yearPlan.yearGoalsSuggested.map((q) => (
          <SpotlightCard key={q.quarter} className="p-5 space-y-2">
            <p className="text-xs font-mono font-semibold text-[#A66C27] dark:text-[#E4B872]">
              {q.quarter} {year} · {q.focus}
            </p>
            <h2 className="text-lg font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              {q.title}
            </h2>
            <p className="text-xs text-[#534941] dark:text-[#CFC6BC] leading-relaxed">
              {q.rationale}
            </p>
          </SpotlightCard>
        ))}
      </section>

      {/* 12-Month Golden Heatmap Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              All 12 Months of {year}
            </h2>
            <p className="text-sm text-[#786D63] dark:text-[#9E938A]">
              Tap any month to view real transits, lunar milestones, and one-click action tasks.
            </p>
          </div>
          <span className="text-xs font-mono text-[#786D63] dark:text-[#9E938A]">
            {yearPlan.goldenMonths.length} Golden Months · Peak Wealth:{' '}
            {yearPlan.wealthPeakMonths.map((i) => yearPlan.months[i].shortName).join(', ')}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {yearPlan.months.map((mo) => {
            const active = selectedMonth === mo.monthIndex;
            const addedCount = monthTaskCount(mo.monthIndex);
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
                className={`p-4 space-y-2.5 transition-all ${
                  active ? 'ring-2 ring-[#3D3160] dark:ring-[#E4B872]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-1">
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
                <div className="flex items-center justify-between text-[11px] font-mono text-[#786D63] dark:text-[#B9AFA6]">
                  <span>{mo.overallTag}</span>
                  {addedCount > 0 && <span>{addedCount} planned</span>}
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      {/* Active Month Detail & Action Tasks */}
      <SpotlightCard className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#A66C27] dark:text-[#E4B872]">
              {activeMonth.overallTag} · {activeMonth.activeMaha} / {activeMonth.activeAntar} Chapter
            </p>
            <h2 className="text-3xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              {activeMonth.monthName} {year} — {activeMonth.theme}
            </h2>
            <p className="text-sm text-[#534941] dark:text-[#CFC6BC]">
              Best for: {activeMonth.bestFor}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-4 shrink-0 font-mono text-xs text-center">
            {[
              { k: 'Wealth', v: activeMonth.wealthScore },
              { k: 'Career', v: activeMonth.careerScore },
              { k: 'Love', v: activeMonth.relationshipScore },
              { k: 'Energy', v: activeMonth.energyScore },
            ].map((s) => (
              <div key={s.k} className="glass-subtle rounded-2xl px-3 py-2">
                <p className="text-[10px] text-[#786D63] dark:text-[#9E938A]">{s.k}</p>
                <p className="text-lg font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{s.v}/5</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sky Details */}
          <div className="lg:col-span-5 space-y-3 text-sm text-[#534941] dark:text-[#CFC6BC]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#241F1C] dark:text-[#F5F0EA]">
              <Moon className="w-4 h-4 text-[#544480] dark:text-[#C8B8F2]" />
              Planetary Snapshot (mid-{activeMonth.shortName})
            </div>
            <p className="font-mono text-xs leading-relaxed">
              Jupiter in H{activeMonth.jupiterHouse} · Saturn in H{activeMonth.saturnHouse} · Sun in H{activeMonth.sunHouse} · Mars in H{activeMonth.marsHouse}
            </p>
            <p className="font-mono text-xs">
              New Moon: {activeMonth.newMoonDate || 'Adjacent month'} · Full Moon: {activeMonth.fullMoonDate || 'Adjacent month'}
            </p>
            <p className="text-xs leading-relaxed glass-subtle rounded-2xl p-3.5">
              Caution: {activeMonth.cautionNote}
            </p>
          </div>

          {/* Suggested Actions */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#241F1C] dark:text-[#F5F0EA]">
              <Sparkles className="w-4 h-4 text-[#A66C27] dark:text-[#E4B872]" />
              Suggested Actions for {activeMonth.monthName}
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
                      <p className="text-sm font-medium text-[#241F1C] dark:text-[#F5F0EA]">
                        {st.title}
                      </p>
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
                          `${activeMonth.shortName} ${year} Focus`,
                          targetDate,
                          `${year} Auto-Plan`
                        )
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 whitespace-nowrap ${
                        exists
                          ? 'bg-[#356649]/15 text-[#2E5D40] dark:text-[#9ED5B2]'
                          : 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] cursor-pointer hover:opacity-90'
                      }`}
                    >
                      {exists ? <CalendarCheck2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      {exists ? 'Planned' : 'Add to Plan'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </SpotlightCard>
    </motion.div>
  );
};
