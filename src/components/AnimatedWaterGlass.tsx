import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Droplets, Minus, Plus } from 'lucide-react';

interface AnimatedWaterGlassProps {
  glasses: number;
  goal?: number;
  onChange: (next: number) => void;
}

/**
 * Tactile animated glass of water with dual sine-wave liquid layers,
 * rising bubbles, tick marks, and tap-to-pour spring feedback.
 */
export const AnimatedWaterGlass: React.FC<AnimatedWaterGlassProps> = ({
  glasses,
  goal = 8,
  onChange,
}) => {
  const [pulseKey, setPulseKey] = useState(0);
  const ratio = Math.max(0, Math.min(1, glasses / goal));
  const pct = Math.round(ratio * 100);

  // Inside glass coordinate space (y=18 top rim -> y=126 base)
  const glassTop = 20;
  const glassBottom = 124;
  const usableHeight = glassBottom - glassTop;
  const waterY = glassBottom - ratio * usableHeight;

  const pour = () => {
    const next = Math.min(16, glasses + 1);
    onChange(next);
    setPulseKey((k) => k + 1);
  };

  const sipBack = () => {
    onChange(Math.max(0, glasses - 1));
  };

  return (
    <div className="flex flex-col justify-between h-full gap-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-medium text-[#2E5D40] dark:text-[#9ED5B2]">
            Hydration Glass
          </span>
          <p className="text-2xl font-mono font-semibold text-[#241F1C] dark:text-[#F5F0EA] mt-0.5 leading-tight">
            {glasses}
            <span className="text-xs font-normal text-[#786D63] dark:text-[#B5C6BA]">
              {' '}
              / {goal}
            </span>
          </p>
        </div>
        <span className="text-[11px] font-mono text-[#2E5D40] dark:text-[#9ED5B2]">
          {pct}%
        </span>
      </div>

      {/* Tap-to-pour animated glass SVG */}
      <button
        type="button"
        onClick={pour}
        aria-label="Tap glass to add 1 glass of water"
        className="mx-auto relative group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356649]/50 rounded-2xl p-1"
      >
        <motion.svg
          key={pulseKey}
          initial={pulseKey > 0 ? { scale: 0.96, y: 2 } : false}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          width="110"
          height="138"
          viewBox="0 0 110 138"
          fill="none"
          className="overflow-visible"
        >
          <defs>
            <clipPath id="cozy-water-glass-clip">
              <path d="M19 16 L91 16 L82 122 C81.6 126.5 78 129 73.5 129 L36.5 129 C32 129 28.4 126.5 28 122 Z" />
            </clipPath>
            <linearGradient id="water-fill-front" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6DC7AE" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#3B9A83" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#266C5E" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="water-fill-back" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A6E6D1" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#43A78E" stopOpacity="0.6" />
            </linearGradient>
            <linearGradient id="glass-sheen" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
              <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Soft ground shadow under glass */}
          <ellipse cx="55" cy="133" rx="31" ry="4" fill="rgba(38, 66, 56, 0.14)" />

          {/* Frosted glass back body */}
          <path
            d="M17 14 L93 14 L84 123 C83.4 128 79 131 74 131 L36 131 C31 131 26.6 128 26 123 Z"
            fill="rgba(255,255,255,0.22)"
            stroke="rgba(46, 93, 64, 0.28)"
            strokeWidth="1.6"
          />

          {/* Liquid clipped inside glass */}
          <g clipPath="url(#cozy-water-glass-clip)">
            {glasses > 0 && (
              <motion.g
                animate={{ y: waterY }}
                transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              >
                {/* Slow background wave */}
                <g className="animate-water-wave-slow">
                  <path
                    d="M0 4 Q27.5 -4 55 4 T110 4 T165 4 T220 4 V130 H0 Z"
                    fill="url(#water-fill-back)"
                  />
                </g>

                {/* Primary animated foreground wave */}
                <g className="animate-water-wave">
                  <path
                    d="M0 6 Q27.5 14 55 6 T110 6 T165 6 T220 6 V130 H0 Z"
                    fill="url(#water-fill-front)"
                  />
                </g>

                {/* Tiny rising bubbles */}
                <circle
                  cx="38"
                  cy="44"
                  r="2.2"
                  fill="rgba(255,255,255,0.72)"
                  className="animate-bubble"
                  style={{ animationDelay: '0s' }}
                />
                <circle
                  cx="62"
                  cy="56"
                  r="1.7"
                  fill="rgba(255,255,255,0.65)"
                  className="animate-bubble"
                  style={{ animationDelay: '1.1s' }}
                />
                <circle
                  cx="50"
                  cy="68"
                  r="2.5"
                  fill="rgba(255,255,255,0.55)"
                  className="animate-bubble"
                  style={{ animationDelay: '2.2s' }}
                />
              </motion.g>
            )}
          </g>

          {/* Subtle frosted glass measurement tick marks */}
          {[0.25, 0.5, 0.75].map((mark) => {
            const my = glassBottom - mark * usableHeight;
            return (
              <line
                key={mark}
                x1="76"
                x2="83"
                y1={my}
                y2={my}
                stroke="rgba(46, 93, 64, 0.35)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            );
          })}

          {/* Glossy vertical specular glass highlight */}
          <path
            d="M27 22 L33 119"
            stroke="url(#glass-sheen)"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Top elliptical glass rim */}
          <ellipse
            cx="55"
            cy="14"
            rx="38"
            ry="4.2"
            fill="rgba(255,255,255,0.28)"
            stroke="rgba(46, 93, 64, 0.3)"
            strokeWidth="1.4"
          />

          {/* Centered gentle hint on empty state */}
          {glasses === 0 && (
            <text
              x="55"
              y="82"
              textAnchor="middle"
              className="fill-[#2E5D40]/60 dark:fill-[#9ED5B2]/70 text-[10px] font-medium"
            >
              Tap to pour
            </text>
          )}
        </motion.svg>
      </button>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Remove water glass"
          onClick={sipBack}
          className="min-h-[40px] flex-1 rounded-full glass-subtle flex items-center justify-center cursor-pointer hover:opacity-80 text-[#241F1C] dark:text-[#F5F0EA]"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Add water glass"
          onClick={pour}
          className="min-h-[40px] flex-[1.5] rounded-full bg-[#2F7C67] dark:bg-[#7ED0B6] text-[#FFFDF9] dark:text-[#0E241E] flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer hover:opacity-90"
        >
          <Droplets className="w-3.5 h-3.5" />
          <Plus className="w-3.5 h-3.5" />
          Glass
        </button>
      </div>
    </div>
  );
};
