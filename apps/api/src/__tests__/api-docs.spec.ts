import type { INestApplication } from "@nestjs/common";
import { getDrizzleToken } from "@nestjs/drizzle";
import type { OpenAPIObject } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import type { z } from "zod";
import { AppModule } from "../app.module";
import { checkoutSummaryResponseSchema } from "../checkout/infrastructure/http/dto/checkout-summary-response.dto";
import { productResponseSchema } from "../products/infrastructure/http/dto/product-response.dto";
import { setUpApiDocs } from "../shared/http/api-docs";
import { apiVersioning } from "../shared/http/api-versioning";
import { secureApp } from "../shared/http/secure-app";
import { createTransactionSchema } from "../transactions/infrastructure/http/dto/create-transaction.dto";
import { deliveryResponseSchema } from "../transactions/infrastructure/http/dto/delivery-response.dto";
import { transactionResponseSchema } from "../transactions/infrastructure/http/dto/transaction-response.dto";

describe("API docs", () => {
  const originalEnv = process.env;
  let app: INestApplication<App>;
  let document: OpenAPIObject;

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
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(getDrizzleToken())
      .useValue({})
      .compile();

    app = module.createNestApplication();
    secureApp(app);
    app.enableVersioning(apiVersioning);
    setUpApiDocs(app);
    await app.init();

    const response = await request(app.getHttpServer()).get("/docs-json").expect(200);
    document = response.body;
  });

  afterAll(async () => {
    process.env = originalEnv;
    await app.close();
  });

  it.each([
    { method: "get", path: "/health", statuses: ["200"] },
    { method: "get", path: "/v1/products", statuses: ["200", "400", "429", "500", "503"] },
    {
      method: "get",
      path: "/v1/products/{id}",
      statuses: ["200", "400", "404", "429", "500", "503"],
    },
    {
      method: "get",
      path: "/v1/checkout/summary",
      statuses: ["200", "400", "404", "409", "429", "500", "503"],
    },
    {
      method: "post",
      path: "/v1/transactions",
      statuses: ["200", "201", "400", "404", "409", "422", "429", "500", "503"],
    },
    {
      method: "get",
      path: "/v1/transactions/{id}",
      statuses: ["200", "400", "404", "429", "500", "503"],
    },
    {
      method: "get",
      path: "/v1/transactions/{id}/delivery",
      statuses: ["200", "400", "404", "429", "500", "503"],
    },
  ] as const)("documents $method $path", ({ method, path, statuses }) => {
    const responses = document.paths[path]?.[method]?.responses ?? {};

    expect(Object.keys(responses).toSorted()).toEqual(statuses);
    for (const response of Object.values(responses)) {
      expect(response).toHaveProperty(["content", "application/json", "schema", "properties"]);
    }
  });

  it("has no endpoints without documentation", () => {
    expect(Object.keys(document.paths)).toHaveLength(7);
  });

  it("takes the body of a purchase from its validation, and asks for the idempotency key", () => {
    const { requestBody, parameters } = document.paths["/v1/transactions"]?.post ?? {};

    expect(requestBody).toHaveProperty(
      ["content", "application/json", "schema", "required"],
      ["productId", "quantity", "customer", "delivery", "payment", "acceptance"],
    );
    expect(parameters).toEqual([
      expect.objectContaining({ name: "Idempotency-Key", in: "header", required: true }),
    ]);
  });

  it.each<[string, z.ZodType]>([
    ["product", productResponseSchema],
    ["checkout summary", checkoutSummaryResponseSchema],
    ["purchase", createTransactionSchema],
    ["transaction", transactionResponseSchema],
    ["delivery", deliveryResponseSchema],
  ])("has a valid example of a %s", (_name, schema) => {
    const example = schema.meta()?.example;

    expect(schema.parse(example)).toEqual(example);
  });

  it("lets only the page load a script, and only the exact version of Scalar", async () => {
    const page = await request(app.getHttpServer()).get("/docs").expect(200);
    const health = await request(app.getHttpServer()).get("/health").expect(200);
    const script = /<script src="([^"]+)" integrity="sha384-[^"]+"/.exec(page.text)?.[1];

    expect(page.type).toBe("text/html");
    expect(script).toMatch(/@scalar\/api-reference@\d+\.\d+\.\d+\//);
    expect(page.headers["content-security-policy"]).toContain(`script-src ${script};`);
    expect(health.headers["content-security-policy"]).not.toContain("script-src");
  });
});
