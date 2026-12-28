import { type INestApplication, StandardSchemaValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { ProductNotFoundError } from "../../../../products/domain/product-not-found.error";
import { HttpExceptionFilter } from "../../../../shared/http/exception.filter";
import { err, ok } from "../../../../shared/result";
import { GetCheckoutSummaryUseCase } from "../../../application/get-checkout-summary.use-case";
import { InsufficientStockError } from "../../../domain/insufficient-stock.error";
import { QuantityNotAllowedError } from "../../../domain/quantity-not-allowed.error";
import { CheckoutController } from "../checkout.controller";

const productId = "0199c0de-0000-7000-8000-000000000001";

describe("CheckoutController", () => {
  const execute = jest.fn();
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [CheckoutController],
      providers: [{ provide: GetCheckoutSummaryUseCase, useValue: { execute } }],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    execute.mockReset();
  });

  afterAll(async () => {
    await app.close();
  });

  const getSummary = (query: string) =>
    request(app.getHttpServer()).get(`/checkout/summary?${query}`);

  it("returns the summary", async () => {
    const summary = {
      productId,
      quantity: 2,
      unitPriceInCents: 1_000_000,
      subtotalInCents: 2_000_000,
      baseFeeInCents: 300_000,
      deliveryFeeInCents: 990_000,
      totalInCents: 3_290_000,
      currency: "COP",
    };
    execute.mockResolvedValue(ok(summary));

    await getSummary(`productId=${productId}&quantity=2`).expect(200, summary);
    expect(execute).toHaveBeenCalledWith({ productId, quantity: 2 });
  });

  it.each([
    { error: new ProductNotFoundError(productId), status: 404, code: "PRODUCT_NOT_FOUND" },
    { error: new InsufficientStockError(productId), status: 409, code: "INSUFFICIENT_STOCK" },
    { error: new QuantityNotAllowedError(11), status: 400, code: "QUANTITY_NOT_ALLOWED" },
  ])("responds $status for $code", async ({ error, status, code }) => {
    execute.mockResolvedValue(err(error));

    const response = await getSummary(`productId=${productId}&quantity=2`).expect(status);

    expect(response.body).toMatchObject({ error: { code, message: error.message } });
  });

  it.each([
    "quantity=1",
    "productId=abc&quantity=1",
    `productId=${productId}`,
    `productId=${productId}&quantity=`,
    `productId=${productId}&quantity=0`,
    `productId=${productId}&quantity=11`,
    `productId=${productId}&quantity=1.5`,
    `productId=${productId}&quantity=abc`,
  ])("rejects %s", async (query) => {
    await getSummary(query).expect(400);

    expect(execute).not.toHaveBeenCalled();
  });
});
