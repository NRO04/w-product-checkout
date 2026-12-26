import { Inject, Injectable } from "@nestjs/common";
import { err, ok, type Result } from "../../shared/result";
import type { Product } from "../domain/product";
import { ProductNotFoundError } from "../domain/product-not-found.error";
import type { ProductRepository } from "../domain/product.repository";
import { PRODUCT_REPOSITORY } from "../domain/product.repository";

@Injectable()
export class GetProductUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository) {}

  /**
   * Gets a product of the store.
   *
   * @param id - Id of the product.
   * @returns The product, or `ProductNotFoundError` if it doesn't exist or is inactive.
   * @author Nicolas Rengifo
   */
  async execute(id: string): Promise<Result<Product, ProductNotFoundError>> {
    const product = await this.products.findById(id);

    // An inactive product is hidden from the store, so it's treated as missing.
    if (!product?.isActive) {
      return err(new ProductNotFoundError(id));
    }

    return ok(product);
  }
}
