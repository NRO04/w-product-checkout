import { Product, type ProductProps } from "../../domain/product";

export const buildProduct = (overrides: Partial<ProductProps> = {}): Product =>
  new Product({
    id: "0199c0de-0000-7000-8000-000000000001",
    sku: "HEADPHONES-BLACK",
    name: "Headphones",
    description: "Wireless headphones",
    imageUrls: ["/products/headphones-1.webp", "/products/headphones-2.webp"],
    priceInCents: 25_000_000,
    currency: "COP",
    stock: 10,
    isActive: true,
    ...overrides,
  });
