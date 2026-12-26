import { Controller, Get, NotFoundException, Param, Query } from "@nestjs/common";
import { Paginated } from "../../../shared/http/paginated";
import { GetProductUseCase } from "../../application/get-product.use-case";
import { ListProductsUseCase } from "../../application/list-products.use-case";
import type { ListProductsQueryDto } from "./dto/list-products-query.dto";
import { listProductsQuerySchema } from "./dto/list-products-query.dto";
import type { ProductParamsDto } from "./dto/product-params.dto";
import { productParamsSchema } from "./dto/product-params.dto";
import type { ProductResponseDto } from "./dto/product-response.dto";
import { toProductResponse } from "./dto/product-response.dto";

@Controller("products")
export class ProductController {
  constructor(
    private readonly listProducts: ListProductsUseCase,
    private readonly getProductById: GetProductUseCase,
  ) {}

  /**
   * `GET /products`: lists the active products.
   *
   * @param query - `limit` (1 to 100, 20 by default) and `offset` (0 by default).
   * @returns 200 with the products, and the pagination in `meta`.
   * @author Nicolas Rengifo
   */
  @Get()
  async getAll(
    @Query({ schema: listProductsQuerySchema }) query: ListProductsQueryDto,
  ): Promise<Paginated<ProductResponseDto>> {
    const page = await this.listProducts.execute(query);

    return new Paginated(page.items.map(toProductResponse), { total: page.total, ...query });
  }

  /**
   * `GET /products/:id`: gets an active product.
   *
   * @returns 200 with the product.
   * @throws NotFoundException - 404 `PRODUCT_NOT_FOUND` if it doesn't exist or is inactive.
   * @author Nicolas Rengifo
   */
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
