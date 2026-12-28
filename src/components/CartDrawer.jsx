import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, Truck, CheckCircle2, Tag, RefreshCw } from 'lucide-react';
import { MagneticButton } from './ui/MagneticButton';
import {
  FREE_SHIP_THRESHOLD,
  PROMO_CODE,
  PROMO_DISCOUNT,
  SUBSCRIPTION_DISCOUNT,
  calculateLinePrice,
  formatPrice,
  roundMoney,
} from '../utils/pricing';
import { stopLenis, startLenis } from '../utils/scroll';
import { useIsMobile, useReducedMotionPreference } from '../utils/hooks';

export function CartDrawer({
  open,
  onClose,
  returnFocusRef,
  items,
  onUpdateQty,
  onToggleSubscription,
  onRemove,
  onClear,
  onAnnounce,
  activeFlavor,
}) {
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const isMobile = useIsMobile(768);
  const reduced = useReducedMotionPreference();

  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + calculateLinePrice(item) * item.qty, 0)
  );
  const discount = promoApplied ? roundMoney(subtotal * PROMO_DISCOUNT) : 0;
  const total = Math.max(0, roundMoney(subtotal - discount));
  const shipRemaining = Math.max(0, roundMoney(FREE_SHIP_THRESHOLD - subtotal));
  const shipProgress = Math.min(100, (subtotal / FREE_SHIP_THRESHOLD) * 100);

  // Focus trap, Escape handler, scroll lock, and return-focus on close
  useEffect(() => {
    if (!open) return;

    stopLenis();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 60);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      startLenis();
      window.removeEventListener('keydown', onKeyDown);
      returnFocusRef?.current?.focus();
    };
  }, [open, onClose, returnFocusRef]);

  const applyPromo = (e) => {
    e.preventDefault();
    if (promoInput.trim().toUpperCase() === PROMO_CODE) {
      setPromoApplied(true);
      setPromoError('');
      onAnnounce?.(`Promo code ${PROMO_CODE} applied for 10% off.`);
    } else {
      setPromoApplied(false);
      setPromoError(`Code not recognized. Try ${PROMO_CODE} for 10% off.`);
      onAnnounce?.(`Promo code not recognized. Try ${PROMO_CODE}.`);
    }
  };

  const handleDemoCheckout = () => {
    setConfirmedOrder({
      items: items.map((item) => ({
        ...item,
        unitPrice: calculateLinePrice(item),
      })),
      subtotal,
      discount,
      total,
      promoApplied,
      orderRef: `DEMO-${String(Date.now()).slice(-5)}`,
    });
    onClear();
    setPromoApplied(false);
    setPromoInput('');
    onAnnounce?.('Demo order confirmed. No payment was processed.');
  };

  const handleDismissConfirmation = () => {
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Dimmed backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[80] bg-black/72"
            aria-hidden="true"
          />

          {/* Desktop slide-over / Mobile bottom sheet */}
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-dialog-title"
            data-lenis-prevent
            initial={
              reduced
                ? { opacity: 0 }
                : isMobile
                  ? { y: '100%' }
                  : { x: '100%' }
            }
            animate={
              reduced
                ? { opacity: 1 }
                : isMobile
                  ? { y: 0 }
                  : { x: 0 }
            }
            exit={
              reduced
                ? { opacity: 0 }
                : isMobile
                  ? { y: '100%' }
                  : { x: '100%' }
            }
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={
              isMobile
                ? 'fixed inset-x-0 bottom-0 z-[90] flex max-h-[90svh] flex-col rounded-t-[28px] border-t border-white/15 bg-[#120e0d] pb-safe shadow-2xl'
                : 'fixed inset-y-0 right-0 z-[90] flex w-full max-w-md flex-col border-l border-white/15 bg-[#120e0d] shadow-2xl'
            }
          >
            {/* Mobile drag handle indicator */}
            {isMobile && (
              <div className="flex justify-center pt-3">
                <div className="h-1 w-10 rounded-full bg-white/25" aria-hidden="true" />
              </div>
            )}

            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/12 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2.5">
                <ShoppingBag
                  className="h-5 w-5"
                  style={{ color: activeFlavor.theme.accent }}
                  aria-hidden="true"
                />
                <h2 id="cart-dialog-title" className="font-display text-xl font-bold text-white">
                  Your Bag
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close bag"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-white/5 text-[var(--ink-2)] transition-colors hover:border-white/30 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free Shipping Progress Meter */}
            {!confirmedOrder && (
              <div className="border-b border-white/10 px-5 py-3.5 sm:px-6">
                <div className="flex items-center gap-2 text-[13px] text-[var(--ink-2)]">
                  <Truck
                    className="h-4 w-4 shrink-0"
                    style={{ color: activeFlavor.theme.accent }}
                    aria-hidden="true"
                  />
                  {shipRemaining === 0 ? (
                    <span className="font-semibold text-emerald-300">
                      Free chilled shipping unlocked.
                    </span>
                  ) : (
                    <span>
                      Add{' '}
                      <strong className="tabular-price text-white">
                        {formatPrice(shipRemaining)}
                      </strong>{' '}
                      for free chilled shipping
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-med ease-sola"
                    style={{
                      width: `${shipProgress}%`,
                      backgroundColor: activeFlavor.theme.accent,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {confirmedOrder ? (
                <div className="space-y-5">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-9 w-9 shrink-0 text-emerald-400" aria-hidden="true" />
                    <div>
                      <h3 className="font-display text-2xl font-bold text-white">
                        Demo order confirmed
                      </h3>
                      <p className="tabular-data text-[12px] text-[var(--ink-3)]">
                        Ref: {confirmedOrder.orderRef} · No payment processed
                      </p>
                    </div>
                  </div>

                  <p className="text-[14px] leading-relaxed text-[var(--ink-2)]">
                    This is a concept storefront demo. Here is a summary of what you selected:
                  </p>

                  <ul className="divide-y divide-white/10 rounded-2xl border border-white/12 bg-white/[0.03] px-4">
                    {confirmedOrder.items.map((item) => (
                      <li key={item.id} className="flex items-start justify-between gap-3 py-3 text-[14px]">
                        <div>
                          <div className="font-semibold text-white">
                            {item.qty}× {item.name}
                          </div>
                          <div className="text-[12px] text-[var(--ink-3)]">
                            {item.subscribed ? 'Subscribe, monthly (−20%)' : 'One-time purchase'}
                          </div>
                        </div>
                        <span className="tabular-price font-semibold text-white">
                          {formatPrice(item.unitPrice * item.qty)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="space-y-1.5 text-[14px]">
                    <div className="flex justify-between text-[var(--ink-3)]">
                      <span>Subtotal</span>
                      <span className="tabular-price">{formatPrice(confirmedOrder.subtotal)}</span>
                    </div>
                    {confirmedOrder.promoApplied && (
                      <div className="flex justify-between text-emerald-300">
                        <span>Promo ({PROMO_CODE})</span>
                        <span className="tabular-price">−{formatPrice(confirmedOrder.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold text-white">
                      <span>Total (Demo)</span>
                      <span className="tabular-price">{formatPrice(confirmedOrder.total)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDismissConfirmation}
                    className="flex min-h-[44px] w-full items-center justify-center rounded-full bg-white text-[14px] font-bold text-[#120806] transition hover:opacity-90"
                  >
                    Done
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/12 bg-white/5 text-[var(--ink-3)]">
                    <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-4 font-serif text-xl font-bold text-white">Your bag is empty</p>
                  <p className="mt-1.5 max-w-xs text-[14px] text-[var(--ink-3)]">
                    Add a 12-pack or mix a custom crate to get started.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {items.map((item) => {
                    const lineUnit = calculateLinePrice(item);
                    const baseUnit = roundMoney(item.basePrice ?? item.price);
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-white/12 bg-white/[0.03] p-4"
                      >
                        <div className="flex items-start gap-3.5">
                          <div
                            className="h-14 w-10 shrink-0 rounded-lg border border-white/20"
                            style={{
                              background: `linear-gradient(180deg, ${item.color}, #120806)`,
                            }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="font-semibold text-white">{item.name}</div>
                                <div className="mt-0.5 text-[12px] text-[var(--ink-3)]">
                                  {item.subtitle}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemove(item.id)}
                                aria-label={`Remove ${item.name} from bag`}
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--ink-3)] transition-colors hover:bg-white/10 hover:text-rose-300"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            {/* Subscription status & inline toggle */}
                            <button
                              type="button"
                              onClick={() => onToggleSubscription(item.id)}
                              aria-pressed={Boolean(item.subscribed)}
                              className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 text-[12px] font-medium text-[var(--ink-2)] transition-colors hover:border-white/30 hover:text-white"
                            >
                              <RefreshCw className="h-3 w-3" aria-hidden="true" />
                              <span>
                                {item.subscribed
                                  ? 'Subscribe, monthly · Switch to one-time'
                                  : `One-time · Switch to monthly (−${SUBSCRIPTION_DISCOUNT * 100}%)`}
                              </span>
                            </button>

                            <div className="mt-3 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-1 rounded-full border border-white/16 bg-black/35">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.id, -1)}
                                  aria-label={`Decrease quantity of ${item.name}`}
                                  className="flex h-11 w-11 items-center justify-center text-[var(--ink-2)] hover:text-white"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <span
                                  className="tabular-price min-w-[22px] text-center text-[14px] font-bold text-white"
                                  aria-live="polite"
                                >
                                  {item.qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.id, 1)}
                                  aria-label={`Increase quantity of ${item.name}`}
                                  className="flex h-11 w-11 items-center justify-center text-[var(--ink-2)] hover:text-white"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>

                              <div className="text-right">
                                <div className="tabular-price text-[15px] font-bold text-white">
                                  {formatPrice(lineUnit * item.qty)}
                                </div>
                                {item.subscribed && (
                                  <div className="tabular-price text-[12px] text-[var(--ink-4)] line-through">
                                    {formatPrice(baseUnit * item.qty)}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer totals */}
            {items.length > 0 && !confirmedOrder && (
              <div className="space-y-4 border-t border-white/12 px-5 py-4 sm:px-6">
                <form onSubmit={applyPromo} className="flex gap-2">
                  <div className="relative flex-1">
                    <label htmlFor="cart-promo-input" className="sr-only">
                      Promo code
                    </label>
                    <Tag
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-4)]"
                      aria-hidden="true"
                    />
                    <input
                      id="cart-promo-input"
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder={`Promo code (${PROMO_CODE})`}
                      className="min-h-[44px] w-full rounded-full border border-white/16 bg-white/5 pl-10 pr-4 text-[14px] text-white placeholder:text-[var(--ink-4)] focus:border-white/40 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-full border border-white/20 bg-white/10 px-5 text-[13px] font-bold text-white transition hover:bg-white/20"
                  >
                    Apply
                  </button>
                </form>

                {promoError && (
                  <p className="text-[12px] text-rose-300" role="alert">
                    {promoError}
                  </p>
                )}
                {promoApplied && (
                  <p className="text-[12px] font-semibold text-emerald-300">
                    Code {PROMO_CODE} applied — 10% off.
                  </p>
                )}

                <div className="space-y-1.5 text-[14px]">
                  <div className="flex justify-between text-[var(--ink-3)]">
                    <span>Subtotal</span>
                    <span className="tabular-price">{formatPrice(subtotal)}</span>
                  </div>
                  {promoApplied && (
                    <div className="flex justify-between text-emerald-300">
                      <span>Discount (10%)</span>
                      <span className="tabular-price">−{formatPrice(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold text-white">
                    <span>Estimated total</span>
                    <span className="tabular-price">{formatPrice(total)}</span>
                  </div>
                </div>

                <MagneticButton
                  onClick={handleDemoCheckout}
                  className="w-full py-3.5 text-[14px] font-bold"
                  style={{
                    backgroundColor: activeFlavor.theme.accent,
                    color: activeFlavor.theme.buttonInk,
                  }}
                >
                  Checkout (demo)
                </MagneticButton>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
