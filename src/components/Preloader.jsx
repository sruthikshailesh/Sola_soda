import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReducedMotionPreference } from '../utils/hooks';

/**
 * Readiness-driven preloader capped at ~1.3s so deep links and LCP stay fast.
 * Skips immediately when prefers-reduced-motion is active.
 */
export function Preloader({ onComplete }) {
  const reduced = useReducedMotionPreference();
  const [done, setDone] = useState(reduced);
  const [readyLabel, setReadyLabel] = useState('Chilling cans');

  useEffect(() => {
    if (reduced) {
      onComplete?.();
      return;
    }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      setDone(true);
      onComplete?.();
    };

    const fontsTask =
      document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const minTimer = new Promise((res) => setTimeout(res, 380));
    const maxCap = setTimeout(finish, 1300);

    Promise.all([fontsTask, minTimer]).then(() => {
      setReadyLabel('Ready to pour');
      setTimeout(finish, 120);
    });

    return () => {
      finished = true;
      clearTimeout(maxCap);
    };
  }, [reduced, onComplete]);

  if (reduced) return null;

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#120806]"
        >
          <div className="flex flex-col items-center gap-4">
            <div className="font-display text-5xl font-extrabold tracking-[-0.04em] text-white sm:text-6xl">
              SOLA<span className="text-[#FF4D1C]">.</span>
            </div>
            <div className="h-[2px] w-36 overflow-hidden rounded-full bg-white/15">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full rounded-full bg-[#FFD07F]"
              />
            </div>
            <span className="text-[12px] font-medium tracking-[0.14em] text-white/65 uppercase">
              {readyLabel}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
