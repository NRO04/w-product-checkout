import { z } from "zod";

export const checkoutSummarySchema = z.object({
  productId: z.uuid(),
  quantity: z.int(),
  unitPriceInCents: z.int(),
  subtotalInCents: z.int(),
  baseFeeInCents: z.int(),
  deliveryFeeInCents: z.int(),
  totalInCents: z.int(),
  currency: z.string(),
});

export const checkoutSummaryResponseSchema = z.object({ data: checkoutSummarySchema });

export type CheckoutSummary = z.infer<typeof checkoutSummarySchema>;
export type CheckoutSummaryResponse = z.infer<typeof checkoutSummaryResponseSchema>;
