import { useCallback } from 'react';

/**
 * Shared, mutable state for the single full-page 3D stage.
 *
 * Page sections register plain DOM elements here ("anchors"). Every frame the Director
 * reads their on-screen position and places 3D objects on top of them, so layout stays in CSS
 * and the 3D follows it at any screen size. Nothing here triggers a React render.
 */
export const stage = {
  anchors: new Map(),
  slotButtons: [],
  drag: { rot: 0, idleAt: 0, active: false },
  pointer: { x: 0, y: 0 },
  crack: { startedAt: -1, snapped: false, burst: false },
  isOpen: false,
  hoveredCan: -1,
};

export function useAnchor(name) {
  return useCallback(
    (el) => {
      if (el) stage.anchors.set(name, el);
      else stage.anchors.delete(name);
    },
    [name]
  );
}

export function startCrack() {
  stage.crack = { startedAt: performance.now(), snapped: false, burst: false };
}

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smooth = (t) => t * t * (3 - 2 * t);
export const range = (v, a, b) => clamp01((v - a) / (b - a));

/** 0 while `el` is a full viewport below, 1 once its top reaches the top of the screen. */
export function enterProgress(el) {
  if (!el) return 0;
  return clamp01(1 - el.getBoundingClientRect().top / window.innerHeight);
}

/** 0..1 through a tall section that has a sticky, screen-high child. */
export function pinProgress(el) {
  if (!el) return 0;
  const travel = Math.max(1, el.offsetHeight - window.innerHeight);
  return clamp01(-el.getBoundingClientRect().top / travel);
}

/** Holds on each stop, then moves quickly to the next one. */
export function steppedIndex(progress, count) {
  const raw = progress * (count - 1);
  const base = Math.min(count - 1, Math.floor(raw));
  return base + smooth(range(raw - base, 0.28, 0.72));
}
