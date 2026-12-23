import { Inject, Injectable } from "@nestjs/common";
import type { Product } from "../domain/product";
import { ProductNotFoundError } from "../domain/product-not-found.error";
import type { ProductRepository } from "../domain/product.repository";
import { PRODUCT_REPOSITORY } from "../domain/product.repository";

@Injectable()
export class GetProductUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository) {}

  async execute(id: string): Promise<Product> {
    const product = await this.products.findById(id);

    // An inactive product is hidden from the store, so it's treated as missing.
    if (!product?.isActive) {
      throw new ProductNotFoundError(id);
    }

    return product;
  }
}
