import { Controller, Get, type INestApplication, Logger, Post } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { corsConfig } from "../../../config/cors.config";
import { proxyConfig } from "../../../config/proxy.config";
import { secureApp } from "../secure-app";

const ALLOWED_ORIGIN = "https://shop.example.com";

@Controller()
class TestController {
  @Get("ok")
  ok() {
    return { done: true };
  }

  @Get("broken")
  broken() {
    throw new Error("Something failed");
  }

  @Post("purchases")
  buy() {
    return { done: true };
  }
}

describe("secureApp", () => {
  const originalEnv = process.env;
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env = {
      ...originalEnv,
      CORS_ALLOWED_ORIGINS: `http://localhost:5173,${ALLOWED_ORIGIN}`,
    };
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ ignoreEnvFile: true, load: [corsConfig, proxyConfig] })],
      controllers: [TestController],
    }).compile();

    app = module.createNestApplication();
    secureApp(app);
    await app.init();
  });

  beforeEach(() => {
    jest.spyOn(Logger.prototype, "error").mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    process.env = originalEnv;
    await app.close();
  });

  it.each([
    { path: "/ok", status: 200 },
    { path: "/missing", status: 404 },
    { path: "/broken", status: 500 },
  ])("adds the security headers to a $status", async ({ path, status }) => {
    const { headers } = await request(app.getHttpServer()).get(path).expect(status);

    expect(headers).toMatchObject({
      "content-security-policy": "default-src 'none';frame-ancestors 'none'",
      "strict-transport-security": "max-age=63072000; includeSubDomains",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
    });
    expect(headers).not.toHaveProperty("x-powered-by");
  });

  const askToBuyFrom = (origin: string) =>
    request(app.getHttpServer())
      .options("/purchases")
      .set("Origin", origin)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type,idempotency-key");

  it("lets an allowed website buy with an idempotency key", async () => {
    const { headers } = await askToBuyFrom(ALLOWED_ORIGIN).expect(204);

    expect(headers).toMatchObject({
      "access-control-allow-origin": ALLOWED_ORIGIN,
      "access-control-allow-methods": "GET,POST",
      "access-control-allow-headers": "Content-Type,Idempotency-Key",
    });
  });

  it("lets an allowed website read the response, its request id and when to try again", async () => {
    const { headers } = await request(app.getHttpServer()).get("/ok").set("Origin", ALLOWED_ORIGIN);

    expect(headers).toMatchObject({
      "access-control-allow-origin": ALLOWED_ORIGIN,
      "access-control-expose-headers": "X-Request-Id,Retry-After",
    });
  });

  it.each(["https://other.example.com", "https://shop.example.com.evil.com", "null"])(
    "doesn't allow %s",
    async (origin) => {
      const { headers } = await askToBuyFrom(origin);

      expect(headers).not.toHaveProperty("access-control-allow-origin");
    },
  );
});
