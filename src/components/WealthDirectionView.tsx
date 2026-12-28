import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { CareerModeId, PlannerTask, WealthDirectionReport } from '../astro/plannerTypes';
import { SpotlightCard } from './SpotlightCard';
import { PlanetEmblem } from './PlanetEmblem';

interface WealthDirectionViewProps {
  wealth: WealthDirectionReport;
  year: number;
  todayYmd: string;
  onAddTask: (
    title: string,
    category: PlannerTask['category'],
    timeWindow: string,
    dateYmd: string,
    source: string
  ) => void;
  onOpenYearPlanner: () => void;
  onOpenMyCharts: () => void;
}

const MODE_ICON: Record<CareerModeId, React.ReactNode> = {
  job: <Building2 className="w-4 h-4" />,
  business: <TrendingUp className="w-4 h-4" />,
  profession: <Briefcase className="w-4 h-4" />,
};

export const WealthDirectionView: React.FC<WealthDirectionViewProps> = ({
  wealth,
  year,
  todayYmd,
  onAddTask,
  onOpenYearPlanner,
  onOpenMyCharts,
}) => {
  const [showProof, setShowProof] = useState(false);
  const verdict = wealth.careerVerdict;
  const winner = verdict.modes[0];

  return (
    <motion.div
      key="career-wealth-verdict"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      {/* 1. DECISIVE #1 VERDICT HERO (Job vs Business vs Profession) */}
      <SpotlightCard tone="honey" className="p-6 sm:p-9 space-y-7">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#8C5618] dark:text-[#E4B872]">
              {MODE_ICON[verdict.winningMode]}
              <span>Career & Wealth Verdict · {verdict.marginNote}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA] leading-tight">
              {verdict.winningHeadline}
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#534941] dark:text-[#CFC6BC]">
              Best field for you: <strong className="text-[#241F1C] dark:text-[#F5F0EA]">{verdict.bestField}</strong>. {wealth.d2Summary}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() =>
                  onAddTask(
                    verdict.first30DayMove,
                    'career',
                    `${wealth.moneyDayOfWeek} Power Window`,
                    todayYmd,
                    `${winner.shortLabel} Launch`
                  )
                }
                className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold cursor-pointer hover:opacity-90 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add 30-Day Move to Planner
              </button>
              <button
                type="button"
                onClick={onOpenMyCharts}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-full glass-subtle text-[#241F1C] dark:text-[#F5F0EA] text-xs font-medium cursor-pointer hover:opacity-85 whitespace-nowrap"
              >
                My Charts (D1 & D10) →
              </button>
            </div>
          </div>

          <div className="glass-strong rounded-3xl p-5 flex items-center gap-4 shrink-0">
            <PlanetEmblem planetId={wealth.strongestMoneyPlanet} size={58} animated />
            <div>
              <p className="text-[11px] font-mono text-[#8C5618] dark:text-[#E4B872]">
                Career Power Ally
              </p>
              <p className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                {wealth.strongestMoneyPlanet}
              </p>
              <p className="text-xs text-[#786D63] dark:text-[#CFC6BC]">
                Power day: {wealth.moneyDayOfWeek}
              </p>
              <p className="text-[11px] font-mono text-[#786D63] dark:text-[#B9AFA6] mt-0.5">
                AmK: {verdict.amatyakaraka} · D10 {verdict.d10LagnaSign}
              </p>
            </div>
          </div>
        </div>

        {/* Clean Job vs. Business vs. Profession Score Bars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 border-t border-[var(--border-hairline)]">
          {verdict.modes.map((m, i) => {
            const isTop = i === 0;
            return (
              <div
                key={m.id}
                className={`rounded-2xl p-4 space-y-2 ${
                  isTop ? 'glass-strong ring-1 ring-[#A66C27]/40 dark:ring-[#E4B872]/50' : 'glass-subtle'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                    {MODE_ICON[m.id]}
                    {m.shortLabel}
                    {isTop && (
                      <span className="text-[10px] font-mono text-[#2E5D40] dark:text-[#9ED5B2]">
                        · #1 Best
                      </span>
                    )}
                  </span>
                  <span className="text-lg font-mono font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                    {m.score}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isTop
                        ? 'bg-gradient-to-r from-[#A66C27] to-[#2F7C67]'
                        : 'bg-[#786D63]/45 dark:bg-white/25'
                    }`}
                    style={{ width: `${m.score}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#786D63] dark:text-[#B9AFA6] leading-snug">
                  {m.summary}
                </p>
              </div>
            );
          })}
        </div>
      </SpotlightCard>

      {/* 2. FOCUSED ACTION GUIDE: ONE Path In — Honest Pitfalls Out */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <SpotlightCard tone="sage" className="lg:col-span-7 p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2E5D40] dark:text-[#9ED5B2]">
            <ShieldCheck className="w-4 h-4" />
            Best Moves for {winner.label}
          </div>
          <ul className="space-y-2.5 text-sm text-[#241F1C] dark:text-[#F5F0EA] leading-relaxed">
            {verdict.bestRoles.map((role) => (
              <li key={role} className="flex items-start gap-2.5">
                <Compass className="w-4 h-4 mt-0.5 text-[#2E5D40] dark:text-[#9ED5B2] shrink-0" />
                <span>{role}</span>
              </li>
            ))}
          </ul>

          <div className="glass-subtle rounded-2xl p-4 mt-2 space-y-1">
            <p className="text-[11px] font-mono font-semibold text-[#2E5D40] dark:text-[#9ED5B2]">
              Your Next 30-Day Step
            </p>
            <p className="text-sm text-[#241F1C] dark:text-[#F5F0EA] leading-relaxed">
              {verdict.first30DayMove}
            </p>
          </div>
        </SpotlightCard>

        <SpotlightCard tone="rose" className="lg:col-span-5 p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8C4140] dark:text-[#E5A09E]">
            <AlertTriangle className="w-4 h-4" />
            Avoid in Your Career
          </div>
          <ul className="space-y-2.5 text-sm text-[#241F1C] dark:text-[#F5F0EA] leading-relaxed">
            {verdict.avoidInCareer.map((av) => (
              <li key={av} className="flex items-start gap-2">
                <span className="text-[#8C4140] dark:text-[#E5A09E] font-bold">·</span>
                <span>{av}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-[#786D63] dark:text-[#B9AFA6] pt-2 border-t border-[var(--border-hairline)]">
            A clear “no” saves years of wasted switching. Always pair chart direction with real market demand and skills.
          </p>
        </SpotlightCard>
      </div>

      {/* 3. Expandable Calculation Proof (keeps screen clean & unconfusing!) */}
      <SpotlightCard className="p-5 sm:p-6">
        <button
          type="button"
          onClick={() => setShowProof((v) => !v)}
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div>
            <h2 className="text-lg font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              Why {winner.shortLabel} Ranked #1 (Calculation Breakdown)
            </h2>
            <p className="text-xs text-[#786D63] dark:text-[#9E938A]">
              Inspect Sarvashtakavarga bindus, Shadbala strength, Amatyakaraka, and runner-up note.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3D3160] dark:text-[#E4B872] shrink-0">
            {showProof ? 'Hide' : 'Show Proof'}
            {showProof ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showProof && (
          <div className="mt-5 pt-5 border-t border-[var(--border-hairline)] space-y-4">
            <ul className="space-y-2 text-sm text-[#534941] dark:text-[#CFC6BC] leading-relaxed">
              {verdict.whyThisWins.map((reason) => (
                <li key={reason}>· {reason}</li>
              ))}
            </ul>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono text-[#534941] dark:text-[#CFC6BC]">
              <div className="glass-subtle rounded-2xl p-3.5">
                <p className="text-[#8C5618] dark:text-[#E4B872] font-semibold">2nd · Cashflow</p>
                <p className="mt-1">{wealth.house2Summary}</p>
              </div>
              <div className="glass-subtle rounded-2xl p-3.5">
                <p className="text-[#8C5618] dark:text-[#E4B872] font-semibold">10th · Authority</p>
                <p className="mt-1">{wealth.house10Summary}</p>
              </div>
              <div className="glass-subtle rounded-2xl p-3.5">
                <p className="text-[#8C5618] dark:text-[#E4B872] font-semibold">11th · Gains</p>
                <p className="mt-1">{wealth.house11Summary}</p>
              </div>
            </div>
          </div>
        )}
      </SpotlightCard>

      {/* 4. Peak Money Months + Weekly Money Habits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SpotlightCard tone="sage" className="lg:col-span-6 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#2E5D40] dark:text-[#9ED5B2]" />
              <h2 className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                Peak {year} Money Windows
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenYearPlanner}
              className="text-xs font-medium text-[#2E5D40] dark:text-[#9ED5B2] hover:underline cursor-pointer"
            >
              Full {year} Plan →
            </button>
          </div>
          <div className="space-y-3">
            {wealth.topWealthMonths.map((wm) => (
              <div key={wm.monthName} className="glass-subtle rounded-2xl p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                    {wm.monthName} {wm.year}
                  </p>
                  <span className="text-xs font-mono text-[#2E5D40] dark:text-[#9ED5B2]">
                    Wealth {wm.score}/5
                  </span>
                </div>
                <p className="text-xs text-[#534941] dark:text-[#CFC6BC]">{wm.reason}</p>
              </div>
            ))}
          </div>
        </SpotlightCard>

        <SpotlightCard className="lg:col-span-6 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#A66C27] dark:text-[#E4B872]" />
            <h2 className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
              Simple Wealth Habits
            </h2>
          </div>
          <div className="space-y-2.5">
            {wealth.wealthRituals.map((wr) => (
              <div key={wr.title} className="glass-subtle rounded-2xl p-3.5 flex items-start gap-3">
                <PlanetEmblem planetId={wr.planet} size={30} animated={false} />
                <div>
                  <p className="text-xs font-semibold text-[#241F1C] dark:text-[#F5F0EA]">{wr.title}</p>
                  <p className="text-[11px] text-[#786D63] dark:text-[#B9AFA6] mt-0.5">
                    {wr.frequency} · {wr.why}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SpotlightCard>
      </div>
    </motion.div>
  );
};
