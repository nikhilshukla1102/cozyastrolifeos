import React, { useState } from 'react';
import { ArrowRight, Check, Plus, Target, Trash2 } from 'lucide-react';
import { suggestExecutionMicroStep } from '../astro/cosmicPlannerEngine';
import type { ExecutionFriction, ExecutionGoal, PlannerTask } from '../astro/plannerTypes';
import { SpotlightCard } from './SpotlightCard';

interface ExecutionGapCardProps {
  goals: ExecutionGoal[];
  bestWindow: string;
  onAddGoal: (desire: string, friction: ExecutionFriction, category: PlannerTask['category']) => void;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onSendToTodo: (title: string, category: PlannerTask['category'], timeWindow: string) => void;
}

const FRICTIONS: ExecutionFriction[] = [
  'Overthinking',
  'Low Energy',
  'No Clear First Step',
  'Phone & Distraction',
  'Fear of Starting',
];

/**
 * Interactive Execution Gap Closer:
 * bridges the gap between what you desire and actually starting it today
 * with a concrete 10-minute micro-step matched to today's golden window.
 */
export const ExecutionGapCard: React.FC<ExecutionGapCardProps> = ({
  goals,
  bestWindow,
  onAddGoal,
  onToggleGoal,
  onDeleteGoal,
  onSendToTodo,
}) => {
  const [desire, setDesire] = useState('');
  const [friction, setFriction] = useState<ExecutionFriction>('Overthinking');
  const [category, setCategory] = useState<PlannerTask['category']>('career');
  const [showForm, setShowForm] = useState(goals.length === 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = desire.trim();
    if (!clean) return;
    onAddGoal(clean, friction, category);
    setDesire('');
    setShowForm(false);
  };

  return (
    <SpotlightCard tone="default" className="p-6 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[#544480] dark:text-[#C8B8F2]">
            <Target className="w-3.5 h-3.5" />
            Close the Execution Gap
          </div>
          <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
            Turn One Desire into a 10-Min Start
          </h2>
          <p className="text-xs sm:text-sm text-[#786D63] dark:text-[#B9AFA6]">
            Name what you keep postponing and what stops you — get a tiny first step for {bestWindow}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full glass-subtle text-xs font-medium text-[#241F1C] dark:text-[#F5F0EA] cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          {showForm ? 'Close' : 'New Goal'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass-subtle rounded-2xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={desire}
              onChange={(e) => setDesire(e.target.value)}
              placeholder="What goal have you been putting off? (e.g., Launch portfolio site)"
              className="flex-1 min-h-[44px] px-4 rounded-2xl bg-white/60 dark:bg-black/25 border border-[var(--border-hairline)] text-sm text-[#241F1C] dark:text-[#F5F0EA] placeholder:text-[#786D63] focus:outline-none focus:ring-2 focus:ring-[#3D3160]/30"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PlannerTask['category'])}
              aria-label="Goal category"
              className="min-h-[44px] px-3.5 rounded-2xl bg-white/60 dark:bg-black/25 border border-[var(--border-hairline)] text-xs text-[#241F1C] dark:text-[#F5F0EA] cursor-pointer focus:outline-none"
            >
              <option value="career">Career</option>
              <option value="money">Money</option>
              <option value="health">Body</option>
              <option value="personal">Personal</option>
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-medium text-[#534941] dark:text-[#CFC6BC]">
              What usually gets in the way?
            </p>
            <div className="flex flex-wrap gap-1.5">
              {FRICTIONS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFriction(f)}
                  className={`min-h-[34px] px-3 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    friction === f
                      ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C]'
                      : 'bg-black/5 dark:bg-white/8 text-[#534941] dark:text-[#CFC6BC]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {desire.trim().length > 2 && (
            <p className="text-xs text-[#2E5D40] dark:text-[#9ED5B2] leading-relaxed">
              Your 10-min bridge: {suggestExecutionMicroStep(desire, friction)}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-xs font-semibold cursor-pointer hover:opacity-90"
          >
            Create 10-Min Bridge
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>
      )}

      {goals.length > 0 && (
        <div className="divide-y divide-[var(--border-hairline)]">
          {goals.map((g) => (
            <div key={g.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => onToggleGoal(g.id)}
                  aria-label={`Mark ${g.desire} ${g.done ? 'active' : 'completed'}`}
                  className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    g.done
                      ? 'bg-[#2F7C67] dark:bg-[#7ED0B6] text-[#FFFDF9] dark:text-[#0E241E]'
                      : 'border border-[#241F1C]/25 dark:border-white/25 hover:border-[#3D3160]'
                  }`}
                >
                  {g.done && <Check className="w-3.5 h-3.5" />}
                </button>
                <div className="min-w-0">
                  <p className={`text-sm font-semibold ${g.done ? 'line-through text-[#786D63]' : 'text-[#241F1C] dark:text-[#F5F0EA]'}`}>
                    {g.desire}
                  </p>
                  <p className="text-[11px] font-mono text-[#786D63] dark:text-[#9E938A] mt-0.5">
                    Friction: {g.friction} · {g.category}
                  </p>
                  <p className="text-xs text-[#534941] dark:text-[#CFC6BC] mt-1 leading-relaxed">
                    First step: {g.microStep}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 pl-9 sm:pl-0">
                {!g.done && (
                  <button
                    type="button"
                    onClick={() => onSendToTodo(g.microStep, g.category, bestWindow)}
                    className="min-h-[36px] px-3.5 rounded-full glass-subtle text-[11px] font-medium text-[#3D3160] dark:text-[#E4B872] cursor-pointer hover:opacity-85 whitespace-nowrap"
                  >
                    + Move to Today
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteGoal(g.id)}
                  aria-label={`Delete goal ${g.desire}`}
                  className="p-2 text-[#786D63] hover:text-[#944644] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SpotlightCard>
  );
};
