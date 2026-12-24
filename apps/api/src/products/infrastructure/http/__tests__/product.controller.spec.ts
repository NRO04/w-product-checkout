import { type INestApplication, StandardSchemaValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { buildProduct } from "../../../application/__tests__/build-product";
import { GetProductUseCase } from "../../../application/get-product.use-case";
import { ListProductsUseCase } from "../../../application/list-products.use-case";
import { err, ok } from "../../../../shared/result";
import { ProductNotFoundError } from "../../../domain/product-not-found.error";
import { ProductController } from "../product.controller";

describe("ProductController", () => {
  const execute = jest.fn();
  const getProduct = jest.fn();
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        { provide: ListProductsUseCase, useValue: { execute } },
        { provide: GetProductUseCase, useValue: { execute: getProduct } },
      ],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  beforeEach(() => {
    execute.mockReset().mockResolvedValue({ items: [], total: 0 });
    getProduct.mockReset();
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns the products without internal fields", async () => {
    const { isActive: _isActive, ...expected } = buildProduct();
    execute.mockResolvedValue({ items: [buildProduct()], total: 1 });

    await request(app.getHttpServer())
      .get("/products?limit=5")
      .expect(200, { items: [expected], pagination: { total: 1, limit: 5, offset: 0 } });
  });

  it("uses the default page", async () => {
    await request(app.getHttpServer()).get("/products").expect(200);

    expect(execute).toHaveBeenCalledWith({ limit: 20, offset: 0 });
  });

  it("converts the query to numbers", async () => {
    await request(app.getHttpServer()).get("/products?limit=100&offset=40").expect(200);

    expect(execute).toHaveBeenCalledWith({ limit: 100, offset: 40 });
  });

  it.each(["limit=0", "limit=101", "limit=1.5", "limit=abc", "offset=-1", "offset=abc"])(
    "rejects %s",
    async (query) => {
      await request(app.getHttpServer()).get(`/products?${query}`).expect(400);

      expect(execute).not.toHaveBeenCalled();
    },
  );

  it("returns one product without internal fields", async () => {
    const product = buildProduct();
    const { isActive: _isActive, ...expected } = product;
    getProduct.mockResolvedValue(ok(product));

    await request(app.getHttpServer()).get(`/products/${product.id}`).expect(200, expected);
    expect(getProduct).toHaveBeenCalledWith(product.id);
  });

  it("responds 404 when the product isn't found", async () => {
    const { id } = buildProduct();
    getProduct.mockResolvedValue(err(new ProductNotFoundError(id)));

    const response = await request(app.getHttpServer()).get(`/products/${id}`).expect(404);

    expect(response.body).toMatchObject({ message: `Product ${id} was not found` });
  });

  it("rejects an id that isn't a uuid", async () => {
    const response = await request(app.getHttpServer()).get("/products/abc").expect(400);

    expect(response.body).toMatchObject({ message: ["id: Invalid UUID"] });
    expect(getProduct).not.toHaveBeenCalled();
  });

  it("doesn't take the health route for a product id", async () => {
    await request(app.getHttpServer()).get("/products/health").expect(200, { status: "ok" });
  });
});
