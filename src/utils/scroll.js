/**
 * Shared Lenis scroll coordinator so all anchor links, deep links, and programmatic
 * jumps use one scroll engine with proper fixed-navbar offset and reduced-motion support.
 */
let lenisInstance = null;

// Every section starts with enough padding to clear the floating navbar
export const NAV_OFFSET = 0;

export function setLenisInstance(instance) {
  lenisInstance = instance;
}

export function stopLenis() {
  lenisInstance?.stop();
}

export function startLenis() {
  lenisInstance?.start();
}

export function isReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Smoothly scrolls to a selector (e.g. '#flavors'), element, or Y position.
 */
export function scrollToTarget(target, { offset = NAV_OFFSET, immediate = false } = {}) {
  if (typeof window === 'undefined') return;
  const useImmediate = immediate || isReducedMotion();

  if (typeof target === 'number') {
    if (lenisInstance) {
      lenisInstance.scrollTo(target, { immediate: useImmediate });
    } else {
      window.scrollTo({ top: target, behavior: useImmediate ? 'auto' : 'smooth' });
    }
    return;
  }

  const el =
    typeof target === 'string'
      ? target === '#top'
        ? document.documentElement
        : document.querySelector(target)
      : target;

  if (!el) return;

  if (target === '#top') {
    if (lenisInstance) {
      lenisInstance.scrollTo(0, { immediate: useImmediate });
    } else {
      window.scrollTo({ top: 0, behavior: useImmediate ? 'auto' : 'smooth' });
    }
    return;
  }

  if (lenisInstance) {
    lenisInstance.scrollTo(el, { offset, immediate: useImmediate });
  } else {
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY + offset);
    window.scrollTo({ top, behavior: useImmediate ? 'auto' : 'smooth' });
  }
}
