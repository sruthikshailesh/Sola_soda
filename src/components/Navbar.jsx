import React, { useEffect, useState, useRef } from 'react';
import { ShoppingBag, Volume2, VolumeX, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../utils/cn';
import { scrollToTarget, stopLenis, startLenis } from '../utils/scroll';
import { PROMO_CODE } from '../utils/pricing';
import { useReducedMotionPreference } from '../utils/hooks';

const NAV_LINKS = [
  { label: 'Flavors', href: '#flavors' },
  { label: 'Inside', href: '#inside' },
  { label: 'Craft', href: '#craft' },
  { label: 'Build Pack', href: '#builder' },
  { label: 'Reviews', href: '#reviews' },
];

export function Navbar({
  flavors,
  activeFlavor,
  onSelectFlavor,
  cartCount,
  onOpenCart,
  cartButtonRef,
  soundEnabled,
  onToggleSound,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef(null);
  const menuPanelRef = useRef(null);
  const reduced = useReducedMotionPreference();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Lock background scroll & support Escape close for mobile menu
  useEffect(() => {
    if (!menuOpen) return;
    stopLenis();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    // Focus first focusable link inside menu
    const timer = setTimeout(() => {
      menuPanelRef.current?.querySelector('a, button')?.focus();
    }, 50);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      startLenis();
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleNavClick = (e, href) => {
    e.preventDefault();
    setMenuOpen(false);
    scrollToTarget(href);
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:px-6 sm:pt-4">
        <nav
          aria-label="Primary navigation"
          className={cn(
            'sola-nav-surface flex w-full max-w-6xl items-center justify-between rounded-full px-3.5 py-1.5 transition-shadow duration-med ease-sola sm:px-5',
            scrolled ? 'shadow-[0_14px_40px_rgba(0,0,0,0.5)] border-white/18' : 'border-white/10'
          )}
        >
          {/* Brand */}
          <a
            href="#top"
            onClick={(e) => handleNavClick(e, '#top')}
            className="flex min-h-[44px] items-center gap-2 px-1 font-display text-xl font-extrabold tracking-[-0.04em] text-white"
          >
            <span
              className="h-2.5 w-2.5 rounded-full transition-colors duration-slow"
              style={{ backgroundColor: activeFlavor.theme.primary }}
            />
            SOLA
          </a>

          {/* Desktop Links */}
          <div className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="flex min-h-[44px] items-center text-[13px] font-semibold tracking-[0.04em] text-[var(--ink-2)] transition-colors duration-fast hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Sound toggle */}
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[var(--ink-2)] transition-colors duration-fast hover:border-white/25 hover:text-white"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            {/* Cart Button */}
            <button
              ref={cartButtonRef}
              type="button"
              onClick={onOpenCart}
              aria-label={`Open bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 text-[13px] font-bold text-[#120806] transition-transform duration-fast hover:scale-[1.02] active:scale-95"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              <span
                className="tabular-price flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[12px] font-bold text-white transition-colors duration-slow"
                style={{ backgroundColor: activeFlavor.theme.labelBgBottom }}
              >
                {cartCount}
              </span>
            </button>

            {/* Mobile menu trigger */}
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label="Open menu"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition-colors hover:bg-white/10 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </nav>
      </header>

      {/* Accessible Full-Screen Mobile Navigation Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            ref={menuPanelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            data-lenis-prevent
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[85] flex flex-col justify-between overflow-y-auto bg-[#0D0A09]/98 px-6 pb-safe pt-5 md:hidden"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-display text-2xl font-extrabold tracking-[-0.04em] text-white">
                  SOLA
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    menuBtnRef.current?.focus();
                  }}
                  aria-label="Close menu"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-10 flex flex-col divide-y divide-white/10">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    className="flex min-h-[56px] items-center justify-between font-display text-3xl font-bold text-white transition-colors hover:text-[var(--accent-bright)]"
                  >
                    <span>{link.label}</span>
                  </a>
                ))}
              </div>

              {/* Flavor picker inside mobile menu */}
              <div className="mt-8">
                <div className="mb-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                  Pick a flavor
                </div>
                <div role="radiogroup" aria-label="Choose flavor" className="grid grid-cols-1 gap-2">
                  {flavors.map((f) => {
                    const active = f.id === activeFlavor.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          onSelectFlavor(f);
                          setMenuOpen(false);
                          scrollToTarget('#top');
                        }}
                        className={cn(
                          'flex min-h-[48px] items-center justify-between rounded-2xl border px-4 text-left transition-colors',
                          active
                            ? 'border-white/35 bg-white/10 text-white'
                            : 'border-white/10 bg-white/[0.03] text-[var(--ink-2)]'
                        )}
                      >
                        <span className="flex items-center gap-3 font-medium">
                          <span
                            className="h-3.5 w-3.5 rounded-full"
                            style={{ backgroundColor: f.theme.primary }}
                          />
                          {f.name}
                        </span>
                        <span className="tabular-price text-[13px] text-[var(--ink-3)]">
                          ${f.pricePack12.toFixed(0)} / 12
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={soundEnabled}
                className="flex min-h-[44px] items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-4 text-sm font-medium text-white"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                <span>{soundEnabled ? 'Sound on' : 'Sound off'}</span>
              </button>
              <span className="text-[12px] text-[var(--ink-3)]">Code: {PROMO_CODE}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function PromoRibbon({ activeFlavor }) {
  return (
    <div className="relative z-20 flex min-h-[34px] items-center justify-center px-4 pt-[72px] text-center text-[12px] font-medium text-[var(--ink-2)] sm:pt-[80px]">
      <span>
        Free chilled shipping over $45 · Code{' '}
        <strong className="font-bold text-white" style={{ color: activeFlavor.theme.accent }}>
          {PROMO_CODE}
        </strong>{' '}
        for 10% off
      </span>
    </div>
  );
}
