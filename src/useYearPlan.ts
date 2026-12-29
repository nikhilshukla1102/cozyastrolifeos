import { useEffect, useState } from 'react';
import { computeYearAutoPlan } from './astro/cosmicPlannerEngine';
import type { FullChartResult } from './astro/types';
import type { YearAutoPlan } from './astro/plannerTypes';

// Keep up to three visited years per active chart. Weak keys release a
// deleted or edited profile, including cached responses and chart settings.
const plans = new WeakMap<FullChartResult, Map<number, YearAutoPlan>>();

// Shared by the planner and multi-year questions. Cancellation also terminates
// the worker, so leaving a thread cannot deliver an old profile's results.
export function loadPlan(chart:FullChartResult,year:number,signal:AbortSignal):Promise<YearAutoPlan> {
  const cache=plans.get(chart)??new Map<number,YearAutoPlan>();
  plans.set(chart,cache);
  const old=cache.get(year);
  if(old)return Promise.resolve(old);
  return new Promise((resolve,reject)=>{
    let worker:Worker|undefined;
    function stop(){worker?.terminate();signal.removeEventListener('abort',cancel)}
    function cancel(){stop();reject(new DOMException('Cancelled','AbortError'))}
    function finish(plan:YearAutoPlan) {
      stop();
      if(signal.aborted)return;
      cache.set(year,plan);
      if(cache.size>4)cache.delete(cache.keys().next().value!);
      resolve(plan);
    }
    function fallback(){
      worker?.terminate();
      if(signal.aborted)return;
      try {finish(computeYearAutoPlan(year,chart,chart.settings))}
      catch(error){stop();reject(error)}
    }
    if(signal.aborted)return cancel();
    signal.addEventListener('abort',cancel);
    try {
      worker=new Worker(new URL('./astro/planner.worker.ts',import.meta.url),{type:'module'});
      worker.onmessage=e=>finish(e.data);
      worker.onerror=fallback;
      worker.postMessage({chart,year});
    } catch {fallback()}
  });
}

export function useYearPlan(chart: FullChartResult | null, year: number) {
  const [result,setResult]=useState<{chart:FullChartResult;plan:YearAutoPlan}>();
  useEffect(()=>{
    if(!chart)return;
    const control=new AbortController();
    loadPlan(chart,year,control.signal).then(plan=>{
      if(!control.signal.aborted)setResult({chart,plan});
    }).catch(e=>{if(!control.signal.aborted)console.error(e)});
    return ()=>control.abort();
  },[chart,year]);
  return result?.chart===chart?result?.plan??null:null;
}
