import type { Product } from "../../../domain/product";

export interface ProductResponseDto {
  id: string;
  sku: string;
  name: string;
  description: string;
  imageUrls: readonly string[];
  priceInCents: number;
  currency: string;
  stock: number;
}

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
