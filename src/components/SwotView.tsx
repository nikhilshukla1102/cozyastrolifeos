import { useMemo } from 'react';
import { ArrowUpRight, Eye, Shield, Sparkles } from 'lucide-react';
import { natalTraits } from '../astro/chartGuidance';
import { computeWeeklyCosmicPlan } from '../astro/cosmicPlannerEngine';
import type { FullChartResult } from '../astro/types';
import type { PlannerTask } from '../astro/plannerTypes';
import { RASHIS } from '../astro/constants';

interface Props {
  chart: FullChartResult;
  today: string;
  tasks: PlannerTask[];
  onAdd: (title: string, category: PlannerTask['category'], time: string, date: string, source: string) => void;
}

export function SwotView({ chart, today, tasks, onAdd }: Props) {
  const traits = useMemo(() => natalTraits(chart), [chart]);
  const week = useMemo(() => computeWeeklyCosmicPlan(today, chart, chart.settings), [today, chart]);
  const moon = chart.planets.find(p => p.id === 'Moon')!;
  const sections = [
    { title: 'Strengths', icon: Sparkles, tone: 'sage', points: traits.strengths.map(t => ({
      title: t.talent[0], why: t.evidence, note: `Try this in ${t.theme.topic.toLowerCase()}. ${t.theme.reading}`,
      action: t.talent[2], date: today, time: 'Flexible', category: t.theme.category,
    })) },
    { title: 'Weaknesses', icon: Eye, tone: 'lavender', points: traits.weaknesses.map(t => ({
      title: t.talent[1], why: t.evidence, note: `In ${t.theme.topic.toLowerCase()}, watch for ${t.theme.caution.toLowerCase()}.`,
      action: t.talent[3], date: today, time: 'Flexible', category: t.theme.category,
    })) },
    ...[false,true].map(risk => {
      const day = risk ? week.cautionDay : week.goldenDay;
      const r = day.reading;
      return {
        title: risk ? 'Threats' : 'Opportunities', tone: risk ? 'rose' : 'honey', icon: risk ? Shield : ArrowUpRight,
        points: [{
          title: risk ? r.caution : r.topic, why: r.evidence,
          note: `${day.dateYmd} · ${risk ? 'A day to double-check assumptions.' : 'Your strongest day this week.'} ${r.interpretation}`,
          action: r.action, date: day.dateYmd, time: day.bestWindow, category: r.category,
        }],
      };
    }),
  ];
  return (
    <section className="space-y-4">
      <header className="space-y-2">
        <h2 className="font-display text-2xl font-semibold">Personal SWOT analysis</h2>
        <p className="astro-meta">{RASHIS[chart.ascendantSignIndex].name} rising · {moon.signName} Moon · {moon.nakshatra.name} · {week.rangeLabel}</p>
        <p className="astro-copy max-w-3xl">The first two steps compare natal planetary strength, dignity, combustion and repeated signs in D9. The next two compare the coming seven days. Treat these as prompts for reflection, not fixed traits or certain events.</p>
        {chart.profile.unknownBirthTime && <p className="astro-copy">Birth time is unknown. Houses, divisional placements and periods are approximate.</p>}
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        {sections.map(({ title, points, icon: Icon, tone }, index) => (
          <article key={title} className={`astro-card cozy-tone-${tone}`}>
            <h3 className="flex gap-2 items-center text-xl font-semibold font-display"><Icon size={19}/>{index+1}. {title}</h3>
            {points.map(point => (
              <div key={point.title} className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                <h4 className="font-semibold text-base">{point.title}</h4>
                <p className="astro-copy">{point.note}</p>
                <ol className="astro-meta list-decimal pl-4 space-y-1">{point.why.map(item => <li key={item}>{item}</li>)}</ol>
                <div className="glass-subtle rounded-2xl p-3 flex items-center gap-3 justify-between">
                  <span className="text-sm font-medium">{point.action}</span>
                  <button type="button" className="astro-small" disabled={tasks.some(t => t.dateYmd === point.date && t.title === point.action)}
                    onClick={() => onAdd(point.action, point.category, point.time, point.date, 'SWOT · ' + title)}>
                    {tasks.some(t => t.dateYmd === point.date && t.title === point.action) ? 'Planned' : '+ Plan'}
                  </button>
                </div>
              </div>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}
