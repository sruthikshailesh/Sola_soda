import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../utils/cn';
import { useReducedMotionPreference } from '../utils/hooks';

/**
 * Editorial single-quote showcase (replaces dual moving marquee rows).
 * Uses placeholder concept quotes clearly labeled.
 */
export function ReviewsSection({ reviews, activeFlavor }) {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotionPreference();
  const current = reviews[index];

  const prev = () => setIndex((i) => (i - 1 + reviews.length) % reviews.length);
  const next = () => setIndex((i) => (i + 1) % reviews.length);

  return (
    <section
      id="reviews"
      className="relative py-[var(--space-section)] transition-colors duration-slow ease-sola"
      style={{
        background: `linear-gradient(180deg, ${activeFlavor.theme.surfaceAlt} 0%, ${activeFlavor.theme.sectionBg} 100%)`,
      }}
    >
      <div className="mx-auto max-w-4xl px-5 text-center lg:px-8">
        <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
          Sample tasting notes · Concept copy
        </div>

        <div className="relative mt-8 min-h-[210px] sm:min-h-[230px]">
          <AnimatePresence mode="wait">
            <motion.blockquote
              key={current.id}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <p
                className="font-serif italic font-medium leading-[1.32] tracking-[-0.01em]"
                style={{
                  fontSize: 'clamp(1.45rem, 1.05rem + 1.8vw, 2.55rem)',
                  color: activeFlavor.theme.lightTemp,
                }}
              >
                “{current.quote}”
              </p>

              <footer className="mt-7 flex flex-col items-center gap-1">
                <cite className="not-italic text-[15px] font-bold text-white">
                  {current.name}
                </cite>
                <span className="text-[13px] text-[var(--ink-3)]">
                  {current.role} · {current.flavor}
                </span>
              </footer>
            </motion.blockquote>
          </AnimatePresence>
        </div>

        {/* Manual Controls (44×44 touch targets) */}
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous quote"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/18 bg-white/5 text-white transition-colors hover:border-white/40 hover:bg-white/12"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="Quotes">
            {reviews.map((r, i) => (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Quote ${i + 1} by ${r.name}`}
                onClick={() => setIndex(i)}
                className="flex h-11 w-6 items-center justify-center"
              >
                <span
                  className={cn(
                    'h-2 rounded-full transition-all duration-fast',
                    i === index ? 'w-6 bg-white' : 'w-2 bg-white/30'
                  )}
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Next quote"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/18 bg-white/5 text-white transition-colors hover:border-white/40 hover:bg-white/12"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </section>
  );
}
