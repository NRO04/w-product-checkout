import { type INestApplication, StandardSchemaValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { buildProduct } from "../../../application/__tests__/build-product";
import { ListProductsUseCase } from "../../../application/list-products.use-case";
import { ProductController } from "../product.controller";

describe("ProductController", () => {
  const execute = jest.fn();
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [{ provide: ListProductsUseCase, useValue: { execute } }],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  beforeEach(() => {
    execute.mockReset().mockResolvedValue({ items: [], total: 0 });
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns the products without internal fields", async () => {
    const { isActive: _isActive, ...expected } = buildProduct();
    execute.mockResolvedValue({ items: [buildProduct()], total: 1 });

    await request(app.getHttpServer())
      .get("/products")
      .expect(200, { items: [expected], total: 1 });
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
});
