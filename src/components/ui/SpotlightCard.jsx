import React, { useRef } from 'react';
import { cn } from '../../utils/cn';

/**
 * Aceternity UI inspired Bento Spotlight Card with cursor-following radial glow.
 */
export function SpotlightCard({ children, className = '', spotlightColor }) {
  const ref = useRef(null);

  const handleMouseMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      style={spotlightColor ? { '--spotlight-color': spotlightColor } : undefined}
      className={cn(
        'spotlight-card glass-card rounded-3xl transition-transform duration-300 hover:border-white/20',
        className
      )}
    >
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
}
