import type { Product } from "#/features/products/api/product.schema";

export function buildProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "0199c0de-0000-7000-8000-000000000001",
    sku: "SHOE-ROAD",
    name: "Road Running Shoes",
    description: "Lightweight road shoes.",
    imageUrls: ["/shoe-1.webp", "/shoe-2.webp", "/shoe-3.webp"],
    priceInCents: 18_990_000,
    currency: "COP",
    stock: 12,
    ...overrides,
  };
}
