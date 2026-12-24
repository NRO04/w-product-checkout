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

/** The fees are charged once per purchase, not per unit. */
export function calculateCheckoutSummary(item: CheckoutItem, fees: CheckoutFees): CheckoutSummary {
  const subtotalInCents = item.unitPriceInCents * item.quantity;

  return {
    ...item,
    ...fees,
    subtotalInCents,
    totalInCents: subtotalInCents + fees.baseFeeInCents + fees.deliveryFeeInCents,
  };
}
