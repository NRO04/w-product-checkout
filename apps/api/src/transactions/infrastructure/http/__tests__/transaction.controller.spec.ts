import { type INestApplication, StandardSchemaValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { InsufficientStockError } from "../../../../checkout/domain/insufficient-stock.error";
import { ProductNotFoundError } from "../../../../products/domain/product-not-found.error";
import { HttpExceptionFilter } from "../../../../shared/http/exception.filter";
import { err, ok } from "../../../../shared/result";
import { CreateTransactionUseCase } from "../../../application/create-transaction.use-case";
import { GetDeliveryUseCase } from "../../../application/get-delivery.use-case";
import { GetTransactionUseCase } from "../../../application/get-transaction.use-case";
import { buildTransaction } from "../../../domain/__tests__/build-transaction";
import { IdempotencyKeyReusedError } from "../../../domain/idempotency-key-reused.error";
import { TransactionNotFoundError } from "../../../domain/transaction-not-found.error";
import { TransactionController } from "../transaction.controller";

const idempotencyKey = "0199c0de-0000-7000-8000-000000000099";

const body = {
  productId: "0199c0de-0000-7000-8000-000000000001",
  quantity: 2,
  customer: { fullName: "Ana Ruiz", email: "ana@example.com", phoneNumber: "+573001234567" },
  delivery: {
    recipientName: "Ana Ruiz",
    phoneNumber: "+573001234567",
    addressLine1: "Calle 1 # 2-3",
    city: "Bogotá",
    region: "Cundinamarca",
  },
  payment: { cardToken: "card-token", cardBrand: "VISA", cardLastFour: "4242" },
  acceptance: { termsToken: "terms-token", personalDataToken: "personal-data-token" },
};

const expectedResponse = {
  id: "0199c0de-0000-7000-8000-000000000010",
  reference: "reference-1",
  status: "PENDING",
  statusReason: null,
  productId: body.productId,
  quantity: 2,
  unitPriceInCents: 1_000_000,
  baseFeeInCents: 300_000,
  deliveryFeeInCents: 990_000,
  totalInCents: 3_290_000,
  currency: "COP",
  card: { brand: "VISA", lastFour: "4242", installments: 1 },
  finalizedAt: null,
};

describe("TransactionController", () => {
  const create = jest.fn();
  const get = jest.fn();
  const getDelivery = jest.fn();
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [TransactionController],
      providers: [
        { provide: CreateTransactionUseCase, useValue: { execute: create } },
        { provide: GetTransactionUseCase, useValue: { execute: get } },
        { provide: GetDeliveryUseCase, useValue: { execute: getDelivery } },
      ],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    create.mockReset().mockResolvedValue(ok({ transaction: buildTransaction(), isNew: true }));
    get.mockReset();
    getDelivery.mockReset();
  });

  afterAll(async () => {
    await app.close();
  });

  const post = (payload: object, key = idempotencyKey) =>
    request(app.getHttpServer()).post("/transactions").set("Idempotency-Key", key).send(payload);

  describe("POST /transactions", () => {
    it("responds 201 with the new transaction, without the gateway id", async () => {
      await post(body).expect(201, expectedResponse);

      expect(create).toHaveBeenCalledWith({
        idempotencyKey,
        ...body,
        payment: { ...body.payment, installments: 1 },
      });
    });

    it("responds 200 when the idempotency key was already used", async () => {
      create.mockResolvedValue(ok({ transaction: buildTransaction(), isNew: false }));

      await post(body).expect(200, expectedResponse);
    });

    it("saves the email in lowercase and ignores amounts sent by the client", async () => {
      const customer = { ...body.customer, email: " Ana@Example.COM " };

      await post({ ...body, customer, totalInCents: 1 }).expect(201);

      const [input] = create.mock.calls[0];
      expect(input.customer.email).toBe("ana@example.com");
      expect(input).not.toHaveProperty("totalInCents");
    });

    it.each([
      { error: new ProductNotFoundError(body.productId), status: 404, code: "PRODUCT_NOT_FOUND" },
      {
        error: new InsufficientStockError(body.productId),
        status: 409,
        code: "INSUFFICIENT_STOCK",
      },
      {
        error: new IdempotencyKeyReusedError(idempotencyKey),
        status: 422,
        code: "IDEMPOTENCY_KEY_REUSED",
      },
    ])("responds $status for $code", async ({ error, status, code }) => {
      create.mockResolvedValue(err(error));

      const response = await post(body).expect(status);

      expect(response.body).toMatchObject({ error: { code } });
    });

    it.each([
      { field: "quantity", payload: { ...body, quantity: 0 } },
      { field: "quantity", payload: { ...body, quantity: 11 } },
      { field: "quantity", payload: { ...body, quantity: "2" } },
      { field: "productId", payload: { ...body, productId: "abc" } },
      {
        field: "customer.email",
        payload: { ...body, customer: { ...body.customer, email: "ana" } },
      },
      {
        field: "customer.phoneNumber",
        payload: { ...body, customer: { ...body.customer, phoneNumber: "3001234567" } },
      },
      {
        field: "customer.legalId",
        payload: { ...body, customer: { ...body.customer, legalIdType: "CC" } },
      },
      { field: "delivery.city", payload: { ...body, delivery: { ...body.delivery, city: " " } } },
      {
        field: "payment.cardLastFour",
        payload: { ...body, payment: { ...body.payment, cardLastFour: "4242424242424242" } },
      },
      {
        field: "customer.fullName",
        payload: { ...body, customer: { ...body.customer, fullName: "Ana\0Ruiz" } },
      },
      {
        field: "delivery.notes",
        payload: { ...body, delivery: { ...body.delivery, notes: "Apto\0" } },
      },
      { field: "acceptance", payload: { ...body, acceptance: undefined } },
    ])("rejects an invalid $field", async ({ field, payload }) => {
      const response = await post(payload).expect(400);

      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(response.body.error.details).toEqual([expect.stringContaining(field)]);
      expect(create).not.toHaveBeenCalled();
    });

    it("rejects an idempotency key that isn't a uuid", async () => {
      const response = await post(body, "abc").expect(400);

      expect(response.body.error).toMatchObject({
        code: "VALIDATION_ERROR",
        details: ["Idempotency-Key header: must be a UUID"],
      });
    });

    it("rejects a request without an idempotency key", async () => {
      await request(app.getHttpServer()).post("/transactions").send(body).expect(400);

      expect(create).not.toHaveBeenCalled();
    });
  });

  describe("GET /transactions/:id", () => {
    const { id } = buildTransaction();

    it("returns the transaction", async () => {
      const finalizedAt = new Date("2026-12-24T10:00:00Z");
      get.mockResolvedValue(ok(buildTransaction({ status: "APPROVED", finalizedAt })));

      await request(app.getHttpServer())
        .get(`/transactions/${id}`)
        .expect(200, {
          ...expectedResponse,
          status: "APPROVED",
          finalizedAt: "2026-12-24T10:00:00.000Z",
        });
      expect(get).toHaveBeenCalledWith(id);
    });

    it("responds 404 when it isn't found", async () => {
      get.mockResolvedValue(err(new TransactionNotFoundError(id)));

      const response = await request(app.getHttpServer()).get(`/transactions/${id}`).expect(404);

      expect(response.body).toMatchObject({ error: { code: "TRANSACTION_NOT_FOUND" } });
    });

    it("rejects an id that isn't a uuid", async () => {
      await request(app.getHttpServer()).get("/transactions/abc").expect(400);
    });
  });

  describe("GET /transactions/:id/delivery", () => {
    const { id } = buildTransaction();
    const path = `/transactions/${id}/delivery`;
    const delivery = { id: "delivery-1", transactionId: id, status: "CONFIRMED" };

    it("returns the status of the delivery and never the address", async () => {
      getDelivery.mockResolvedValue(ok({ ...delivery, addressLine1: "Calle 1 # 2-3" }));

      await request(app.getHttpServer()).get(path).expect(200, delivery);
      expect(getDelivery).toHaveBeenCalledWith(id);
    });

    it("responds 404 when the transaction isn't found", async () => {
      getDelivery.mockResolvedValue(err(new TransactionNotFoundError(id)));

      const response = await request(app.getHttpServer()).get(path).expect(404);

      expect(response.body).toMatchObject({ error: { code: "TRANSACTION_NOT_FOUND" } });
    });

    it("rejects an id that isn't a uuid", async () => {
      await request(app.getHttpServer()).get("/transactions/abc/delivery").expect(400);
    });
  });
});
