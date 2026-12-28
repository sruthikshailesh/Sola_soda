import React from 'react';
import { Check, X, Recycle, Snowflake } from 'lucide-react';
import { FLAVOR_RANGES } from '../data/flavors';
import { SpotlightCard } from './ui/SpotlightCard';

/**
 * Full-bleed flavor-tinted craft rhythm section.
 * Features a true-scale sugar bar comparison (39 g legacy soda vs active flavor's 2–4 g),
 * an accessible detail table tied directly to activeFlavor, and meaningful carbonation volumes.
 */
export function IngredientsBento({ activeFlavor }) {
  const s = activeFlavor.stats;
  const legacySugar = 39;
  const sugarPct = (s.sugar / legacySugar) * 100;

  // Meaningful carbonation comparison (volumes of CO2 dissolved per volume of liquid)
  const fizzComparisons = [
    { label: `SOLA ${activeFlavor.name}`, gv: s.carbonationGV, max: 5, highlight: true },
    { label: 'Classic seltzer', gv: 3.4, max: 5, highlight: false },
    { label: 'Standard soda', gv: 3.0, max: 5, highlight: false },
  ];

  return (
    <section
      id="craft"
      className="relative py-[var(--space-section)] transition-colors duration-slow ease-sola"
      style={{
        background: `linear-gradient(180deg, ${activeFlavor.theme.sectionBg} 0%, ${activeFlavor.theme.surfaceAlt} 100%)`,
      }}
    >
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="mb-12 max-w-2xl">
          <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
            What goes in the can
          </div>
          <h2
            className="mt-2 font-display font-extrabold leading-[1.02] tracking-[-0.03em] text-white"
            style={{ fontSize: 'var(--text-h2)' }}
          >
            All the snap.
            <br />
            <span
              className="font-serif italic font-semibold transition-colors duration-slow"
              style={{ color: activeFlavor.theme.lightTint }}
            >
              A fraction of the sugar.
            </span>
          </h2>
        </div>

        {/* True-Scale Sugar Comparison (Visual centerpiece, not buried inside a card) */}
        <div className="mb-12 border-y border-white/14 py-8">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-2xl font-bold text-white">
              Sugar per 355 mL can, drawn to scale
            </h3>
            <span className="tabular-price text-[14px] text-[var(--ink-2)]">
              {Math.round(((legacySugar - s.sugar) / legacySugar) * 100)}% less sugar than regular cola
            </span>
          </div>

          <div className="space-y-5">
            <div>
              <div className="mb-2 flex items-baseline justify-between gap-4">
                <span className="text-[15px] font-semibold text-white">
                  SOLA {activeFlavor.name}
                </span>
                <span
                  className="tabular-price text-lg font-extrabold"
                  style={{ color: activeFlavor.theme.accent }}
                >
                  {s.sugar} g fruit sugar
                </span>
              </div>
              <div className="h-7 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full transition-all duration-slow ease-sola"
                  style={{
                    width: `${Math.max(4, sugarPct)}%`,
                    backgroundColor: activeFlavor.theme.accent,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-baseline justify-between gap-4">
                <span className="text-[15px] font-medium text-[var(--ink-3)]">
                  Regular canned soda
                </span>
                <span className="tabular-price text-lg font-semibold text-[var(--ink-3)]">
                  {legacySugar} g refined syrup
                </span>
              </div>
              <div className="h-7 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div className="h-full w-full rounded-full bg-white/25" />
              </div>
            </div>
          </div>
        </div>

        {/* Disciplined responsive bento (never clips at 320px, 768px, 1024px, or 1920px) */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
          {/* Accessible Detail Comparison Table */}
          <SpotlightCard
            spotlightColor={activeFlavor.theme.radialGlow}
            className="min-w-0 rounded-[var(--radius-lg)] border border-white/12 bg-black/25 p-6 sm:p-7 lg:col-span-6"
          >
            <h3 className="font-serif text-xl font-bold text-white">
              {activeFlavor.name} vs. regular soda
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[260px] text-left text-[14px]">
                <thead>
                  <tr className="border-b border-white/14 text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
                    <th className="py-2.5 pr-3 font-semibold">Per can</th>
                    <th className="py-2.5 px-3 font-semibold text-white">SOLA</th>
                    <th className="py-2.5 pl-3 font-semibold">Regular</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  <tr>
                    <td className="py-3 pr-3 text-[var(--ink-2)]">Calories</td>
                    <td className="tabular-price py-3 px-3 font-bold" style={{ color: activeFlavor.theme.accent }}>
                      {s.calories} cal
                    </td>
                    <td className="tabular-price py-3 pl-3 text-[var(--ink-3)]">150 cal</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 text-[var(--ink-2)]">Total sugar</td>
                    <td className="tabular-price py-3 px-3 font-bold" style={{ color: activeFlavor.theme.accent }}>
                      {s.sugar} g
                    </td>
                    <td className="tabular-price py-3 pl-3 text-[var(--ink-3)]">39 g</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 text-[var(--ink-2)]">Prebiotic fiber</td>
                    <td className="tabular-price py-3 px-3 font-bold" style={{ color: activeFlavor.theme.accent }}>
                      {s.fiber} g
                    </td>
                    <td className="tabular-price py-3 pl-3 text-[var(--ink-3)]">0 g</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 text-[var(--ink-2)]">Real fruit juice</td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 font-semibold text-white">
                        <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                        <span className="tabular-price">{s.fruitPct}%</span>
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-[var(--ink-3)]">
                      <X className="h-4 w-4" aria-label="No" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 text-[var(--ink-2)]">Artificial dyes</td>
                    <td className="py-3 px-3 text-[var(--ink-2)]">
                      <X className="h-4 w-4 text-emerald-400" aria-label="None" />
                    </td>
                    <td className="py-3 pl-3 text-[var(--ink-3)]">Often</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </SpotlightCard>

          {/* Meaningful CO2 Volume Comparison */}
          <SpotlightCard
            spotlightColor={activeFlavor.theme.radialGlow}
            className="min-w-0 rounded-[var(--radius-lg)] border border-white/12 bg-black/25 p-6 sm:p-7 lg:col-span-6"
          >
            <h3 className="font-serif text-xl font-bold text-white">
              Carbonation pressure (CO₂ volumes)
            </h3>
            <p className="mt-1.5 text-[14px] text-[var(--ink-3)]">
              Measured in gas volumes (GV). Higher pressure yields tighter, longer-lasting fizz.
            </p>
            <div className="mt-6 space-y-4">
              {fizzComparisons.map((item) => (
                <div key={item.label}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3">
                    <span className={item.highlight ? 'text-[14px] font-bold text-white' : 'text-[14px] text-[var(--ink-3)]'}>
                      {item.label}
                    </span>
                    <span className="tabular-data text-[13px] font-semibold text-white">
                      {item.gv.toFixed(1)} GV
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-slow ease-sola"
                      style={{
                        width: `${(item.gv / item.max) * 100}%`,
                        backgroundColor: item.highlight
                          ? activeFlavor.theme.accent
                          : 'rgba(255,255,255,0.28)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SpotlightCard>

          {/* Serve Cold Card — generous width so digits never crowd */}
          <div className="min-w-0 rounded-[var(--radius-lg)] border border-white/12 bg-black/25 p-6 sm:p-7 lg:col-span-5">
            <Snowflake className="h-6 w-6 text-sky-300" aria-hidden="true" />
            <div
              className="tabular-price mt-5 font-display font-extrabold leading-none tracking-[-0.03em] text-white"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.25rem)' }}
            >
              {FLAVOR_RANGES.serveTemp}
            </div>
            <h3 className="mt-2 font-serif text-lg font-bold text-white">
              Best served cold
            </h3>
            <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--ink-2)]">
              Each flavor is tuned between {FLAVOR_RANGES.serveTemp} to lock aromatics and keep
              every bubble crisp from first crack to last sip.
            </p>
          </div>

          {/* Infinite Aluminum Card — plenty of room so "Recyclable" never clips at 1024px */}
          <div className="min-w-0 rounded-[var(--radius-lg)] border border-white/12 bg-black/25 p-6 sm:p-7 lg:col-span-7">
            <Recycle className="h-6 w-6 text-emerald-400" aria-hidden="true" />
            <div
              className="mt-5 font-display font-extrabold leading-none tracking-[-0.03em] text-white"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)' }}
            >
              Recyclable aluminum
            </div>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--ink-2)]">
              Aluminum chills faster than glass, weighs less in transit, and blocks light completely
              so pressed citrus and hibiscus stay bright without synthetic preservatives.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
