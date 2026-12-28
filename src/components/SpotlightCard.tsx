import React, { useRef, useState } from 'react';

export type CozyTone = 'default' | 'honey' | 'sage' | 'lavender' | 'rose';

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  tone?: CozyTone;
  interactive?: boolean;
  onClick?: () => void;
}

const TONE_CLASS: Record<CozyTone, string> = {
  default: 'glass-panel',
  honey: 'cozy-tone-honey',
  sage: 'cozy-tone-sage',
  lavender: 'cozy-tone-lavender',
  rose: 'cozy-tone-rose',
};

/**
 * Tactile frosted-glass card with subtle cursor-tracking luminous highlight.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  className = '',
  spotlightColor = 'rgba(228, 184, 114, 0.22)',
  tone = 'default',
  interactive,
  onClick,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, active: false });

  const isClickable = Boolean(onClick) || Boolean(interactive);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      onClick={onClick}
      className={`relative overflow-hidden rounded-[26px] ${TONE_CLASS[tone]} ${
        isClickable ? 'cozy-card-hover cursor-pointer' : ''
      } ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 68%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};
