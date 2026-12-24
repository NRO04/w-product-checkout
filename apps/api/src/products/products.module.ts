import { Module } from "@nestjs/common";
import { ListProductsUseCase } from "./application/list-products.use-case";
import { PRODUCT_REPOSITORY } from "./domain/product.repository";
import { ProductController } from "./infrastructure/http/product.controller";
import { DrizzleProductRepository } from "./infrastructure/persistence/drizzle-product.repository";
import { GetProductUseCase } from "./application/get-product.use-case";

@Module({
  providers: [
    ListProductsUseCase,
    GetProductUseCase,
    {
      provide: PRODUCT_REPOSITORY,
      useClass: DrizzleProductRepository,
    },
  ],
  exports: [GetProductUseCase],
  controllers: [ProductController],
})
export class ProductsModule {}
