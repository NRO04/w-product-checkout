import type { CheckoutSummary } from "../../../domain/checkout-summary";

export interface CheckoutSummaryResponseDto {
  productId: string;
  quantity: number;
  unitPriceInCents: number;
  subtotalInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: string;
}

export function toCheckoutSummaryResponse(summary: CheckoutSummary): CheckoutSummaryResponseDto {
  return {
    productId: summary.productId,
    quantity: summary.quantity,
    unitPriceInCents: summary.unitPriceInCents,
    subtotalInCents: summary.subtotalInCents,
    baseFeeInCents: summary.baseFeeInCents,
    deliveryFeeInCents: summary.deliveryFeeInCents,
    totalInCents: summary.totalInCents,
    currency: summary.currency,
  };
}
