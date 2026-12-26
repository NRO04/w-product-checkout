import { z } from "zod";
import type { Product } from "../../../domain/product";

export const productResponseSchema = z
  .object({
    id: z.uuid(),
    sku: z.string(),
    name: z.string(),
    description: z.string(),
    imageUrls: z.array(z.string()).readonly(),
    priceInCents: z.int(),
    currency: z.string(),
    stock: z.int(),
  })
  .meta({
    example: {
      id: "0199c0de-0000-7000-8000-000000000001",
      sku: "SHOE-ROAD",
      name: "Road Running Shoes",
      description: "Lightweight road shoes with a cushioned sole.",
      imageUrls: ["/products/shoe-road-1.webp"],
      priceInCents: 18_990_000,
      currency: "COP",
      stock: 12,
    },
  });

export type ProductResponseDto = z.infer<typeof productResponseSchema>;

export function toProductResponse(product: Product): ProductResponseDto {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    description: product.description,
    imageUrls: product.imageUrls,
    priceInCents: product.priceInCents,
    currency: product.currency,
    stock: product.stock,
  };
}
