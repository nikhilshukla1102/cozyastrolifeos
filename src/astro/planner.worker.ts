import { computeYearAutoPlan } from './cosmicPlannerEngine';
import type { FullChartResult } from './types';

self.onmessage = ({ data }: MessageEvent<{ chart: FullChartResult; year: number }>) => {
  self.postMessage(computeYearAutoPlan(data.year, data.chart, data.chart.settings));
};
