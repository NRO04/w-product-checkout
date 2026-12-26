import {
  BadRequestException,
  Controller,
  Get,
  type INestApplication,
  InternalServerErrorException,
  Logger,
  Module,
  NotFoundException,
  Post,
} from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { DrizzleQueryError } from "drizzle-orm";
import request from "supertest";
import type { App } from "supertest/types";
import { HttpExceptionFilter } from "../exception.filter";
import { Paginated } from "../paginated";
import { requestId } from "../request-id.middleware";
import { ResponseInterceptor } from "../response.interceptor";

const databaseError = (code: string) =>
  new DrizzleQueryError(
    "insert into customers",
    ["jane@example.com"],
    Object.assign(new Error("database failure"), { code }),
  );

@Controller()
class SampleController {
  @Get("one")
  one() {
    return { id: 1 };
  }

  @Get("page")
  page() {
    return new Paginated([{ id: 1 }], { total: 21, limit: 20, offset: 0 });
  }

  @Get("invalid")
  invalid() {
    throw new BadRequestException(["id: Invalid UUID"]);
  }

  @Get("malformed")
  malformed() {
    throw new BadRequestException("Unexpected token");
  }

  @Get("missing")
  missing() {
    throw new NotFoundException("Product 1 was not found", { errorCode: "PRODUCT_NOT_FOUND" });
  }

  @Get("http-500")
  http500() {
    throw new InternalServerErrorException("Broken");
  }

  @Get("bug")
  bug() {
    throw new Error("secret detail");
  }

  @Get("database-down")
  databaseDown() {
    throw databaseError("ECONNREFUSED");
  }

  @Get("database-down-in-transaction")
  databaseDownInTransaction() {
    throw Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" });
  }

  @Post("one")
  create() {
    return { id: 1 };
  }

  @Get("database-rejected")
  databaseRejected() {
    throw databaseError("23514");
  }
}

@Module({
  controllers: [SampleController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
class SampleModule {}

describe("HTTP responses", () => {
  const logError = jest.spyOn(Logger.prototype, "error").mockImplementation();
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [SampleModule] }).compile();

    app = module.createNestApplication();
    app.use(requestId);
    await app.init();
  });

  beforeEach(() => {
    logError.mockClear();
  });

  afterAll(async () => {
    await app.close();
    logError.mockRestore();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path);

  it("wraps the result in data and meta", async () => {
    const { status, body, headers } = await get("/one");

    expect(status).toBe(200);
    expect(body).toEqual({
      data: { id: 1 },
      meta: { requestId: headers["x-request-id"], timestamp: expect.any(String) },
    });
    expect(new Date(body.meta.timestamp).toISOString()).toBe(body.meta.timestamp);
  });

  it("gives each request its own id", async () => {
    const [first, second] = await Promise.all([get("/one"), get("/one")]);

    expect(first.body.meta.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.body.meta.requestId).not.toBe(second.body.meta.requestId);
  });

  it("moves the pagination to meta", async () => {
    const { body } = await get("/page");

    expect(body.data).toEqual([{ id: 1 }]);
    expect(body.meta.pagination).toEqual({ total: 21, limit: 20, offset: 0 });
  });

  it.each([
    [
      "/invalid",
      400,
      {
        code: "VALIDATION_ERROR",
        message: "The request is not valid",
        details: ["id: Invalid UUID"],
      },
    ],
    ["/malformed", 400, { code: "MALFORMED_REQUEST", message: "Unexpected token" }],
    ["/missing", 404, { code: "PRODUCT_NOT_FOUND", message: "Product 1 was not found" }],
    ["/unknown", 404, { code: "ROUTE_NOT_FOUND", message: "Cannot GET /unknown" }],
  ])("describes the client error of %s", async (path, expectedStatus, error) => {
    const { status, body, headers } = await get(path);

    expect(status).toBe(expectedStatus);
    expect(body).toEqual({
      error,
      meta: { requestId: headers["x-request-id"], timestamp: expect.any(String) },
    });
    expect(logError).not.toHaveBeenCalled();
  });

  it.each([
    ["/http-500", 500, "INTERNAL_SERVER_ERROR"],
    ["/bug", 500, "INTERNAL_SERVER_ERROR"],
    ["/database-rejected", 500, "INTERNAL_SERVER_ERROR"],
    ["/database-down", 503, "SERVICE_UNAVAILABLE"],
    ["/database-down-in-transaction", 503, "SERVICE_UNAVAILABLE"],
  ])("logs the server error of %s", async (path, expectedStatus, code) => {
    const { status, body } = await get(path);

    expect(status).toBe(expectedStatus);
    expect(body.error.code).toBe(code);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0]?.[0]).toBe(`GET ${path} failed (${body.meta.requestId})`);
  });

  it.each([
    { name: "malformed", payload: '{"id":', expectedStatus: 400 },
    { name: "too large", payload: JSON.stringify("a".repeat(200_000)), expectedStatus: 413 },
  ])("gives an id to a request with a $name body", async ({ payload, expectedStatus }) => {
    const { status, body, headers } = await request(app.getHttpServer())
      .post("/one")
      .set("Content-Type", "application/json")
      .send(payload);

    expect(status).toBe(expectedStatus);
    expect(body.error.code).toBe("MALFORMED_REQUEST");
    expect(body.meta.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(headers["x-request-id"]).toBe(body.meta.requestId);
  });

  it("doesn't expose the detail of an unexpected error", async () => {
    const { text } = await get("/bug");

    expect(text).not.toContain("secret detail");
  });

  it("keeps customer data out of the response and the log", async () => {
    const { text } = await get("/database-rejected");
    const logged = logError.mock.calls[0]?.[1] as Error;

    expect(text).not.toContain("jane@example.com");
    expect(logged.message).toBe("database failure");
  });
});
