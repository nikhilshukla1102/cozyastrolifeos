import React, { useState } from 'react';
import { PLANET_META } from '../astro/constants';
import type { PlanetId } from '../astro/types';

interface PlanetEmblemProps {
  planetId: PlanetId;
  size?: number;
  animated?: boolean;
  className?: string;
}

/**
 * Displays high-fidelity observatory imagery for Sun/Moon/Mars/Jupiter/Saturn
 * and bespoke animated SVG orbital emblems for Mercury/Venus/Rahu/Ketu/outer planets,
 * with a zero-broken-image CSS/SVG fallback.
 */
export const PlanetEmblem: React.FC<PlanetEmblemProps> = ({
  planetId,
  size = 64,
  animated = true,
  className = '',
}) => {
  const meta = PLANET_META[planetId];
  const [imgFailed, setImgFailed] = useState(false);

  const showImage = Boolean(meta.imagePath) && !imgFailed;

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {animated && (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-[-14%] w-[128%] h-[128%] pointer-events-none animate-orbit-slow opacity-55"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke={meta.color}
            strokeWidth="0.7"
            strokeDasharray="3 6"
          />
          <circle cx="50" cy="4" r="2.2" fill={meta.color} />
        </svg>
      )}

      {showImage ? (
        <img
          src={meta.imagePath}
          alt={`${meta.name} (${meta.sanskrit}) astronomical plate`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full rounded-full object-cover ring-1 ring-white/15 bg-[#05060A]"
        />
      ) : (
        <div
          className="w-full h-full rounded-full flex items-center justify-center ring-1 ring-[#3D325A]/20 dark:ring-white/15 shadow-inner overflow-hidden"
          style={{
            background: `radial-gradient(circle at 30% 26%, ${meta.color}88 0%, #241F33 52%, #0B0912 100%)`,
          }}
          role="img"
          aria-label={`${meta.name} (${meta.sanskrit}) orbital emblem`}
        >
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]">
            <ellipse
              cx="32"
              cy="32"
              rx="25"
              ry="9.5"
              transform="rotate(-22 32 32)"
              fill="none"
              stroke={meta.color}
              strokeWidth="1.3"
              strokeOpacity="0.82"
            />
            <circle
              cx="32"
              cy="32"
              r="14.5"
              fill={meta.color}
              fillOpacity="0.2"
              stroke={meta.color}
              strokeWidth="1.2"
              strokeOpacity="0.85"
            />
            <text
              x="32"
              y="38.5"
              textAnchor="middle"
              fill="#FFF9EE"
              fontSize="18"
              fontFamily="Georgia, serif"
            >
              {meta.symbol}
            </text>
          </svg>
        </div>
      )}
    </div>
  );
};
