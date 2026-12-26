import { z } from "zod";
import type { CheckoutSummary } from "../../../domain/checkout-summary";

export const checkoutSummaryResponseSchema = z
  .object({
    productId: z.uuid(),
    quantity: z.int(),
    unitPriceInCents: z.int(),
    subtotalInCents: z.int(),
    baseFeeInCents: z.int(),
    deliveryFeeInCents: z.int(),
    totalInCents: z.int(),
    currency: z.string(),
  })
  .meta({
    example: {
      productId: "0199c0de-0000-7000-8000-000000000001",
      quantity: 2,
      unitPriceInCents: 18_990_000,
      subtotalInCents: 37_980_000,
      baseFeeInCents: 300_000,
      deliveryFeeInCents: 990_000,
      totalInCents: 39_270_000,
      currency: "COP",
    },
  });

export type CheckoutSummaryResponseDto = z.infer<typeof checkoutSummaryResponseSchema>;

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
