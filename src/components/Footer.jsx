import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { FLAVOR_RANGES } from '../data/flavors';
import { PROMO_CODE } from '../utils/pricing';
import { scrollToTarget } from '../utils/scroll';
import { MagneticButton } from './ui/MagneticButton';

export function Footer({ flavors, activeFlavor, onSelectFlavor, onAnnounce }) {
  const [email, setEmail] = useState('');
  const [joined, setJoined] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setJoined(true);
    setEmail('');
    onAnnounce?.(`Added to the concept newsletter list. Code ${PROMO_CODE} saves 10%.`);
  };

  const handleFlavorLink = (f) => {
    onSelectFlavor(f);
    scrollToTarget('#top');
  };

  const handleSectionLink = (e, href) => {
    e.preventDefault();
    scrollToTarget(href);
  };

  return (
    <footer className="relative overflow-hidden border-t border-white/12 bg-[#0a0807] pt-16 sm:pt-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="grid grid-cols-1 gap-12 pb-12 lg:grid-cols-12">
          {/* Newsletter */}
          <div className="lg:col-span-6">
            <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              Stay in the loop
            </span>
            <h3 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Early access to seasonal drops.
            </h3>

            {joined ? (
              <div className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-5 text-[14px] font-semibold text-emerald-300">
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Added (demo). Code {PROMO_CODE} saves 10%.</span>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="mt-5 flex max-w-md flex-col gap-3 sm:flex-row"
              >
                <label htmlFor="footer-email-input" className="sr-only">
                  Email address
                </label>
                <input
                  id="footer-email-input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-[44px] flex-1 rounded-full border border-white/18 bg-white/5 px-5 text-[15px] text-white placeholder:text-[var(--ink-4)] focus:border-white/45 focus:outline-none"
                />
                <MagneticButton
                  type="submit"
                  className="px-6 py-3 text-[14px] font-bold"
                  style={{
                    backgroundColor: activeFlavor.theme.accent,
                    color: activeFlavor.theme.buttonInk,
                  }}
                >
                  Join
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </MagneticButton>
              </form>
            )}
          </div>

          {/* Real working columns only — zero dead links */}
          <div className="grid grid-cols-2 gap-8 lg:col-span-6">
            <div>
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                Flavors
              </h4>
              <ul className="mt-3 flex flex-col">
                {flavors.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => handleFlavorLink(f)}
                      className="flex min-h-[44px] items-center text-[15px] text-[var(--ink-2)] transition-colors hover:text-white"
                    >
                      {f.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                Explore
              </h4>
              <ul className="mt-3 flex flex-col">
                {[
                  { label: 'Flavor lineup', href: '#flavors' },
                  { label: 'Inside the can', href: '#inside' },
                  { label: 'Sugar & fizz', href: '#craft' },
                  { label: 'Build a 12-pack', href: '#builder' },
                  { label: 'Tasting notes', href: '#reviews' },
                ].map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(e) => handleSectionLink(e, link.href)}
                      className="flex min-h-[44px] items-center text-[15px] text-[var(--ink-2)] transition-colors hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Honest concept note & serve range */}
        <div className="flex flex-col items-start justify-between gap-2 border-t border-white/10 py-6 text-[13px] text-[var(--ink-3)] sm:flex-row sm:items-center">
          <span>
            © {new Date().getFullYear()} SOLA · Concept project with placeholder reviews and demo checkout.
          </span>
          <span className="tabular-price">Best served at {FLAVOR_RANGES.serveTemp}</span>
        </div>

        {/* Properly fitted full-width display wordmark — never cropped on right */}
        <div className="select-none overflow-hidden pb-3 text-center" aria-hidden="true">
          <div
            className="mx-auto w-full font-display font-extrabold leading-[0.82] tracking-[-0.04em]"
            style={{
              fontSize: 'clamp(4.2rem, 19vw, 15.5rem)',
              background: `linear-gradient(180deg, rgba(255,255,255,0.18) 0%, ${activeFlavor.theme.primary}20 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            SOLA
          </div>
        </div>
      </div>
    </footer>
  );
}
