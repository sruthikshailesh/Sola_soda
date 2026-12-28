import React from 'react';
import { cn } from '../../utils/cn';

/**
 * Crisp 2D aluminum can artwork where the SOLA wordmark always fits inside the label width
 * across all five flavors and container sizes (zero clipping).
 */
export function CanVisual({ flavor, size = 'md', className = '', showBadge = true }) {
  const dims =
    size === 'lg'
      ? { wrap: 'w-[184px] sm:w-[216px]', body: 'h-[300px] sm:h-[352px]', rim: 'w-[138px] sm:w-[162px]', neck: 'w-[162px] sm:w-[192px]', base: 'w-[150px] sm:w-[178px]', logo: 'text-[42px] sm:text-[50px]', emblem: 'h-20 w-20 sm:h-24 sm:w-24', name: 'text-xl sm:text-2xl', pill: 'text-[12px]' }
      : size === 'sm'
        ? { wrap: 'w-[104px]', body: 'h-[164px]', rim: 'w-[78px]', neck: 'w-[92px]', base: 'w-[84px]', logo: 'text-[24px]', emblem: 'h-11 w-11', name: 'text-[12px]', pill: 'text-[12px]' }
        : { wrap: 'w-[132px]', body: 'h-[214px]', rim: 'w-[98px]', neck: 'w-[116px]', base: 'w-[108px]', logo: 'text-[30px]', emblem: 'h-14 w-14', name: 'text-[14px]', pill: 'text-[12px]' };

  return (
    <div className={cn('relative mx-auto flex flex-col items-center select-none', dims.wrap, className)}>
      {/* Top metallic chime rim */}
      <div
        className={cn('h-2.5 rounded-t-full', dims.rim)}
        style={{ background: 'linear-gradient(90deg, #8b949e 0%, #f7fafc 36%, #d0d7df 65%, #767f89 100%)' }}
      />
      {/* Tapered neck shoulder */}
      <div
        className={cn('h-2.5 rounded-t-md', dims.neck)}
        style={{ background: 'linear-gradient(90deg, #98a1ab 0%, #eff4f8 38%, #c7cfd8 68%, #77808a 100%)' }}
      />
      {/* Painted cylindrical body */}
      <div
        className={cn(
          'relative flex w-full flex-col items-center justify-between overflow-hidden rounded-[10px] border border-white/20 px-2.5 py-4 text-center shadow-[0_24px_55px_rgba(0,0,0,0.45)]',
          dims.body
        )}
        style={{
          background: `linear-gradient(180deg, ${flavor.theme.labelBgTop} 0%, ${flavor.id === 'midnight-cola' ? '#19110B' : flavor.theme.primary} 56%, ${flavor.theme.labelBgBottom} 100%)`,
        }}
      >
        {/* Soft cylindrical light wrap */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(0,0,0,0.32) 0%, rgba(255,255,255,0.22) 24%, rgba(255,255,255,0.03) 56%, rgba(0,0,0,0.34) 100%)',
          }}
        />
        {/* Metallic foil hairline trim */}
        <div className="pointer-events-none absolute inset-x-0 top-2.5 h-[2px] opacity-70" style={{ backgroundColor: flavor.theme.labelBand }} />
        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 h-[2px] opacity-70" style={{ backgroundColor: flavor.theme.labelBand }} />

        <div className="relative z-10 w-full">
          {size !== 'sm' && (
            <div className="tabular-data text-[12px] font-medium tracking-[0.12em] text-white/85">
              NO. {flavor.number}
            </div>
          )}
          <div
            className={cn(
              'mt-0.5 whitespace-nowrap font-display font-extrabold leading-none tracking-[-0.04em] text-white',
              dims.logo
            )}
          >
            SOLA
          </div>
        </div>

        {/* Flavor botanical emblem */}
        <div
          className={cn('relative z-10 flex items-center justify-center rounded-full border-2 shadow-md', dims.emblem)}
          style={{
            borderColor: flavor.theme.labelBand,
            background: `radial-gradient(circle at 35% 32%, ${flavor.theme.accent}, ${flavor.theme.primary} 55%, ${flavor.theme.labelBgBottom})`,
          }}
        >
          <div className="h-[34%] w-[34%] rounded-full border border-white/60 bg-white/25" />
        </div>

        <div className="relative z-10 w-full">
          <div className={cn('font-serif font-bold leading-tight text-white', dims.name)}>
            {flavor.name}
          </div>
          {showBadge && size === 'lg' && (
            <div className={cn('mt-2 inline-block rounded-full bg-black/35 px-3 py-0.5 tabular-data font-medium text-white/95', dims.pill)}>
              {flavor.stats.calories} cal · {flavor.stats.sugar} g
            </div>
          )}
        </div>
      </div>
      {/* Bottom metallic base */}
      <div
        className={cn('h-2.5 rounded-b-lg', dims.base)}
        style={{ background: 'linear-gradient(90deg, #7d8590 0%, #e5ebf2 38%, #bfc7d0 68%, #676f78 100%)' }}
      />
    </div>
  );
}
