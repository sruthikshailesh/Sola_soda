import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { cn } from '../../utils/cn';
import { useReducedMotionPreference } from '../../utils/hooks';

export function MagneticButton({
  children,
  className = '',
  onClick,
  strength = 0.2,
  type = 'button',
  style,
  disabled,
  ...props
}) {
  const ref = useRef(null);
  const reduced = useReducedMotionPreference();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 280, damping: 22, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 280, damping: 22, mass: 0.4 });

  const handleMouseMove = (e) => {
    if (reduced || disabled) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    x.set((e.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((e.clientY - (rect.top + rect.height / 2)) * strength);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x: reduced ? 0 : springX, y: reduced ? 0 : springY, ...style }}
      whileTap={reduced || disabled ? undefined : { scale: 0.97 }}
      className={cn(
        'relative inline-flex min-h-[44px] items-center justify-center gap-2 overflow-hidden rounded-full font-semibold transition-all duration-fast ease-sola',
        !reduced && 'shimmer-mask',
        className
      )}
      {...props}
    >
      <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
    </motion.button>
  );
}
