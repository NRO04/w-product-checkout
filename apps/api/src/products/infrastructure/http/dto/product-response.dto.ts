import type { Product } from "../../../domain/product";
import type { ProductsPage } from "../../../domain/product.repository";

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

export interface ProductsPageResponseDto {
  items: ProductResponseDto[];
  total: number;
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

export function toProductsPageResponse(page: ProductsPage): ProductsPageResponseDto {
  return { items: page.items.map(toProductResponse), total: page.total };
}
