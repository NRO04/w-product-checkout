export const MAX_UNITS_PER_PURCHASE = 10;

/**
 * Checks if a purchase can have that many units, whatever the stock is.
 *
 * @author Nicolas Rengifo
 */
export function isQuantityAllowed(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_UNITS_PER_PURCHASE;
}
