import { useEffect, useState } from 'react';
import { computeYearAutoPlan } from './astro/cosmicPlannerEngine';
import type { FullChartResult } from './astro/types';
import type { YearAutoPlan } from './astro/plannerTypes';

// Keep up to three visited years per active chart. Weak keys release a
// deleted or edited profile, including cached responses and chart settings.
const plans = new WeakMap<FullChartResult, Map<number, YearAutoPlan>>();
// Computing every date is expensive on a phone. Keep the current planner mounted
// while changing years, but never serve an earlier profile's results.
export function useYearPlan(chart: FullChartResult | null, year: number) {
  const [result, setResult] = useState<{ chart: FullChartResult; plan: YearAutoPlan }>();
  useEffect(() => {
    if (!chart) return;
    const cache=plans.get(chart) ?? new Map<number, YearAutoPlan>();
    plans.set(chart,cache);
    const hit=cache.get(year);
    if(hit){setResult({chart,plan:hit});return;}
    let disposed=false;
    const finish = (plan: YearAutoPlan) => {
      if(disposed)return;
      cache.set(year,plan);
      if(cache.size>3)cache.delete(cache.keys().next().value!);
      setResult({chart,plan});
    };
    const fallback = () => finish(computeYearAutoPlan(year, chart, chart.settings));
    let worker: Worker | undefined;
    try {
      worker = new Worker(new URL('./astro/planner.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = event => { finish(event.data); worker?.terminate(); };
      worker.onerror = () => { worker?.terminate(); fallback(); };
      worker.postMessage({ chart, year });
    } catch { worker?.terminate(); fallback(); }
    return () => { disposed=true; worker?.terminate(); };
  }, [chart, year]);
  return result && result.chart === chart ? result.plan : null;
}
