import { Controller, Get, Query } from "@nestjs/common";
import { ListProductsUseCase } from "../../application/list-products.use-case";
import { listProductsQuerySchema } from "./dto/list-products-query.dto";
import type { ListProductsQueryDto } from "./dto/list-products-query.dto";
import { toProductsPageResponse } from "./dto/product-response.dto";
import type { ProductsPageResponseDto } from "./dto/product-response.dto";

@Controller("products")
export class ProductController {
  constructor(private readonly listProducts: ListProductsUseCase) {}

  @Get()
  async getAll(
    @Query({ schema: listProductsQuerySchema }) query: ListProductsQueryDto,
  ): Promise<ProductsPageResponseDto> {
    const page = await this.listProducts.execute(query);

    return toProductsPageResponse(page);
  }
}
