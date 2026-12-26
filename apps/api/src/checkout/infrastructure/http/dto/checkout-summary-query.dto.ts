import { z } from "zod";
import { MAX_UNITS_PER_PURCHASE } from "../../../domain/max-units-per-purchase";

export const checkoutSummaryQuerySchema = z.object({
  productId: z.uuid(),
  quantity: z.coerce.number().int().min(1).max(MAX_UNITS_PER_PURCHASE),
});

export type CheckoutSummaryQueryDto = z.infer<typeof checkoutSummaryQuerySchema>;
