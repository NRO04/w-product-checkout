import { Inject, Injectable } from "@nestjs/common";
import { PRODUCT_REPOSITORY } from "../domain/product.repository";
import type {
  FindProductsParams,
  ProductRepository,
  ProductsPage,
} from "../domain/product.repository";

@Injectable()
export class ListProductsUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository) {}

  /**
   * Lists the products of the store.
   *
   * @param params - Page size (`limit`) and how many products to skip (`offset`).
   * @returns The active products of the page and how many exist.
   * @author Nicolas Rengifo
   */
  execute(params: FindProductsParams): Promise<ProductsPage> {
    return this.products.findAll(params);
  }
}
