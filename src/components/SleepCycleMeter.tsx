import React from 'react';
import { Minus, Moon, Plus } from 'lucide-react';

interface SleepCycleMeterProps {
  hours: number;
  quality: number; // 1..5
  onChangeHours: (next: number) => void;
  onChangeQuality: (next: number) => void;
}

/**
 * Curved radial sleep cycle arc translating hours into 90-minute REM/Deep cycles
 * with an interactive quality check-in.
 */
export const SleepCycleMeter: React.FC<SleepCycleMeterProps> = ({
  hours,
  quality,
  onChangeHours,
  onChangeQuality,
}) => {
  const fullCycles = (hours / 1.5).toFixed(1).replace(/\.0$/, '');
  const minH = 3;
  const maxH = 10.5;
  const ratio = Math.max(0, Math.min(1, (hours - minH) / (maxH - minH)));

  // Semicircle path math: center (70, 74), radius 52
  const r = 52;
  const arcLen = Math.PI * r;
  const dashOffset = arcLen * (1 - ratio);

  const stageLabel =
    hours >= 7.5 && hours <= 9
      ? 'Restorative'
      : hours >= 6.5
        ? 'Light Debt'
        : hours > 9
          ? 'Deep Catch-Up'
          : 'Needs Rest';

  return (
    <div className="flex flex-col justify-between h-full gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#544480] dark:text-[#C8B8F2]">
          Sleep Cycles
        </span>
        <Moon className="w-4 h-4 text-[#544480] dark:text-[#C8B8F2]" />
      </div>

      {/* Semicircular Cycle Arc */}
      <div className="flex flex-col items-center">
        <svg width="144" height="86" viewBox="0 0 144 86" className="overflow-visible">
          <defs>
            <linearGradient id="sleep-arc-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#9B87D8" />
              <stop offset="60%" stopColor="#5D4996" />
              <stop offset="100%" stopColor="#E4B872" />
            </linearGradient>
          </defs>
          {/* Background track */}
          <path
            d="M 20 74 A 52 52 0 0 1 124 74"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Animated active arc */}
          <path
            d="M 20 74 A 52 52 0 0 1 124 74"
            fill="none"
            stroke="url(#sleep-arc-grad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={arcLen}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 400ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
          {/* 90-min cycle tick dots along the arc (5 cycles = 7.5h, 6 = 9h) */}
          {[4.5, 6, 7.5, 9].map((mark) => {
            const p = (mark - minH) / (maxH - minH);
            const theta = Math.PI - p * Math.PI;
            const cx = 72 + r * Math.cos(theta);
            const cy = 74 - r * Math.sin(theta);
            return (
              <circle
                key={mark}
                cx={cx}
                cy={cy}
                r="2.4"
                fill={hours >= mark ? '#FFFDF9' : 'rgba(93,73,150,0.45)'}
              />
            );
          })}
          <text
            x="72"
            y="64"
            textAnchor="middle"
            className="fill-[#241F1C] dark:fill-[#F5F0EA] font-mono text-[24px] font-semibold"
          >
            {hours.toFixed(1)}h
          </text>
        </svg>

        <p className="text-[11px] font-medium text-[#544480] dark:text-[#C8B8F2] -mt-1">
          {fullCycles} cycles · {stageLabel}
        </p>

        {/* Quality rating selector */}
        <div className="w-full mt-3">
          <div className="flex items-center justify-between text-[11px] text-[#786D63] dark:text-[#B9AFA6] mb-1">
            <span>Rest quality</span>
            <span className="font-mono">{quality}/5</span>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((q) => (
              <button
                key={q}
                type="button"
                aria-label={`Sleep quality ${q} out of 5`}
                onClick={() => onChangeQuality(q)}
                className={`flex-1 h-2.5 rounded-full cursor-pointer transition-colors ${
                  q <= quality
                    ? 'bg-[#3D3160] dark:bg-[#C8B8F2]'
                    : 'bg-black/10 dark:bg-white/10'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Decrease sleep hours"
          onClick={() => onChangeHours(Math.max(3, Number((hours - 0.5).toFixed(1))))}
          className="min-h-[40px] flex-1 rounded-full glass-subtle flex items-center justify-center cursor-pointer hover:opacity-80"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Increase sleep hours"
          onClick={() => onChangeHours(Math.min(12, Number((hours + 0.5).toFixed(1))))}
          className="min-h-[40px] flex-[1.5] rounded-full bg-[#3D3160] dark:bg-[#C8B8F2] text-[#FFFDF9] dark:text-[#120F1C] flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer hover:opacity-90"
        >
          <Plus className="w-3.5 h-3.5" />
          0.5h
        </button>
      </div>
    </div>
  );
};
