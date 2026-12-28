import React from 'react';

interface CozyAstroOrbitLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom animated orbital SVG emblem for CozyAstro LifeOS.
 * Uses pure compositor-friendly transforms with subtle slanted planetary rings.
 */
export const CozyAstroOrbitLogo: React.FC<CozyAstroOrbitLogoProps> = ({
  size = 28,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <defs>
      <linearGradient id="cozy-orbit-gold" x1="4" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E4B872" />
        <stop offset="55%" stopColor="#A66C27" />
        <stop offset="100%" stopColor="#6D58A6" />
      </linearGradient>
      <radialGradient id="cozy-orbit-core" cx="42%" cy="38%" r="60%">
        <stop offset="0%" stopColor="#FFF5DE" />
        <stop offset="48%" stopColor="#E4B872" />
        <stop offset="100%" stopColor="#3D3160" />
      </radialGradient>
    </defs>

    <ellipse
      cx="20"
      cy="20"
      rx="16.5"
      ry="6.6"
      transform="rotate(-28 20 20)"
      stroke="url(#cozy-orbit-gold)"
      strokeWidth="1.6"
      strokeOpacity="0.88"
    />

    <ellipse
      cx="20"
      cy="20"
      rx="13.5"
      ry="5.2"
      transform="rotate(34 20 20)"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeOpacity="0.42"
    />

    <circle cx="20" cy="20" r="5.2" fill="url(#cozy-orbit-core)" />

    <g className="animate-orbit-slow" style={{ transformOrigin: '20px 20px' }}>
      <circle cx="34.2" cy="12.5" r="2.2" fill="#E4B872" />
      <circle cx="6.8" cy="27.2" r="1.4" fill="#9E8CE0" />
    </g>
  </svg>
);

interface CozyAstroWordmarkProps {
  variant?: 'sm' | 'lg';
  className?: string;
}

/**
 * Full brand wordmark with a glowing tilted ellipse and orbiting moons
 * continuously circling around the "CozyAstro LifeOS" typography.
 * Renders "OS" at softly lowered opacity as requested.
 */
export const CozyAstroWordmark: React.FC<CozyAstroWordmarkProps> = ({
  variant = 'sm',
  className = '',
}) => {
  const isLg = variant === 'lg';
  const idPrefix = isLg ? 'wm-lg' : 'wm-sm';

  // Exact proportions matched to full text width (C through S) so circular moons never stretch
  const vbW = isLg ? 500 : 250;
  const vbH = isLg ? 132 : 56;
  const cx = vbW / 2;
  const cy = vbH / 2;
  const rx = isLg ? 236 : 117;
  const ry = isLg ? 50 : 22;
  const tilt = isLg ? -5 : -4;
  const orbitPath = `M ${cx - rx},${cy} A ${rx},${ry} 0 1,1 ${cx + rx},${cy} A ${rx},${ry} 0 1,1 ${cx - rx},${cy}`;
  const orbitPathInner = `M ${cx - rx * 0.92},${cy} A ${rx * 0.92},${ry * 0.86} 0 1,0 ${cx + rx * 0.92},${cy} A ${rx * 0.92},${ry * 0.86} 0 1,0 ${cx - rx * 0.92},${cy}`;

  return (
    <span
      className={`relative inline-flex items-center justify-center select-none ${
        isLg ? 'px-12 py-7 sm:px-16 sm:py-9' : 'px-5 py-2'
      } ${className}`}
    >
      {/* Animated tilted elliptical orbit wrapping right around the wordmark fonts */}
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id={`${idPrefix}-stroke`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E4B872" stopOpacity="0.88" />
            <stop offset="48%" stopColor="#A66C27" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#7A62B8" stopOpacity="0.85" />
          </linearGradient>
          <filter id={`${idPrefix}-glow`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation={isLg ? '3.2' : '1.4'} result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={`rotate(${tilt} ${cx} ${cy})`}>
          <path
            id={`${idPrefix}-path-outer`}
            d={orbitPath}
            fill="none"
            stroke={`url(#${idPrefix}-stroke)`}
            strokeWidth={isLg ? 1.7 : 1.1}
            strokeDasharray={isLg ? 'none' : 'none'}
            strokeOpacity={isLg ? 0.78 : 0.62}
          />
          {isLg && (
            <path
              id={`${idPrefix}-path-inner`}
              d={orbitPathInner}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.05}
              strokeOpacity={0.18}
              strokeDasharray="4 6"
            />
          )}

          {/* Primary warm golden orb traveling smoothly around the logo text */}
          <circle
            r={isLg ? 4.8 : 2.6}
            fill="#E4B872"
            filter={`url(#${idPrefix}-glow)`}
          >
            <animateMotion
              dur={isLg ? '9.5s' : '8.5s'}
              repeatCount="indefinite"
              rotate="auto"
            >
              <mpath href={`#${idPrefix}-path-outer`} />
            </animateMotion>
          </circle>

          {/* Secondary soft violet moon traveling opposite side */}
          <circle
            r={isLg ? 3.2 : 1.9}
            fill="#8D78C9"
            opacity={isLg ? 0.9 : 0.85}
          >
            <animateMotion
              dur={isLg ? '12.5s' : '11.5s'}
              begin="-5.5s"
              repeatCount="indefinite"
            >
              <mpath href={isLg ? `#${idPrefix}-path-inner` : `#${idPrefix}-path-outer`} />
            </animateMotion>
          </circle>
        </g>
      </svg>

      {/* Wordmark Typography with softer opacity on "OS" */}
      <span
        className={`relative z-10 inline-flex items-baseline whitespace-nowrap font-display tracking-tight ${
          isLg ? 'text-[clamp(2.2rem,5.4vw,3.55rem)] leading-none' : 'text-[17px] sm:text-[19px] leading-none'
        }`}
      >
        <strong className="font-bold text-[#241F1C] dark:text-[#F5F0EA]">
          CozyAstro
        </strong>
        <span className={isLg ? 'ml-2.5 font-medium text-[#A66C27] dark:text-[#E4B872]' : 'ml-1.5 font-medium text-[#A66C27] dark:text-[#E4B872]'}>
          Life
        </span>
        <span
          className="font-normal text-[#A66C27]/45 dark:text-[#E4B872]/45"
        >
          OS
        </span>
      </span>
    </span>
  );
};
