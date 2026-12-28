import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Eye, ArrowRight } from 'lucide-react';
import { CanVisual } from './ui/CanVisual';
import { MagneticButton } from './ui/MagneticButton';
import { cn } from '../utils/cn';
import { calculateFlavorPackPrice, formatPriceShort } from '../utils/pricing';
import { scrollToTarget } from '../utils/scroll';
import { useIsMobile, useReducedMotionPreference } from '../utils/hooks';

export function FlavorShowcase({
  flavors,
  activeFlavor,
  onSelectFlavor,
  onInspectIn3D,
  onAddPack,
}) {
  const sectionRef = useRef(null);
  const isCompact = useIsMobile(1024);
  const reduced = useReducedMotionPreference();
  const usePinned = !isCompact && !reduced;

  const [pinnedIdx, setPinnedIdx] = useState(() =>
    Math.max(0, flavors.findIndex((f) => f.id === activeFlavor.id))
  );

  // Sync pinned display flavor when scrolling through desktop sticky track
  useEffect(() => {
    if (!usePinned) return;
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
      const idx = Math.min(flavors.length - 1, Math.floor(progress * flavors.length));
      setPinnedIdx(idx);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [usePinned, flavors.length]);

  const jumpToIndex = (idx) => {
    setPinnedIdx(idx);
    const chosen = flavors[idx];
    onSelectFlavor(chosen);
    if (!usePinned || !sectionRef.current) return;
    const el = sectionRef.current;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const top = el.offsetTop + (idx / Math.max(1, flavors.length - 1)) * scrollable * 0.92;
    scrollToTarget(top);
  };

  const displayed = usePinned ? flavors[pinnedIdx] : activeFlavor;
  const price = calculateFlavorPackPrice(displayed, false);

  // Desktop Pinned Sequence
  if (usePinned) {
    return (
      <section
        id="flavors"
        ref={sectionRef}
        className="relative"
        style={{ height: `${flavors.length * 68}vh` }}
      >
        <div
          className="sticky top-0 flex h-screen w-full items-center overflow-hidden transition-colors duration-slow ease-sola"
          style={{
            background: `linear-gradient(155deg, ${displayed.theme.sectionBg} 0%, ${displayed.theme.darkBg} 72%)`,
          }}
        >
          {/* Ambient radial flood */}
          <div
            className="pointer-events-none absolute inset-0 transition-all duration-slow ease-sola"
            style={{
              background: `radial-gradient(circle at 68% 50%, ${displayed.theme.radialGlow}, transparent 58%)`,
            }}
          />

          <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-12 items-center gap-8 px-8 pt-14">
            {/* LEFT: Editorial Flavor Details */}
            <div className="col-span-6 flex flex-col items-start">
              {/* Jump Index */}
              <div
                role="tablist"
                aria-label="Flavor lineup"
                className="mb-7 flex items-center gap-2"
              >
                {flavors.map((f, i) => {
                  const isCurr = i === pinnedIdx;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={isCurr}
                      onClick={() => jumpToIndex(i)}
                      className={cn(
                        'flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-all duration-fast',
                        isCurr
                          ? 'border-white/40 bg-white/14 text-white'
                          : 'border-white/10 text-[var(--ink-3)] hover:border-white/25 hover:text-white'
                      )}
                    >
                      <span className="tabular-data">{f.number}</span>
                      {isCurr && <span className="hidden xl:inline">{f.name}</span>}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => scrollToTarget('#inside')}
                  className="ml-2 inline-flex min-h-[44px] items-center gap-1 text-[13px] font-medium text-[var(--ink-3)] transition-colors hover:text-white"
                >
                  Skip
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={displayed.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full"
                >
                  <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                    {displayed.moodLabel} · {displayed.badge}
                  </div>
                  <h2
                    className="mt-2 font-serif font-bold leading-[1.02] tracking-[-0.02em] text-white"
                    style={{ fontSize: 'var(--text-h2)' }}
                  >
                    {displayed.name}
                  </h2>
                  <p className="mt-3 max-w-lg text-[var(--text-base)] leading-relaxed text-[var(--ink-2)]">
                    {displayed.description}
                  </p>

                  {/* Tasting notes */}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {displayed.notes.map((n) => (
                      <span
                        key={n}
                        className="rounded-full border border-white/16 bg-white/[0.06] px-3.5 py-1.5 text-[13px] font-medium text-white"
                      >
                        {n}
                      </span>
                    ))}
                  </div>

                  {/* Clean horizontal nutrition strip (no boxes) */}
                  <div className="mt-7 flex flex-wrap gap-8 border-t border-white/12 pt-5">
                    {[
                      { label: 'Calories', val: `${displayed.stats.calories}` },
                      { label: 'Sugar', val: `${displayed.stats.sugar} g` },
                      { label: 'Fiber', val: `${displayed.stats.fiber} g` },
                      { label: 'Serve at', val: displayed.stats.serveTemp },
                    ].map((s) => (
                      <div key={s.label}>
                        <div className="tabular-price text-2xl font-bold text-white">{s.val}</div>
                        <div className="text-[12px] text-[var(--ink-3)]">{s.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="mt-7 flex items-center gap-3">
                    <MagneticButton
                      onClick={() => onAddPack(displayed)}
                      className="px-6 py-3 text-[14px] font-bold shadow-[0_14px_38px_var(--shadow-tint)]"
                      style={{
                        backgroundColor: displayed.theme.accent,
                        color: displayed.theme.buttonInk,
                      }}
                    >
                      <ShoppingBag className="h-4 w-4" />
                      <span className="tabular-price">
                        Add 12-pack · {formatPriceShort(price)}
                      </span>
                    </MagneticButton>

                    <button
                      type="button"
                      onClick={() => onInspectIn3D(displayed)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/20 px-5 text-[14px] font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/10"
                    >
                      <Eye className="h-4 w-4" />
                      Spin in hero
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* RIGHT: Large Clean Can Visual */}
            <div className="col-span-6 flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={displayed.id + '-can'}
                  initial={{ opacity: 0, scale: 0.92, rotate: -6 }}
                  animate={{ opacity: 1, scale: 1, rotate: -3 }}
                  exit={{ opacity: 0, scale: 0.94, rotate: 5 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="relative"
                >
                  <div
                    className="pointer-events-none absolute -bottom-8 left-1/2 h-14 w-52 -translate-x-1/2 rounded-full blur-2xl"
                    style={{ backgroundColor: displayed.theme.primary, opacity: 0.42 }}
                  />
                  <CanVisual flavor={displayed} size="lg" />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Mobile / Tablet / Reduced-Motion: Compact Horizontal Snap Carousel
  return (
    <section
      id="flavors"
      className="relative py-[var(--space-section)]"
      style={{
        background: `linear-gradient(180deg, ${activeFlavor.theme.darkBg} 0%, ${activeFlavor.theme.sectionBg} 100%)`,
      }}
    >
      <div className="mx-auto max-w-7xl px-5">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              The lineup
            </div>
            <h2
              className="mt-1 font-display font-extrabold leading-[1.02] tracking-[-0.03em] text-white"
              style={{ fontSize: 'var(--text-h2)' }}
            >
              Five cold pours.
            </h2>
          </div>
          <span className="text-[12px] font-medium text-[var(--ink-3)]">Swipe →</span>
        </div>

        <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
          {flavors.map((f) => {
            const p = calculateFlavorPackPrice(f, false);
            const selected = f.id === activeFlavor.id;
            return (
              <article
                key={f.id}
                className={cn(
                  'flex w-[84vw] max-w-[340px] shrink-0 snap-center flex-col justify-between rounded-[var(--radius-lg)] border p-6 transition-colors',
                  selected
                    ? 'border-white/30 bg-white/[0.08]'
                    : 'border-white/12 bg-white/[0.03]'
                )}
              >
                <div>
                  <div className="mb-4 flex items-center justify-between text-[12px] font-semibold">
                    <span className="tabular-data text-[var(--ink-3)]">NO. {f.number}</span>
                    <span className="text-[var(--ink-2)]">{f.badge}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectIn3D(f)}
                    className="mx-auto my-3 block focus-visible:outline-offset-8"
                    aria-label={`Inspect ${f.name} in hero`}
                  >
                    <CanVisual flavor={f} size="md" />
                  </button>
                  <h3 className="mt-4 font-serif text-2xl font-bold text-white">{f.name}</h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-2)]">
                    {f.subtitle}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {f.notes.slice(0, 2).map((n) => (
                      <span
                        key={n}
                        className="rounded-full border border-white/14 bg-white/[0.05] px-2.5 py-1 text-[12px] text-[var(--ink-2)]"
                      >
                        {n}
                      </span>
                    ))}
                  </div>

                  {/* Stacked readable stats */}
                  <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/12 pt-4">
                    <div>
                      <div className="tabular-price text-lg font-bold text-white">{f.stats.calories}</div>
                      <div className="text-[12px] text-[var(--ink-3)]">cal</div>
                    </div>
                    <div>
                      <div className="tabular-price text-lg font-bold text-white">{f.stats.sugar} g</div>
                      <div className="text-[12px] text-[var(--ink-3)]">sugar</div>
                    </div>
                    <div>
                      <div className="tabular-price text-lg font-bold text-white">{f.stats.fiber} g</div>
                      <div className="text-[12px] text-[var(--ink-3)]">fiber</div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onAddPack(f)}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 text-[14px] font-bold"
                    style={{ backgroundColor: f.theme.accent, color: f.theme.buttonInk }}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span className="tabular-price">Add · {formatPriceShort(p)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectIn3D(f)}
                    aria-label={`Spin ${f.name} at top`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 text-white"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
