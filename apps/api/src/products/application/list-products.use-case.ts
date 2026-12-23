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

  execute(params: FindProductsParams): Promise<ProductsPage> {
    return this.products.findAll(params);
  }
}
