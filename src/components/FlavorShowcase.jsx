import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { CanVisual } from './ui/CanVisual';
import { DragSurface } from './ui/DragSurface';
import { MagneticButton } from './ui/MagneticButton';
import { cn } from '../utils/cn';
import { calculateFlavorPackPrice, formatPriceShort } from '../utils/pricing';
import { scrollToTarget } from '../utils/scroll';
import { stage, useAnchor } from '../stage/store';

const statsOf = (f) => [
  [`${f.stats.calories}`, 'calories'],
  [`${f.stats.sugar} g`, 'sugar'],
  [`${f.stats.fiber} g`, 'fiber'],
];

/** Pinned line-up. Scrolling turns the ring of cans, and the whole section takes the front can's color. */
export function FlavorShowcase({ flavors, chosenIndex, displayIndex, pinned, onAddPack }) {
  const sectionRef = useAnchor('ringSection');
  const ringRef = useAnchor('ring');

  if (!pinned) return <FlavorCards flavors={flavors} onAddPack={onAddPack} />;

  const shown = flavors[displayIndex];
  const ink = shown.theme.buttonInk;
  const price = formatPriceShort(calculateFlavorPackPrice(shown, false));

  const jumpTo = (i) => {
    const el = stage.anchors.get('ringSection');
    if (!el) return;
    const stop = (i - chosenIndex + flavors.length) % flavors.length;
    const travel = el.offsetHeight - window.innerHeight;
    scrollToTarget(el.offsetTop + (stop / (flavors.length - 1)) * travel);
  };

  return (
    <section id="flavors" ref={sectionRef} className="relative" style={{ height: '480vh' }}>
      <div className="section-bg" style={{ backgroundColor: shown.theme.flood }} />
      {/* Sticky boxes are their own stacking layers, so there is one behind the cans and one in front */}
      <div className="sticky top-0 z-0 h-[100svh] w-full overflow-clip" style={{ color: ink }}>
        <h2 className="absolute inset-x-0 top-[12svh] px-4 text-center font-display font-extrabold leading-[0.86] tracking-[-0.05em] lg:top-[13svh] lg:whitespace-nowrap">
          <span key={shown.id} className="name-in inline-block text-[15vw] lg:text-[min(7.7vw,19svh)]">{shown.name}</span>
        </h2>
      </div>

      <div className="sticky top-0 z-20 -mt-[100svh] h-[100svh] w-full overflow-clip" style={{ color: ink }}>
        <DragSurface
          ref={ringRef}
          label={`3D line-up of five cans, ${shown.name} in front`}
          className="absolute left-1/2 top-[29svh] h-[42svh] w-[70vw] -translate-x-1/2 lg:top-[27svh] lg:h-[60svh] lg:w-[30vw]"
        />

        <div className="section-content pointer-events-none flex h-full flex-col justify-end px-5 pb-6 lg:px-10 lg:pb-9">
          <div className="grid items-end gap-4 lg:grid-cols-[1fr_minmax(15rem,26vw)_1fr]">
            <p key={shown.id} className="name-in mx-auto hidden max-w-[25rem] text-[length:var(--text-base)] font-medium leading-relaxed lg:mx-0 lg:block">
              {shown.description}
            </p>
            <nav aria-label="Flavors" className="pointer-events-auto order-last flex justify-center lg:order-none">
              {flavors.map((f, i) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => jumpTo(i)}
                  aria-current={i === displayIndex || undefined}
                  aria-label={`Go to ${f.name}`}
                  className="flex h-11 w-9 items-center justify-center"
                >
                  <span
                    className={cn('h-2.5 rounded-full transition-all duration-med ease-sola', i === displayIndex ? 'w-8' : 'w-2.5 opacity-35')}
                    style={{ backgroundColor: ink }}
                  />
                </button>
              ))}
            </nav>
            <div className="pointer-events-auto flex flex-col items-center gap-4 lg:items-end">
              <dl className="flex gap-6 lg:gap-7">
                {statsOf(shown).map(([v, l]) => (
                  <div key={l} className="flex flex-col-reverse text-center lg:text-right">
                    <dt className="text-[13px] font-semibold opacity-75">{l}</dt>
                    <dd className="tabular-price text-[1.7rem] font-extrabold leading-none">{v}</dd>
                  </div>
                ))}
              </dl>
              <MagneticButton
                onClick={() => onAddPack(shown)}
                className="px-6 py-3 text-[15px] font-bold"
                style={{ backgroundColor: ink, color: shown.theme.flood }}
              >
                <ShoppingBag className="h-4 w-4" />
                Add 12-pack, {price}
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Same content without scroll-driven motion, for reduced motion or when WebGL is unavailable. */
function FlavorCards({ flavors, onAddPack }) {
  return (
    <section id="flavors" className="relative">
      <div className="section-bg bg-[var(--bg-section)]" />
      <div className="section-content mx-auto max-w-7xl px-5 py-[var(--space-section)] lg:px-10">
        <h2 className="font-display font-extrabold leading-none tracking-[-0.04em]" style={{ fontSize: 'var(--text-h2)' }}>
          Five cold pours
        </h2>
        <ul className="no-scrollbar mt-10 flex snap-x gap-4 overflow-x-auto pb-4">
          {flavors.map((f) => (
            <li
              key={f.id}
              className="flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col rounded-[var(--radius-lg)] p-6"
              style={{ backgroundColor: f.theme.flood, color: f.theme.buttonInk }}
            >
              <CanVisual flavor={f} size="md" />
              <h3 className="mt-6 font-display text-2xl font-extrabold tracking-[-0.03em]">{f.name}</h3>
              <p className="mt-2 text-[15px] leading-relaxed">{f.tagline}</p>
              <p className="tabular-price mt-4 text-[14px] font-bold">{statsOf(f).map((s) => s.join(' ')).join(', ')}</p>
              <button
                type="button"
                onClick={() => onAddPack(f)}
                className="mt-5 min-h-[44px] rounded-full text-[15px] font-bold"
                style={{ backgroundColor: f.theme.buttonInk, color: f.theme.flood }}
              >
                Add 12-pack, {formatPriceShort(calculateFlavorPackPrice(f, false))}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
