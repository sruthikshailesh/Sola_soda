import React from 'react';
import { ShoppingBag, Zap, RotateCcw } from 'lucide-react';
import { CanVisual } from './ui/CanVisual';
import { DragSurface } from './ui/DragSurface';
import { MagneticButton } from './ui/MagneticButton';
import { cn } from '../utils/cn';
import { calculateFlavorPackPrice, formatPriceShort } from '../utils/pricing';
import { useAnchor } from '../stage/store';

const WORD = 'font-display font-extrabold leading-[0.8] tracking-[-0.055em]';

export function HeroSection({
  flavors, activeFlavor, stageReady, onSelectFlavor, onCrackOpen, onSealCan, isOpen, onAddPack,
}) {
  const anchor = useAnchor('hero');
  const t = activeFlavor.theme;
  const price = formatPriceShort(calculateFlavorPackPrice(activeFlavor, false));

  return (
    <section id="top" className="relative h-[100svh] min-h-[620px] w-full overflow-x-clip">
      <div className="section-bg overflow-hidden" style={{ backgroundColor: t.darkBg }}>
        {flavors.map((f) => (
          <div
            key={f.id}
            className="absolute inset-0 transition-opacity duration-slow"
            style={{
              opacity: f.id === activeFlavor.id ? 1 : 0,
              background: `radial-gradient(ellipse 62% 78% at 50% 54%, ${f.id === 'midnight-cola' ? '#8a4a12' : f.theme.primary} 0%, ${f.id === 'midnight-cola' ? '#3a1d08' : f.theme.labelBgBottom} 46%, ${f.theme.darkBg} 100%)`,
            }}
          />
        ))}
        {/* The headline stands behind the can. Real text for everyone, split around the product on wide screens. */}
        <h1
          className={cn(WORD, 'absolute inset-x-0 top-[13svh] text-center text-[min(17.4vw,15svh)] text-white lg:top-[47%] lg:flex lg:-translate-y-1/2 lg:justify-between lg:px-[3.5vw]')}
          style={{ '--hero': 'var(--text-hero)' }}
        >
          <span className="lg:[font-size:var(--hero)]">Big</span>{' '}
          <span className="lg:[font-size:var(--hero)]">fizz</span>
        </h1>
      </div>

      <DragSurface
        ref={anchor}
        label={`3D ${activeFlavor.name} can. Drag sideways to turn it.`}
        className="absolute left-1/2 top-[27svh] h-[min(41svh,calc(73svh-235px))] w-[78vw] -translate-x-1/2 lg:top-[13.5svh] lg:h-[70svh] lg:w-[34vw]"
      >
        {!stageReady && (
          <div className="flex h-full items-center justify-center">
            <CanVisual flavor={activeFlavor} size="lg" />
          </div>
        )}
      </DragSurface>

      <div className="section-content pointer-events-none flex h-full flex-col justify-end px-5 pb-5 lg:px-10 lg:pb-9">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="pointer-events-auto mx-auto max-w-[23rem] text-center lg:mx-0 lg:text-left">
            <p className="text-[length:var(--text-lg)] font-medium leading-snug text-white">{activeFlavor.tagline}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <MagneticButton
                onClick={isOpen ? () => onAddPack(activeFlavor) : onCrackOpen}
                className="px-4 py-3 text-[14px] font-bold min-[360px]:px-6 min-[360px]:text-[15px]"
                style={{ backgroundColor: t.flood, color: t.buttonInk }}
              >
                {isOpen ? <ShoppingBag className="h-4 w-4" /> : <Zap className="h-4 w-4" />}
                {isOpen ? `Add 12-pack, ${price}` : 'Crack it open'}
              </MagneticButton>
              <button
                type="button"
                onClick={isOpen ? onSealCan : () => onAddPack(activeFlavor)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/35 px-4 text-[14px] min-[360px]:px-5 min-[360px]:text-[15px] font-semibold text-white transition-colors hover:border-white hover:bg-white/10"
              >
                {isOpen ? <RotateCcw className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                {isOpen ? 'Seal it again' : `12-pack, ${price}`}
              </button>
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label="Choose a flavor"
            className="pointer-events-auto flex items-center justify-center gap-1 lg:flex-col lg:items-end lg:gap-0"
          >
            {flavors.map((f) => {
              const on = f.id === activeFlavor.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={f.name}
                  onClick={() => onSelectFlavor(f)}
                  className={cn(
                    'group flex min-h-[44px] min-w-[44px] items-center justify-center gap-3 rounded-full font-semibold transition-colors lg:min-h-[38px] lg:justify-end',
                    on ? 'text-white' : 'text-white/65 hover:text-white'
                  )}
                >
                  <span className="hidden text-[15px] lg:inline">{f.name}</span>
                  <span
                    className={cn(
                      'rounded-full border-2 transition-all duration-med ease-sola',
                      on ? 'h-7 w-7 border-white' : 'h-5 w-5 border-white/40 group-hover:border-white'
                    )}
                    style={{ backgroundColor: f.id === 'midnight-cola' ? '#3b1c0a' : f.theme.primary }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
