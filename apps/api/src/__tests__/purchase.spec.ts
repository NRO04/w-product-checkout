import { randomUUID } from "node:crypto";
import { type INestApplication, Logger } from "@nestjs/common";
import { getDrizzleToken } from "@nestjs/drizzle";
import { Test } from "@nestjs/testing";
import { ThrottlerStorage } from "@nestjs/throttler";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "../app.module";
import { productsTable, transactionsTable } from "../database/schema";
import { setUpHttp } from "../shared/http/set-up-http";
import { PendingTransactionsJob } from "../transactions/infrastructure/scheduling/pending-transactions.job";

const PRODUCT_ID = "0199c0de-0000-7000-8000-000000000001";

const purchase = {
  productId: PRODUCT_ID,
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

/** Runs the whole API with a fake payment gateway. */
describe("Purchase", () => {
  const originalEnv = process.env;
  const db = drizzle();
  let app: INestApplication<App>;
  let fetchMock: jest.SpiedFunction<typeof fetch>;

  beforeAll(async () => {
    process.env = {
      ...originalEnv,
      DATABASE_URL: "postgresql://localhost/unused",
      PAYMENT_GATEWAY_URL: "https://gateway.example.com/v1",
      PAYMENT_GATEWAY_PRIVATE_KEY: "private-key",
      PAYMENT_GATEWAY_INTEGRITY_SECRET: "integrity-secret",
      CHECKOUT_BASE_FEE_IN_CENTS: "300000",
      CHECKOUT_DELIVERY_FEE_IN_CENTS: "990000",
      RECONCILIATION_ENABLED: "false",
    };
    await migrate(db, { migrationsFolder: "src/database/migrations" });

    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(getDrizzleToken())
      .useValue(db)
      .overrideProvider(ThrottlerStorage)
      .useValue({ increment: async () => ({ totalHits: 1, timeToExpire: 60, isBlocked: false }) })
      .compile();

    app = module.createNestApplication();
    setUpHttp(app);
    await app.init();
  }, 30_000);

  beforeEach(async () => {
    jest.spyOn(Logger.prototype, "error").mockImplementation();
    jest.spyOn(Logger.prototype, "warn").mockImplementation();
    fetchMock = jest.spyOn(globalThis, "fetch");
    await db
      .insert(productsTable)
      .values({
        id: PRODUCT_ID,
        sku: "a",
        name: "Product a",
        description: "A product",
        imageUrls: ["/products/a-1.webp"],
        priceInCents: 1_000_000,
        stock: 5,
      })
      .onConflictDoUpdate({ target: productsTable.id, set: { stock: 5 } });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    process.env = originalEnv;
    await app.close();
    await db.$client.close();
  });

  const gatewayResponds = (status: string, id: string = randomUUID()) =>
    fetchMock.mockImplementation(async () => Response.json({ data: { id, status } }));

  const buy = (idempotencyKey: string = randomUUID(), changes: object = {}) =>
    request(app.getHttpServer())
      .post("/api/v1/transactions")
      .set("Idempotency-Key", idempotencyKey)
      .send({ ...purchase, ...changes });

  const getStock = async () => {
    const response = await request(app.getHttpServer()).get(`/api/v1/products/${PRODUCT_ID}`);

    return response.body.data.stock;
  };

  const getDeliveryStatus = async (transactionId: string) => {
    const response = await request(app.getHttpServer()).get(
      `/api/v1/transactions/${transactionId}/delivery`,
    );

    return response.body.data.status;
  };

  it.each([
    { status: "APPROVED", delivery: "CONFIRMED", stock: 3 },
    { status: "DECLINED", delivery: "CANCELLED", stock: 5 },
  ])("starts PENDING and ends $status", async ({ status, delivery, stock }) => {
    gatewayResponds("PENDING");
    const created = await buy().expect(201);
    const { id } = created.body.data;

    expect(created.body.data).toMatchObject({ status: "PENDING", totalInCents: 3_290_000 });
    await expect(getStock()).resolves.toBe(3);

    gatewayResponds(status);
    const finished = await request(app.getHttpServer())
      .get(`/api/v1/transactions/${id}`)
      .expect(200);

    expect(finished.body.data).toMatchObject({ id, status });
    await expect(getDeliveryStatus(id)).resolves.toBe(delivery);
    await expect(getStock()).resolves.toBe(stock);
  });

  it("responds 404 without the version in the url", async () => {
    await request(app.getHttpServer()).get("/products").expect(404);
  });

  it("charges once when the same purchase is sent twice", async () => {
    gatewayResponds("PENDING");
    const key = randomUUID();

    const first = await buy(key).expect(201);
    const second = await buy(key).expect(200);

    expect(second.body.data).toEqual(first.body.data);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await expect(getStock()).resolves.toBe(3);
  });

  it("rejects a different purchase with the same key", async () => {
    gatewayResponds("PENDING");
    const key = randomUUID();
    await buy(key).expect(201);

    const response = await buy(key, { quantity: 1 }).expect(422);

    expect(response.body.error.code).toBe("IDEMPOTENCY_KEY_REUSED");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await expect(getStock()).resolves.toBe(3);
  });

  it("keeps the units on hold when the gateway doesn't answer", async () => {
    fetchMock.mockRejectedValue(new Error("No answer"));

    const response = await buy().expect(201);

    expect(response.body.data.status).toBe("PENDING");
    await expect(getStock()).resolves.toBe(3);
  });

  it.each([
    {
      name: "the gateway did get the charge",
      payments: [{ id: "gateway-found", status: "APPROVED" }],
      expected: { status: "APPROVED", delivery: "CONFIRMED", stock: 3 },
    },
    {
      name: "the charge never arrived",
      payments: [],
      expected: { status: "ERROR", delivery: "CANCELLED", stock: 5 },
    },
  ])("resolves a purchase without an answer when $name", async ({ payments, expected }) => {
    fetchMock.mockRejectedValue(new Error("No answer"));
    const created = await buy().expect(201);
    const { id } = created.body.data;
    await db
      .update(transactionsTable)
      .set({ createdAt: new Date(Date.now() - 10 * 60_000) })
      .where(eq(transactionsTable.id, id));

    fetchMock.mockImplementation(async () => Response.json({ data: payments }));
    const finished = await request(app.getHttpServer())
      .get(`/api/v1/transactions/${id}`)
      .expect(200);

    expect(finished.body.data).toMatchObject({ id, status: expected.status });
    await expect(getDeliveryStatus(id)).resolves.toBe(expected.delivery);
    await expect(getStock()).resolves.toBe(expected.stock);
  });

  it("returns the units of a failed payment when nobody asks for it again", async () => {
    gatewayResponds("PENDING");
    const created = await buy().expect(201);
    const { id } = created.body.data;
    await db
      .update(transactionsTable)
      .set({ createdAt: new Date(Date.now() - 3 * 60_000) })
      .where(eq(transactionsTable.id, id));
    await expect(getStock()).resolves.toBe(3);

    gatewayResponds("DECLINED");
    await app.get(PendingTransactionsJob).run();

    await expect(getStock()).resolves.toBe(5);
    await expect(getDeliveryStatus(id)).resolves.toBe("CANCELLED");
  });

  it("limits the purchases more than the rest of the requests", async () => {
    gatewayResponds("PENDING");
    const purchased = await buy().expect(201);
    const products = await request(app.getHttpServer()).get("/api/v1/products").expect(200);
    const health = await request(app.getHttpServer()).get("/api/health").expect(200);

    expect(purchased.headers["x-ratelimit-limit"]).toBe("10");
    expect(products.headers["x-ratelimit-limit"]).toBe("100");
    expect(health.headers).not.toHaveProperty("x-ratelimit-limit");
  });

  it("responds 503 and doesn't charge when the database can't be reached", async () => {
    const error = Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" });
    jest.spyOn(db, "transaction").mockRejectedValue(error);

    const response = await buy().expect(503);

    expect(response.body.error.code).toBe("SERVICE_UNAVAILABLE");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("gives an id to a request that can't be read", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/v1/transactions")
      .set("Content-Type", "application/json")
      .send("{")
      .expect(400);

    expect(response.headers["x-request-id"]).toBe(response.body.meta.requestId);
    expect(response.body.meta.requestId).toEqual(expect.any(String));
  });

  it("doesn't charge when there aren't enough units", async () => {
    await db.update(productsTable).set({ stock: 1 });

    const response = await buy().expect(409);

    expect(response.body.error.code).toBe("INSUFFICIENT_STOCK");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
