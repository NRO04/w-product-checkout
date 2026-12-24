import { Controller, Get, NotFoundException, Param, Query } from "@nestjs/common";
import { GetProductUseCase } from "../../application/get-product.use-case";
import { ListProductsUseCase } from "../../application/list-products.use-case";
import type { ListProductsQueryDto } from "./dto/list-products-query.dto";
import { listProductsQuerySchema } from "./dto/list-products-query.dto";
import type { ProductParamsDto } from "./dto/product-params.dto";
import { productParamsSchema } from "./dto/product-params.dto";
import type { ProductResponseDto, ProductsPageResponseDto } from "./dto/product-response.dto";
import { toProductResponse, toProductsPageResponse } from "./dto/product-response.dto";

@Controller("products")
export class ProductController {
  constructor(
    private readonly listProducts: ListProductsUseCase,
    private readonly getProductById: GetProductUseCase,
  ) {}

  @Get("health")
  async health(): Promise<{ status: string }> {
    return { status: "ok" };
  }

  @Get()
  async getAll(
    @Query({ schema: listProductsQuerySchema }) query: ListProductsQueryDto,
  ): Promise<ProductsPageResponseDto> {
    const page = await this.listProducts.execute(query);

    return toProductsPageResponse(page);
  }

  @Get(":id")
  async getById(
    @Param({ schema: productParamsSchema }) { id }: ProductParamsDto,
  ): Promise<ProductResponseDto> {
    const result = await this.getProductById.execute(id);

    if (!result.ok) {
      throw new NotFoundException(result.error.message, {
        errorCode: result.error.code,
      });
    }

    return toProductResponse(result.value);
  }
}
