import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { calculateFlavorPackPrice, formatPriceShort } from '../utils/pricing';
import { useReducedMotionPreference } from '../utils/hooks';

/**
 * Sticky mobile bottom buy bar.
 * Shown once scrolled past the hero and hidden while the pack builder or cart is open.
 */
export function MobileBuyBar({ activeFlavor, onAddPack, pinned, hidden = false }) {
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotionPreference();

  useEffect(() => {
    const onScroll = () => {
      const heroEl = document.getElementById('top');
      const builderEl = document.getElementById('builder');
      const heroBottom = heroEl ? heroEl.getBoundingClientRect().bottom : 0;
      let builderVisible = false;
      if (builderEl) {
        const br = builderEl.getBoundingClientRect();
        builderVisible = br.top < window.innerHeight * 0.85 && br.bottom > 100;
      }
      // The line-up has its own buy button in the same place
      const ring = pinned && document.getElementById('flavors')?.getBoundingClientRect();
      const ringVisible = Boolean(ring) && ring.top < window.innerHeight * 0.8 && ring.bottom > window.innerHeight * 0.6;
      const inside = pinned && document.getElementById('inside')?.getBoundingClientRect();
      const insideVisible = Boolean(inside) && inside.top < window.innerHeight * 0.8 && inside.bottom > window.innerHeight * 0.6;
      setVisible(heroBottom < 120 && !builderVisible && !ringVisible && !insideVisible);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [pinned]);

  const show = visible && !hidden;
  const price = calculateFlavorPackPrice(activeFlavor, false);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={reduced ? { opacity: 0 } : { y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { y: 80, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-white/12 bg-[#0e0b0a]/95 px-4 pt-3 pb-safe backdrop-blur-md md:hidden"
        >
          <div className="mx-auto flex max-w-md items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full"
                style={{ backgroundColor: activeFlavor.theme.primary }}
              />
              <div className="min-w-0">
                <div className="truncate text-[14px] font-bold text-white">
                  {activeFlavor.name}
                </div>
                <div className="tabular-price text-[12px] text-[var(--ink-3)]">
                  12-pack · {formatPriceShort(price)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onAddPack(activeFlavor)}
              className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-5 text-[14px] font-bold"
              style={{
                backgroundColor: activeFlavor.theme.accent,
                color: activeFlavor.theme.buttonInk,
              }}
            >
              <ShoppingBag className="h-4 w-4" />
              Add
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
