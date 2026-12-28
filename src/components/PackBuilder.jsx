import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus, Check, Trash2, ShoppingBag } from 'lucide-react';
import { PACK_PRESETS } from '../data/flavors';
import { MagneticButton } from './ui/MagneticButton';
import { cn } from '../utils/cn';
import {
  PACK_SIZE,
  calculateCustomPackPrice,
  calculatePerCan,
  buildCustomPackId,
  formatPrice,
} from '../utils/pricing';
import { playCrateDrop, playCrateLift } from '../utils/sound';
import { useReducedMotionPreference } from '../utils/hooks';

/**
 * Top-down realistic brushed aluminum can lid with rim, recessed deck, sip score, rivet, and colored tab.
 */
function TopDownCanLid({ flavor, onRemove, slotIndex }) {
  const reduced = useReducedMotionPreference();
  return (
    <motion.button
      type="button"
      initial={reduced ? { opacity: 0 } : { scale: 0.45, y: -18, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={reduced ? { opacity: 0 } : { scale: 0.55, y: -14, opacity: 0 }}
      transition={
        reduced
          ? { duration: 0.15 }
          : { type: 'spring', stiffness: 420, damping: 24 }
      }
      onClick={onRemove}
      aria-label={`Remove ${flavor.name} from slot ${slotIndex + 1}`}
      title={`Remove ${flavor.name}`}
      className="group relative flex h-[92%] w-[92%] items-center justify-center rounded-full shadow-[0_8px_18px_rgba(0,0,0,0.55)] transition-transform duration-fast hover:scale-95"
      style={{
        background: `conic-gradient(from 40deg, #98a1ab, #eef2f6, #b7c0c9, #f5f8fb, #8b949e, #d5dce4, #98a1ab)`,
        padding: '7%',
      }}
    >
      {/* Colored anodized inner lid rim matching flavor */}
      <div
        className="relative flex h-full w-full items-center justify-center rounded-full border border-black/25"
        style={{
          background: `radial-gradient(circle at 38% 34%, #f2f5f8 0%, #c8d0d9 58%, #9aa3ae 100%)`,
          boxShadow: `inset 0 0 0 3px ${flavor.theme.primary}`,
        }}
      >
        {/* Sip opening indentation */}
        <div className="absolute bottom-[20%] h-[22%] w-[24%] rounded-full border border-black/25 bg-[#7a828c]/55" />
        {/* Center rivet */}
        <div className="relative z-10 h-[14%] w-[14%] rounded-full bg-[#e8edf2] shadow-sm ring-1 ring-black/25" />
        {/* Colored pull tab */}
        <div
          className="absolute top-[18%] h-[42%] w-[28%] rounded-full border border-black/30 shadow-sm"
          style={{ backgroundColor: flavor.theme.primary }}
        >
          <div className="mx-auto mt-[16%] h-[42%] w-[52%] rounded-full border border-black/25 bg-[#cbd3dc]/85" />
        </div>
      </div>
    </motion.button>
  );
}

export function PackBuilder({
  flavors,
  activeFlavor,
  onAddCustomPack,
  soundEnabled,
}) {
  // Stable 12-slot array keeps filled slots in place when other flavors change!
  const [slots, setSlots] = useState([
    'blood-orange', 'blood-orange', 'blood-orange', 'yuzu-lime',
    'yuzu-lime', 'yuzu-lime', 'wild-berry', 'wild-berry',
    'white-peach', 'white-peach', 'midnight-cola', 'midnight-cola',
  ]);
  const [subscribe, setSubscribe] = useState(true);
  const [justAdded, setJustAdded] = useState(false);

  const flavorMap = useMemo(() => {
    const m = {};
    flavors.forEach((f) => {
      m[f.id] = f;
    });
    return m;
  }, [flavors]);

  const counts = useMemo(() => {
    const c = {};
    flavors.forEach((f) => (c[f.id] = 0));
    slots.forEach((id) => {
      if (id && c[id] !== undefined) c[id] += 1;
    });
    return c;
  }, [slots, flavors]);

  const totalCans = useMemo(() => slots.filter(Boolean).length, [slots]);
  const remaining = PACK_SIZE - totalCans;
  const basePrice = calculateCustomPackPrice(counts, flavors, false);
  const finalPrice = calculateCustomPackPrice(counts, flavors, subscribe);
  const perCan = calculatePerCan(finalPrice, totalCans || PACK_SIZE);

  const addOne = (flavorId) => {
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    setSlots((prev) => {
      const next = [...prev];
      next[emptyIdx] = flavorId;
      return next;
    });
    playCrateDrop(soundEnabled);
  };

  const removeLastOfFlavor = (flavorId) => {
    let idx = -1;
    for (let i = slots.length - 1; i >= 0; i--) {
      if (slots[i] === flavorId) {
        idx = i;
        break;
      }
    }
    if (idx === -1) return;
    setSlots((prev) => {
      const next = [...prev];
      next[idx] = null;
      return next;
    });
    playCrateLift(soundEnabled);
  };

  const removeAtSlot = (slotIdx) => {
    if (!slots[slotIdx]) return;
    setSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
    playCrateLift(soundEnabled);
  };

  const applyPreset = (preset) => {
    const next = [];
    flavors.forEach((f) => {
      const n = preset.counts[f.id] || 0;
      for (let i = 0; i < n; i++) next.push(f.id);
    });
    while (next.length < PACK_SIZE) next.push(null);
    setSlots(next.slice(0, PACK_SIZE));
    playCrateDrop(soundEnabled);
  };

  const handleClear = () => {
    setSlots(Array(PACK_SIZE).fill(null));
    playCrateLift(soundEnabled);
  };

  const handleAdd = () => {
    if (remaining !== 0) return;
    const summary = flavors
      .filter((f) => counts[f.id] > 0)
      .map((f) => `${counts[f.id]}× ${f.name}`)
      .join(', ');

    onAddCustomPack({
      id: buildCustomPackId(counts, flavors, subscribe),
      name: 'Custom 12-Pack',
      subtitle: summary,
      basePrice,
      price: finalPrice,
      subscribed: subscribe,
      counts: { ...counts },
      color: activeFlavor.theme.primary,
      isCustom: true,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <section
      id="builder"
      className="relative py-[var(--space-section)]"
      style={{ backgroundColor: activeFlavor.theme.darkBg }}
    >
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="mb-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              Build your case
            </div>
            <h2
              className="mt-2 font-display font-extrabold leading-[1.02] tracking-[-0.03em] text-white"
              style={{ fontSize: 'var(--text-h2)' }}
            >
              Mix a{' '}
              <span
                className="font-serif italic font-semibold transition-colors duration-slow"
                style={{ color: activeFlavor.theme.lightTint }}
              >
                12-pack.
              </span>
            </h2>
          </div>

          {/* Preset pills */}
          <div className="flex flex-wrap items-center gap-2">
            {PACK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="min-h-[44px] rounded-full border border-white/16 bg-white/[0.04] px-4 text-[13px] font-semibold text-[var(--ink-2)] transition-colors hover:border-white/35 hover:text-white"
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/12 px-4 text-[13px] font-medium text-[var(--ink-3)] transition-colors hover:border-white/30 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT: Flavor rows */}
          <div className="space-y-3 lg:col-span-6">
            {flavors.map((f) => {
              const qty = counts[f.id] || 0;
              return (
                <div
                  key={f.id}
                  className={cn(
                    'flex items-center justify-between gap-4 rounded-[var(--radius-md)] border px-4 py-3.5 transition-colors duration-fast',
                    qty > 0
                      ? 'border-white/25 bg-white/[0.06]'
                      : 'border-white/10 bg-white/[0.02]'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold text-white"
                      style={{
                        background: `linear-gradient(155deg, ${f.theme.labelBgTop}, ${f.theme.labelBgBottom})`,
                      }}
                    >
                      <span className="tabular-data">{f.number}</span>
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-serif text-lg font-bold text-white">
                        {f.name}
                      </div>
                      <div className="tabular-price text-[13px] text-[var(--ink-3)]">
                        {formatPrice(f.pricePack12 / PACK_SIZE)} / can · {f.stats.calories} cal
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => removeLastOfFlavor(f.id)}
                      disabled={qty === 0}
                      aria-label={`Remove one ${f.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/16 bg-white/5 text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span
                      className="tabular-price w-7 text-center text-base font-bold text-white"
                      aria-live="polite"
                    >
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => addOne(f.id)}
                      disabled={remaining === 0}
                      aria-label={
                        remaining === 0
                          ? `Cannot add ${f.name}, crate is full`
                          : `Add one ${f.name}`
                      }
                      className="flex h-11 w-11 items-center justify-center rounded-full transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-30"
                      style={{
                        backgroundColor: f.theme.accent,
                        color: f.theme.buttonInk,
                      }}
                    >
                      <Plus className="h-4 w-4 stroke-[2.5]" />
                    </button>
                  </div>
                </div>
              );
            })}

            {remaining === 0 && (
              <p className="pt-1 text-[13px] text-[var(--ink-3)]">
                Crate is full (12 of 12). Tap any lid in the crate or a minus button to swap a flavor.
              </p>
            )}
          </div>

          {/* RIGHT: Top-Down 4x3 Aluminum Can Crate */}
          <div className="lg:col-span-6">
            <div className="flex h-full flex-col justify-between rounded-[var(--radius-lg)] border border-white/14 bg-white/[0.03] p-5 sm:p-7">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-2)]">
                    Your crate
                  </span>
                  <span className="tabular-price text-[14px] font-bold text-white">
                    {totalCans} / {PACK_SIZE} cans
                  </span>
                </div>

                {/* Tactile corrugated-style top-down tray */}
                <div
                  className="mt-5 grid grid-cols-4 gap-2.5 rounded-[var(--radius-md)] border border-white/14 bg-black/45 p-3.5 shadow-inner sm:gap-3.5 sm:p-5"
                  aria-label="Crate slots, click any filled lid to remove it"
                >
                  {slots.map((flavorId, idx) => {
                    const flavor = flavorId ? flavorMap[flavorId] : null;
                    return (
                      <div
                        key={idx}
                        className="relative flex aspect-square items-center justify-center rounded-full border border-dashed border-white/16 bg-white/[0.02]"
                      >
                        <AnimatePresence>
                          {flavor && (
                            <TopDownCanLid
                              key={`${idx}-${flavor.id}`}
                              flavor={flavor}
                              slotIndex={idx}
                              onRemove={() => removeAtSlot(idx)}
                            />
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Frequency toggle + live weighted price */}
              <div className="mt-6 space-y-4">
                <div
                  role="radiogroup"
                  aria-label="Purchase frequency"
                  className="grid grid-cols-2 gap-2 rounded-full border border-white/12 bg-black/35 p-1"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={subscribe}
                    onClick={() => setSubscribe(true)}
                    className={cn(
                      'min-h-[44px] rounded-full px-3 text-[13px] font-bold transition-colors',
                      subscribe ? 'bg-white text-[#120806]' : 'text-[var(--ink-3)] hover:text-white'
                    )}
                  >
                    Subscribe (−20%)
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!subscribe}
                    onClick={() => setSubscribe(false)}
                    className={cn(
                      'min-h-[44px] rounded-full px-3 text-[13px] font-bold transition-colors',
                      !subscribe ? 'bg-white text-[#120806]' : 'text-[var(--ink-3)] hover:text-white'
                    )}
                  >
                    One-time
                  </button>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                  <div className="flex items-baseline gap-2.5">
                    <span className="tabular-price text-3xl font-extrabold text-white">
                      {formatPrice(finalPrice)}
                    </span>
                    {subscribe && basePrice > 0 && (
                      <span className="tabular-price text-sm text-[var(--ink-4)] line-through">
                        {formatPrice(basePrice)}
                      </span>
                    )}
                  </div>
                  <span className="tabular-price text-[13px] text-[var(--ink-3)]">
                    {totalCans > 0 ? `${formatPrice(perCan)} per can` : 'Pick 12 cans'}
                  </span>
                </div>

                <MagneticButton
                  disabled={remaining !== 0}
                  onClick={handleAdd}
                  className="w-full py-3.5 text-[14px] font-bold disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor:
                      remaining === 0 ? activeFlavor.theme.accent : 'rgba(255,255,255,0.16)',
                    color: remaining === 0 ? activeFlavor.theme.buttonInk : '#ffffff',
                  }}
                >
                  {justAdded ? (
                    <>
                      <Check className="h-4 w-4" />
                      Added to bag
                    </>
                  ) : remaining === 0 ? (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      <span className="tabular-price">
                        Add custom 12-pack · {formatPrice(finalPrice)}
                      </span>
                    </>
                  ) : (
                    <span>
                      Add {remaining} more {remaining === 1 ? 'can' : 'cans'}
                    </span>
                  )}
                </MagneticButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
