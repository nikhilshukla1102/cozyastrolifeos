import React from 'react';
import type { ActionEnergySummary } from '../astro/plannerTypes';

interface EnergyReadinessRingProps {
  energy: ActionEnergySummary;
  size?: number;
}

/**
 * Transparent Action Energy Score ring (0–100) inspired by timingastrology.com,
 * showing both your physical recovery half and sky timing half cleanly.
 */
export const EnergyReadinessRing: React.FC<EnergyReadinessRingProps> = ({
  energy,
  size = 116,
}) => {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - energy.score / 100);

  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <defs>
            <linearGradient id="lifeos-energy-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E4B872" />
              <stop offset="52%" stopColor="#7A62B8" />
              <stop offset="100%" stopColor="#3B9A83" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.11"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="url(#lifeos-energy-ring)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 520ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-mono font-semibold text-[#241F1C] dark:text-[#F5F0EA] leading-none">
            {energy.score}
          </span>
          <span className="text-[9px] font-medium text-[#786D63] dark:text-[#B9AFA6] mt-1">
            {energy.chartOnly ? 'Sky only' : energy.label}
          </span>
        </div>
      </div>

      <div className="space-y-1.5 min-w-0">
        <p className="text-xs font-medium text-[#3D3160] dark:text-[#C8B8F2]">
          {energy.chartOnly ? 'Chart score' : 'Action Energy Score'}
        </p>
        <p className="text-xs text-[#534941] dark:text-[#CFC6BC] leading-relaxed">
          {energy.headlineAdvice}
        </p>
        <p className="text-[11px] font-mono text-[#786D63] dark:text-[#9E938A]">
          {energy.chartOnly ? `Sky ${energy.score}/100` : `Body ${energy.bodyContribution}/50 · Sky ${energy.skyContribution}/50`}
        </p>
      </div>
    </div>
  );
};
