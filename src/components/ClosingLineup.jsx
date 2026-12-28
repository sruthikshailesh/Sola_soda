import React from 'react';
import { CanVisual } from './ui/CanVisual';
import { MagneticButton } from './ui/MagneticButton';
import { scrollToTarget } from '../utils/scroll';
import { stage, useAnchor } from '../stage/store';

/** All five cans on ice, under one line and one button. */
export function ClosingLineup({ flavors, activeFlavor, onSelectFlavor, stageOk }) {
  const anchor = useAnchor('lineup');
  const t = activeFlavor.theme;

  return (
    <section aria-label="All five flavors" className="relative overflow-x-clip">
      <div className="section-bg" style={{ backgroundColor: t.flood }} />
      <div className="mx-auto max-w-[1500px] pt-[var(--space-section)]" style={{ color: t.buttonInk }}>
        <div className="section-content px-5 text-center">
          <h2 className="font-display font-extrabold leading-[0.92] tracking-[-0.05em]" style={{ fontSize: 'clamp(2.5rem, 7.4vw, 7.5rem)' }}>
            Fill the fridge
          </h2>
          <MagneticButton
            onClick={() => scrollToTarget('#builder')}
            className="mt-6 px-7 py-3.5 text-[15px] font-bold"
            style={{ backgroundColor: t.buttonInk, color: t.flood }}
          >
            Build a 12-pack
          </MagneticButton>
        </div>

        <div ref={anchor} className="relative mt-4 h-[44vw] max-h-[66svh] min-h-[165px] w-full">
          <div className="section-content mx-auto grid h-full w-[94%] grid-cols-5">
            {flavors.map((f, i) => (
              <button
                key={f.id}
                type="button"
                aria-label={`See ${f.name} up close`}
                onPointerEnter={() => (stage.hoveredCan = 100 + i)}
                onPointerLeave={() => (stage.hoveredCan = -1)}
                onFocus={() => (stage.hoveredCan = 100 + i)}
                onBlur={() => (stage.hoveredCan = -1)}
                onClick={() => {
                  onSelectFlavor(f);
                  scrollToTarget('#top');
                }}
                className="flex h-full items-end justify-center"
              >
                {!stageOk && <CanVisual flavor={f} size="sm" showBadge={false} className="max-w-full" />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
