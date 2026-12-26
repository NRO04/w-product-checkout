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
  /**
   * Finds a page of the active products.
   *
   * @param params - Page size (`limit`) and how many products to skip (`offset`).
   * @returns The products of the page and how many active ones exist.
   * @author Nicolas Rengifo
   */
  findAll(params: FindProductsParams): Promise<ProductsPage>;
  /**
   * Finds a product, even if it's inactive.
   *
   * @returns The product, or `null` if it doesn't exist.
   * @author Nicolas Rengifo
   */
  findById(id: string): Promise<Product | null>;
  /**
   * Takes units from the stock, in a single step that two buyers can't do at once.
   *
   * @param quantity - Units to take, greater than zero.
   * @returns `true` if it took them, or `false`, taking nothing, when there aren't enough.
   * @author Nicolas Rengifo
   */
  takeStock(id: string, quantity: number): Promise<boolean>;
  /**
   * Puts back units that `takeStock` took.
   *
   * @remarks
   * It adds them every time it's called, so the caller makes sure it happens only once.
   *
   * @param quantity - Units to return, greater than zero.
   * @author Nicolas Rengifo
   */
  returnStock(id: string, quantity: number): Promise<void>;
}
