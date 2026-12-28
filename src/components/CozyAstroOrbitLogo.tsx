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

    {/* Outer tilted ellipse orbit */}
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

    {/* Counter-tilted inner subtle orbit */}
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

    {/* Central glowing planet core */}
    <circle cx="20" cy="20" r="5.2" fill="url(#cozy-orbit-core)" />

    {/* Orbiting tiny moon dots */}
    <g className="animate-orbit-slow" style={{ transformOrigin: '20px 20px' }}>
      <circle cx="34.2" cy="12.5" r="2.2" fill="#E4B872" />
      <circle cx="6.8" cy="27.2" r="1.4" fill="#9E8CE0" />
    </g>
  </svg>
);
