import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { CanVisual } from './ui/CanVisual';
import { MagneticButton } from './ui/MagneticButton';
import { formatPrice } from '../utils/pricing';
import { scrollToTarget } from '../utils/scroll';

/**
 * Closing editorial moment: all five cans lined up over frosted ice,
 * one clear line of copy, and one direct buy button.
 */
export function ClosingLineup({ flavors, activeFlavor, onSelectFlavor }) {
  const varietyBase =
    (flavors[0].pricePack12 / 12) * 3 +
    (flavors[1].pricePack12 / 12) * 3 +
    (flavors[2].pricePack12 / 12) * 2 +
    (flavors[3].pricePack12 / 12) * 2 +
    (flavors[4].pricePack12 / 12) * 2;

  return (
    <section
      aria-label="Complete lineup"
      className="relative overflow-hidden py-[var(--space-section)]"
      style={{
        background: `linear-gradient(180deg, ${activeFlavor.theme.darkBg} 0%, #0a0807 100%)`,
      }}
    >
      <div className="mx-auto max-w-6xl px-5 text-center lg:px-8">
        <h2
          className="font-display font-extrabold leading-[1.02] tracking-[-0.03em] text-white"
          style={{ fontSize: 'var(--text-h2)' }}
        >
          Keep the whole cooler stocked.
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-[var(--text-base)] text-[var(--ink-2)]">
          All five small-batch flavors, shipped cold in recyclable aluminum.
        </p>

        {/* All 5 cans lined up on a subtle frosted ice horizon */}
        <div className="relative mx-auto mt-12 pb-6">
          <div className="flex items-end justify-center gap-2 sm:gap-5">
            {flavors.map((f, idx) => {
              const offset = idx === 2 ? 'scale-105 z-10' : idx === 1 || idx === 3 ? 'scale-95 opacity-95' : 'scale-85 opacity-85 hidden sm:block';
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    onSelectFlavor(f);
                    scrollToTarget('#top');
                  }}
                  aria-label={`Inspect ${f.name}`}
                  className={`transition-transform duration-med ease-sola hover:-translate-y-2 ${offset}`}
                >
                  <CanVisual flavor={f} size="sm" showBadge={false} />
                </button>
              );
            })}
          </div>
          {/* Frosted ice shelf highlight */}
          <div
            className="mx-auto mt-2 h-px w-full max-w-2xl"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(220,240,255,0.45), transparent)',
            }}
          />
          <div
            className="pointer-events-none mx-auto h-10 w-full max-w-xl rounded-full blur-2xl"
            style={{ background: 'rgba(195, 228, 255, 0.14)' }}
          />
        </div>

        <div className="mt-6">
          <MagneticButton
            onClick={() => scrollToTarget('#builder')}
            className="px-7 py-3.5 text-[14px] font-bold shadow-[0_14px_38px_var(--shadow-tint)]"
            style={{
              backgroundColor: activeFlavor.theme.accent,
              color: activeFlavor.theme.buttonInk,
            }}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="tabular-price">
              Build a 12-pack · from {formatPrice(varietyBase)}
            </span>
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
