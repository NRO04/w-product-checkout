import { z } from "zod";

export const listProductsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type ListProductsQueryDto = z.infer<typeof listProductsQuerySchema>;
