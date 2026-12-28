import React, { useEffect, useState } from 'react';
import { CanVisual } from './ui/CanVisual';
import { cn } from '../utils/cn';
import { stage, useAnchor, pinProgress, range } from '../stage/store';

/** Pinned: the label swings open to show the drink, then each ingredient steps forward. */
export function InsideTheCan({ activeFlavor, pinned, stageOk }) {
  const sectionRef = useAnchor('insideSection');
  const canRef = useAnchor('inside');
  const items = activeFlavor.ingredientDetails;
  const [step, setStep] = useState(0);
  const t = activeFlavor.theme;

  useEffect(() => {
    if (!pinned) return;
    const onScroll = () => {
      const p = range(pinProgress(stage.anchors.get('insideSection')), 0.16, 0.96);
      setStep(Math.min(items.length - 1, Math.floor(p * items.length)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [pinned, items.length]);

  return (
    <section id="inside" ref={sectionRef} className="relative" style={pinned ? { height: '330vh' } : undefined}>
      <div
        className="section-bg"
        style={{ backgroundColor: t.darkBg }}
      />
      <div
        aria-hidden="true"
        className={pinned ? 'sticky top-0 z-0 h-[100svh]' : 'absolute inset-0 z-0'}
        style={{ background: `radial-gradient(ellipse 50% 65% at 32% 52%, ${t.labelBgBottom}, transparent 100%)` }}
      />
      <div className={cn('w-full overflow-clip', pinned ? 'sticky top-0 z-20 -mt-[100svh] h-[100svh]' : 'py-[var(--space-section)]')}>
        <div className="mx-auto grid h-full max-w-[1500px] grid-rows-[46svh_1fr] lg:grid-cols-[1.12fr_1fr] lg:grid-rows-1">
          <div ref={canRef} className="mt-[9svh] h-[37svh] w-full lg:mt-[10svh] lg:h-[84svh]">
            {!stageOk && (
              <div className="flex h-full items-center justify-center">
                <CanVisual flavor={activeFlavor} size="lg" />
              </div>
            )}
          </div>

          <div className="section-content flex flex-col px-5 pt-3 lg:justify-center lg:pr-12 lg:pt-10">
            <h2
              className="font-display font-extrabold leading-[0.94] tracking-[-0.045em]"
              style={{ fontSize: 'var(--text-h2)' }}
            >
              Five things in here, that’s it
            </h2>

            {/* Phones show one ingredient at a time; larger screens keep the whole list in view */}
            <ol className="mt-5 lg:mt-9">
              {items.map((item, i) => {
                const on = !pinned || i === step;
                return (
                  <li
                    key={item.name}
                    aria-current={(pinned && on) || undefined}
                    className={cn('transition-opacity duration-med lg:block', !on && 'hidden lg:opacity-45', !pinned && 'mb-5')}
                  >
                    <h3
                      className="font-serif text-[1.6rem] font-semibold leading-tight transition-colors duration-med lg:text-[clamp(1.4rem,2vw,2rem)]"
                      style={{ color: on ? t.flood : '#fff' }}
                    >
                      {item.name}
                    </h3>
                    <div className={cn('grid transition-[grid-template-rows] duration-med ease-sola', on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                      <p className="max-w-[30rem] overflow-hidden text-[length:var(--text-base)] leading-relaxed text-[var(--ink-2)]">
                        <span className="block pb-4 pt-1.5">{item.detail}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
            {pinned && (
              <div className="mt-1 flex gap-1.5 lg:hidden" aria-hidden="true">
                {items.map((it, i) => (
                  <span key={it.name} className="h-1 flex-1 rounded-full" style={{ backgroundColor: i <= step ? t.flood : 'rgba(255,255,255,0.2)' }} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
