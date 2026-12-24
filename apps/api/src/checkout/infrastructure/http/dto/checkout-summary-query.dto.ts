import { z } from "zod";

export const checkoutSummaryQuerySchema = z.object({
  productId: z.uuid(),
  quantity: z.coerce.number().int().min(1),
});

export type CheckoutSummaryQueryDto = z.infer<typeof checkoutSummaryQuerySchema>;
