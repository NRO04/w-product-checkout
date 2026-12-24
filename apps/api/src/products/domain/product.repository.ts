import type { Product } from "./product";

export const PRODUCT_REPOSITORY = Symbol("PRODUCT_REPOSITORY");

export interface FindProductsParams {
  limit: number;
  offset: number;
}

export interface ProductsPage {
  items: Product[];
  /** How many active products exist, not only the ones in this page. */
  total: number;
}

export interface ProductRepository {
  /** Returns active products only. */
  findAll(params: FindProductsParams): Promise<ProductsPage>;
  /** Returns the product even if it's inactive, or `null` if it doesn't exist. */
  findById(id: string): Promise<Product | null>;
  /** Returns `false`, and takes nothing, when there aren't enough units. */
  takeStock(id: string, quantity: number): Promise<boolean>;
  returnStock(id: string, quantity: number): Promise<void>;
}
