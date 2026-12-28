import React, { useRef, useState, useEffect } from 'react';
import { cn } from '../utils/cn';
import { useReducedMotionPreference } from '../utils/hooks';

/**
 * "Inside the can" exploded scroll anatomy.
 * As the visitor scrolls, the can visually separates into lid, cold wall, and each real ingredient from flavors.js.
 */
export function InsideTheCan({ activeFlavor }) {
  const sectionRef = useRef(null);
  const reduced = useReducedMotionPreference();
  const [explode, setExplode] = useState(reduced ? 1 : 0);

  useEffect(() => {
    if (reduced) {
      setExplode(1);
      return;
    }
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Smoothly open as the section scrolls through center viewport
      const p = (vh * 0.85 - rect.top) / (vh * 0.9);
      setExplode(Math.min(1, Math.max(0, p)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [reduced]);

  const gap = reduced ? 18 : explode * 20;

  return (
    <section
      id="inside"
      ref={sectionRef}
      className="relative overflow-x-clip py-[var(--space-section)]"
      style={{ backgroundColor: activeFlavor.theme.darkBg }}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-5 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* LEFT: Animated Exploded Can Cross-Section */}
        <div className="flex flex-col items-center justify-center lg:col-span-5">
          <div className="relative flex w-full max-w-[260px] flex-col items-center">
            {/* Top aluminum lid lifting off */}
            <div
              className="flex h-12 w-[176px] items-center justify-center rounded-full border-2 border-white/40 shadow-2xl transition-transform duration-fast"
              style={{
                background: 'linear-gradient(180deg, #f3f6fa 0%, #b8c1cb 55%, #7d8690 100%)',
                transform: `translateY(${-gap * 1.4}px)`,
              }}
            >
              <div className="h-4 w-7 rounded-full border-2 border-[#3f464e] bg-white/50" />
            </div>

            {/* Frosted sparkling interior core layer */}
            <div
              className="mt-1 flex h-10 w-[166px] items-center justify-center rounded-full border border-white/25 transition-transform duration-fast"
              style={{
                background: `radial-gradient(circle, ${activeFlavor.theme.accent}99, ${activeFlavor.theme.primary}55)`,
                transform: `translateY(${-gap * 0.6}px)`,
              }}
            >
              <span className="tabular-data text-[12px] font-semibold text-[#120806]">
                {activeFlavor.stats.carbonationGV} GV FIZZ
              </span>
            </div>

            {/* Center label sleeve */}
            <div
              className="my-2 flex h-[178px] w-[186px] flex-col items-center justify-center rounded-[14px] border border-white/20 px-4 text-center shadow-2xl"
              style={{
                background: `linear-gradient(180deg, ${activeFlavor.theme.labelBgTop}, ${activeFlavor.theme.labelBgBottom})`,
              }}
            >
              <div className="font-display text-3xl font-extrabold tracking-[-0.04em] text-white">
                SOLA
              </div>
              <div className="mt-2 font-serif text-lg font-bold text-white/95">
                {activeFlavor.name}
              </div>
              <div className="mt-2 tabular-data text-[12px] text-white/90">
                {activeFlavor.stats.fruitPct}% real juice
              </div>
            </div>

            {/* Bottom pressure dome separating downward */}
            <div
              className="h-10 w-[166px] rounded-b-[28px] border-x border-b border-white/30 shadow-2xl transition-transform duration-fast"
              style={{
                background: 'linear-gradient(90deg, #7d8590 0%, #e7edf3 38%, #bfc7d0 68%, #676f78 100%)',
                transform: `translateY(${gap * 0.9}px)`,
              }}
            />
          </div>
        </div>

        {/* RIGHT: Honest Plain-Sentence Ingredient Breakdown */}
        <div className="lg:col-span-7">
          <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
            Inside {activeFlavor.name}
          </div>
          <h2
            className="mt-2 font-display font-extrabold leading-[1.02] tracking-[-0.03em] text-white"
            style={{ fontSize: 'var(--text-h2)' }}
          >
            Five ingredients.
            <br />
            <span
              className="font-serif italic font-semibold transition-colors duration-slow"
              style={{ color: activeFlavor.theme.lightTint }}
            >
              Nothing hidden.
            </span>
          </h2>

          <ol className="mt-8 divide-y divide-white/12 border-y border-white/12">
            {activeFlavor.ingredientDetails.map((item, idx) => (
              <li
                key={item.name}
                className={cn(
                  'grid grid-cols-1 gap-1.5 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-4',
                  'transition-opacity duration-med'
                )}
              >
                <span className="tabular-data text-[12px] font-semibold text-[var(--ink-3)] sm:col-span-1">
                  0{idx + 1}
                </span>
                <span className="font-serif text-lg font-bold text-white sm:col-span-4">
                  {item.name}
                </span>
                <p className="text-[15px] leading-relaxed text-[var(--ink-2)] sm:col-span-7">
                  {item.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
