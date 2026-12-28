import React from 'react';
import { cn } from '../../utils/cn';
import { useReducedMotionPreference } from '../../utils/hooks';

export function Marquee({
  children,
  className = '',
  pauseOnHover = true,
  duration = '36s',
  gap = '2.5rem',
}) {
  const reduced = useReducedMotionPreference();

  if (reduced) {
    return (
      <div
        className={cn(
          'flex w-full flex-wrap items-center justify-center gap-x-8 gap-y-2 px-5',
          className
        )}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex w-full overflow-hidden select-none',
        pauseOnHover && 'marquee-track',
        className
      )}
      style={{ '--duration': duration, '--gap': gap }}
    >
      {[0, 1].map((dup) => (
        <div
          key={dup}
          aria-hidden={dup === 1}
          className="marquee-content flex shrink-0 animate-marquee items-center justify-around"
          style={{ gap, paddingRight: gap }}
        >
          {children}
        </div>
      ))}
    </div>
  );
}
