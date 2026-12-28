import React from 'react';
import { useAnchor } from '../stage/store';

const SODA = { calories: 150, sugar: 39 };

/** One 3D sugar cube per gram, both piles at the same scale. */
export function SugarSection({ activeFlavor, stageOk }) {
  const a = useAnchor('sugarA');
  const b = useAnchor('sugarB');
  const s = activeFlavor.stats;
  const t = activeFlavor.theme;

  const rows = [
    ['Calories', `${s.calories}`, `${SODA.calories}`],
    ['Sugar', `${s.sugar} g`, `${SODA.sugar} g`],
    ['Prebiotic fiber', `${s.fiber} g`, 'None'],
    ['Real fruit juice', `${s.fruitPct}%`, 'None'],
  ];

  const Pile = ({ anchor, grams, label, strong }) => (
    <figure className="flex min-w-0 flex-1 flex-col">
      <div ref={anchor} className="h-[34svh] w-full lg:h-[52svh]">
        {!stageOk && (
          <div aria-hidden="true" className="mx-auto flex h-full max-w-[220px] flex-wrap-reverse content-start justify-center gap-1">
            {Array.from({ length: grams }, (_, i) => <span key={i} className="h-6 w-6 rounded-[3px] bg-white" />)}
          </div>
        )}
      </div>
      <figcaption className="section-content mt-4 text-center">
        <span
          className="tabular-price block text-[clamp(2.6rem,7vw,6rem)] font-extrabold leading-none tracking-[-0.04em]"
          style={{ color: strong ? t.flood : '#fff' }}
        >
          {grams} g
        </span>
        <span className="mt-2 block text-[length:var(--text-base)] font-medium text-[var(--ink-2)]">{label}</span>
      </figcaption>
    </figure>
  );

  return (
    <section id="craft" className="relative">
      <div className="section-bg" style={{ backgroundColor: t.sectionBg }} />
      <div className="mx-auto max-w-[1300px] px-5 py-[var(--space-section)] lg:px-10">
        <div className="section-content mx-auto max-w-4xl text-center">
          <h2 className="font-display font-extrabold leading-[0.94] tracking-[-0.045em]" style={{ fontSize: 'var(--text-h2)' }}>
            One cube, one gram of sugar
          </h2>
        </div>
        <div className="mt-6 flex gap-3 lg:gap-10">
          {Pile({ anchor: a, grams: s.sugar, label: `in a can of ${activeFlavor.name}`, strong: true })}
          {Pile({ anchor: b, grams: SODA.sugar, label: 'in a regular can of soda' })}
        </div>

        <table className="section-content mx-auto mt-16 w-full max-w-3xl text-left text-[length:var(--text-base)]">
          <thead className="text-[14px] text-[var(--ink-3)]">
            <tr>
              <th className="pb-3 font-medium">Per 355 mL can</th>
              <th className="pb-3 text-right font-medium">SOLA</th>
              <th className="pb-3 text-right font-medium">Regular soda</th>
            </tr>
          </thead>
          <tbody className="tabular-price">
            {rows.map(([k, x, y]) => (
              <tr key={k} className="border-t border-white/15">
                <th scope="row" className="py-3.5 font-medium">{k}</th>
                <td className="py-3.5 text-right text-lg font-extrabold" style={{ color: t.flood }}>{x}</td>
                <td className="py-3.5 text-right text-[var(--ink-2)]">{y}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
