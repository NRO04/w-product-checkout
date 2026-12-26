import type { CheckoutFees } from "./checkout-fees";

export interface CheckoutItem {
  productId: string;
  quantity: number;
  unitPriceInCents: number;
  currency: string;
}

export interface CheckoutSummary extends CheckoutItem, CheckoutFees {
  subtotalInCents: number;
  totalInCents: number;
}

/**
 * Calculates how much the customer pays.
 *
 * @param item - Product, quantity and unit price.
 * @param fees - Charged once per purchase, not per unit.
 * @returns The item and the fees, with the subtotal and the total in cents.
 * @author Nicolas Rengifo
 */
export function calculateCheckoutSummary(item: CheckoutItem, fees: CheckoutFees): CheckoutSummary {
  const subtotalInCents = item.unitPriceInCents * item.quantity;

  return {
    ...item,
    ...fees,
    subtotalInCents,
    totalInCents: subtotalInCents + fees.baseFeeInCents + fees.deliveryFeeInCents,
  };
}
