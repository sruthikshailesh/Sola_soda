import React, { forwardRef, useRef } from 'react';
import { cn } from '../../utils/cn';
import { stage } from '../../stage/store';

/**
 * Transparent DOM area over a 3D can. Sideways drags turn the can;
 * vertical swipes are left alone so the page always scrolls.
 */
export const DragSurface = forwardRef(function DragSurface({ label, className, children }, ref) {
  const start = useRef(null);

  const move = (e) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (!stage.drag.active) {
      if (Math.abs(e.clientY - s.y) > 10 && Math.abs(e.clientY - s.y) > Math.abs(dx)) {
        start.current = null;
        return;
      }
      if (Math.abs(dx) < 6) return;
      stage.drag.active = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    stage.drag.rot = s.rot + dx * 0.011;
  };
  const end = () => {
    start.current = null;
    if (stage.drag.active) stage.drag.idleAt = performance.now();
    stage.drag.active = false;
  };

  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY, rot: stage.drag.rot };
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      style={{ touchAction: 'pan-y' }}
      className={cn('z-20 cursor-grab select-none active:cursor-grabbing', className)}
    >
      {children}
    </div>
  );
});
