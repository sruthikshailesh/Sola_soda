import React, { Suspense, useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SlidersHorizontal, ShoppingBag, Zap, RotateCcw, Droplets, Snowflake, Sparkles, RotateCw } from 'lucide-react';
import { CanVisual } from './ui/CanVisual';
import { MagneticButton } from './ui/MagneticButton';
import { cn } from '../utils/cn';
import { calculateFlavorPackPrice, formatPriceShort } from '../utils/pricing';
import { useIsMobile, useReducedMotionPreference } from '../utils/hooks';

const LazyDrinkScene = React.lazy(() => import('./three/DrinkScene'));

export function HeroSection({
  flavors,
  activeFlavor,
  onSelectFlavor,
  onCrackOpen,
  onSealCan,
  onSealSnap,
  isOpen,
  crackSeqId,
  onAddPack,
}) {
  const [sceneMenuOpen, setSceneMenuOpen] = useState(false);
  const [showCondensation, setShowCondensation] = useState(true);
  const [showIce, setShowIce] = useState(true);
  const [showBubbles, setShowBubbles] = useState(true);
  const [autoSway, setAutoSway] = useState(true);
  const sceneMenuRef = useRef(null);

  const isMobile = useIsMobile(768);
  const isTablet = useIsMobile(1024);
  const reduced = useReducedMotionPreference();

  const packPrice = calculateFlavorPackPrice(activeFlavor, false);

  // Close Scene popover on outside click / Escape
  useEffect(() => {
    if (!sceneMenuOpen) return;
    const onKey = (e) => e.key === 'Escape' && setSceneMenuOpen(false);
    const onClick = (e) => {
      if (sceneMenuRef.current && !sceneMenuRef.current.contains(e.target)) {
        setSceneMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [sceneMenuOpen]);

  // Offset the 3D can inside the FULL-BLEED canvas so ice & fruit never overlap hero text!
  const stageOffsetX = isTablet ? 0 : 1.32;
  const stageOffsetY = isMobile ? 0.14 : isTablet ? 0.06 : -0.02;
  const canScale = isMobile ? 0.72 : isTablet ? 0.88 : 1.02;

  return (
    <section
      id="top"
      className="relative flex min-h-[calc(100svh-104px)] w-full flex-col justify-between overflow-x-clip pb-6 pt-3 sm:min-h-[calc(100svh-112px)] sm:pb-8 sm:pt-4 lg:justify-center"
    >
      {/* Full-bleed atmospheric mood gradient — no boxed borders */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-screen transition-colors duration-slow ease-sola"
        aria-hidden="true"
        style={{
          background: `radial-gradient(ellipse 68% 68% at ${isTablet ? '50% 42%' : '68% 48%'}, ${activeFlavor.theme.radialGlow}, transparent 68%)`,
        }}
      />

      {/* Full-bleed 3D Canvas layer behind hero copy (desktop) / stacked cleanly (mobile) */}
      <div
        className={cn(
          'relative w-full',
          isTablet
            ? 'h-[310px] sm:h-[400px]'
            : 'pointer-events-auto lg:absolute lg:inset-0 lg:h-full'
        )}
      >
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center">
              <CanVisual flavor={activeFlavor} size={isMobile ? 'md' : 'lg'} />
            </div>
          }
        >
          <LazyDrinkScene
            flavor={activeFlavor}
            isOpen={isOpen}
            crackSeqId={crackSeqId}
            onSealSnap={onSealSnap}
            showCondensation={showCondensation}
            showIce={showIce}
            showBubbles={showBubbles}
            autoSway={autoSway}
            reducedMotion={reduced}
            isMobile={isMobile}
            stageOffsetX={stageOffsetX}
            stageOffsetY={stageOffsetY}
            canScale={canScale}
          />
        </Suspense>
      </div>

      {/* Editorial Hero Foreground Content */}
      <div className="pointer-events-none relative z-10 mx-auto w-full max-w-7xl px-5 lg:px-8">
        <div className="pointer-events-auto flex max-w-xl flex-col items-start lg:max-w-[46%]">
          {/* Active flavor micro label */}
          <div className="mb-2 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-2)] sm:mb-3">
            <span
              className="h-2 w-2 rounded-full transition-colors duration-slow"
              style={{ backgroundColor: activeFlavor.theme.primary }}
            />
            <span>{activeFlavor.name}</span>
            <span className="text-[var(--ink-4)]">·</span>
            <span className="tabular-price text-[var(--ink-3)]">
              {activeFlavor.stats.calories} cal · {activeFlavor.stats.sugar} g sugar
            </span>
          </div>

          {/* Fluid clamp headline sized strictly for its column so CRAFTED. never clips */}
          <h1
            className="font-display font-extrabold leading-[0.94] tracking-[-0.04em] text-white"
            style={{ fontSize: 'var(--text-hero)' }}
          >
            COLD
            <br />
            CRAFTED.
            <br />
            <span
              className="font-serif italic font-semibold transition-colors duration-slow"
              style={{ color: activeFlavor.theme.lightTint }}
            >
              Real fizz.
            </span>
          </h1>

          {/* One clear sensory line */}
          <AnimatePresence mode="wait">
            <motion.p
              key={activeFlavor.id}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-3 max-w-md text-[var(--text-base)] leading-relaxed text-[var(--ink-2)] sm:mt-4"
            >
              {activeFlavor.tagline}
            </motion.p>
          </AnimatePresence>

          {/* Two disciplined actions: signature open moment + buy with transparent price */}
          <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-7">
            {!isOpen ? (
              <>
                <MagneticButton
                  onClick={onCrackOpen}
                  className="px-6 py-3 text-[14px] font-bold shadow-[0_14px_38px_var(--shadow-tint)]"
                  style={{
                    backgroundColor: activeFlavor.theme.accent,
                    color: activeFlavor.theme.buttonInk,
                  }}
                >
                  <Zap className="h-4 w-4" />
                  Crack open can
                </MagneticButton>

                <MagneticButton
                  onClick={() => onAddPack(activeFlavor)}
                  className="border border-white/22 bg-white/[0.06] px-5 py-3 text-[14px] font-semibold text-white hover:border-white/40 hover:bg-white/[0.12]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span className="tabular-price">
                    12-pack · {formatPriceShort(packPrice)}
                  </span>
                </MagneticButton>
              </>
            ) : (
              <>
                <MagneticButton
                  onClick={() => onAddPack(activeFlavor)}
                  className="px-6 py-3 text-[14px] font-bold shadow-[0_14px_38px_var(--shadow-tint)]"
                  style={{
                    backgroundColor: activeFlavor.theme.accent,
                    color: activeFlavor.theme.buttonInk,
                  }}
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span className="tabular-price">
                    Add 12-pack · {formatPriceShort(packPrice)}
                  </span>
                </MagneticButton>

                <button
                  type="button"
                  onClick={onSealCan}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/18 px-4 text-[13px] font-medium text-[var(--ink-2)] transition-colors hover:border-white/35 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Seal it again
                </button>
              </>
            )}
          </div>

          {/* Single clean flavor picker */}
          <div
            role="radiogroup"
            aria-label="Select drink flavor"
            className="no-scrollbar mt-5 flex max-w-full items-center gap-2 overflow-x-auto pb-1 sm:mt-7"
          >
            {flavors.map((f) => {
              const active = f.id === activeFlavor.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectFlavor(f)}
                  className={cn(
                    'flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-all duration-fast ease-sola',
                    active
                      ? 'border-white/40 bg-white/14 text-white'
                      : 'border-white/10 bg-transparent text-[var(--ink-3)] hover:border-white/25 hover:text-white'
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: f.theme.primary }}
                  />
                  <span>{f.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Discreet collapsed Scene control in bottom-right corner */}
      <div
        ref={sceneMenuRef}
        className="pointer-events-auto absolute bottom-5 right-5 z-20 hidden lg:block"
      >
        <AnimatePresence>
          {sceneMenuOpen && (
            <motion.div
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="sola-control-surface mb-2 flex flex-col gap-1 rounded-2xl p-2 shadow-2xl"
              role="menu"
              aria-label="3D scene options"
            >
              {[
                { label: 'Droplets', icon: Droplets, active: showCondensation, toggle: () => setShowCondensation((v) => !v) },
                { label: 'Ice', icon: Snowflake, active: showIce, toggle: () => setShowIce((v) => !v) },
                { label: 'Fizz', icon: Sparkles, active: showBubbles, toggle: () => setShowBubbles((v) => !v) },
                { label: 'Sway', icon: RotateCw, active: autoSway, toggle: () => setAutoSway((v) => !v) },
              ].map((ctrl) => {
                const Icon = ctrl.icon;
                return (
                  <button
                    key={ctrl.label}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={ctrl.active}
                    onClick={ctrl.toggle}
                    className={cn(
                      'flex min-h-[44px] min-w-[144px] items-center justify-between gap-3 rounded-xl px-3.5 text-[13px] font-medium transition-colors',
                      ctrl.active ? 'bg-white/14 text-white' : 'text-[var(--ink-3)] hover:bg-white/6 hover:text-white'
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {ctrl.label}
                    </span>
                    <span className="text-[12px] font-semibold">
                      {ctrl.active ? 'On' : 'Off'}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setSceneMenuOpen((v) => !v)}
          aria-expanded={sceneMenuOpen}
          aria-haspopup="menu"
          className="sola-control-surface ml-auto flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[13px] font-medium text-[var(--ink-2)] transition-colors hover:border-white/25 hover:text-white"
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Scene</span>
        </button>
      </div>
    </section>
  );
}
