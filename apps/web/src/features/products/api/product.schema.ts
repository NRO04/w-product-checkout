import { z } from "zod";

export const productSchema = z.object({
  id: z.uuid(),
  sku: z.string(),
  name: z.string(),
  description: z.string(),
  /** The first one is the cover. */
  imageUrls: z.array(z.string()),
  priceInCents: z.int(),
  currency: z.string(),
  stock: z.int(),
});

export const productResponseSchema = z.object({ data: productSchema });

export const productPageSchema = z.object({
  data: z.array(productSchema),
  meta: z.object({ pagination: z.object({ total: z.int() }) }),
});

export type Product = z.infer<typeof productSchema>;
export type ProductResponse = z.infer<typeof productResponseSchema>;
export type ProductPageResponse = z.infer<typeof productPageSchema>;
