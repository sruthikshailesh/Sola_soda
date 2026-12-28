/**
 * Single source of truth for SOLA pricing, pack IDs, and promotions.
 */
export const PACK_SIZE = 12;
export const SUBSCRIPTION_DISCOUNT = 0.2;
export const PROMO_CODE = 'FIZZ10';
export const PROMO_DISCOUNT = 0.1;
export const FREE_SHIP_THRESHOLD = 45;

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function formatPrice(amount) {
  return `$${roundMoney(amount).toFixed(2)}`;
}

export function formatPriceShort(amount) {
  const rounded = roundMoney(amount);
  return Number.isInteger(rounded) ? `$${rounded}` : `$${rounded.toFixed(2)}`;
}

/**
 * Computes exact price for a single-flavor 12-pack (one-time or monthly subscription).
 */
export function calculateFlavorPackPrice(flavor, subscribed = false) {
  const base = roundMoney(flavor.pricePack12);
  if (!subscribed) return base;
  return roundMoney(base * (1 - SUBSCRIPTION_DISCOUNT));
}

/**
 * Computes weighted price for a custom mixed 12-pack based on the actual flavors inside it.
 * If 12 cans of a $36 flavor are selected, the base price is exactly $36.00 (never hardcoded $38).
 */
export function calculateCustomPackPrice(counts, flavors, subscribed = false) {
  const totalSelected = flavors.reduce((sum, f) => sum + (counts[f.id] || 0), 0);
  if (totalSelected === 0) return 0;

  const weighted = flavors.reduce((sum, f) => {
    const qty = counts[f.id] || 0;
    return sum + (f.pricePack12 / PACK_SIZE) * qty;
  }, 0);

  // If partially filled, return the running price of selected cans; at 12 cans this equals exact pack price.
  const base = roundMoney(weighted);
  if (!subscribed) return base;
  return roundMoney(base * (1 - SUBSCRIPTION_DISCOUNT));
}

export function calculatePerCan(packPrice, count = PACK_SIZE) {
  if (!count) return 0;
  return roundMoney(packPrice / count);
}

/**
 * Collision-proof canonical cart ID for custom crates using sorted flavor IDs and explicit delimiters.
 * Prevents collisions like 1/1/10/0/0 vs 11/1/0/0/0.
 */
export function buildCustomPackId(counts, flavors, subscribed = false) {
  const parts = [...flavors]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((f) => `${f.id}:${counts[f.id] || 0}`)
    .join('|');
  return `custom-12|${subscribed ? 'sub' : 'once'}|${parts}`;
}

export function buildFlavorPackId(flavorId, subscribed = false) {
  return `pack-12|${subscribed ? 'sub' : 'once'}|${flavorId}`;
}

export function calculateLinePrice(item) {
  const base = roundMoney(item.basePrice ?? item.price);
  return item.subscribed ? roundMoney(base * (1 - SUBSCRIPTION_DISCOUNT)) : base;
}
