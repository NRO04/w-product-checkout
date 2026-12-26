import { Controller, Get, type INestApplication, Post } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import request from "supertest";
import type { App } from "supertest/types";
import { corsConfig } from "../../../config/cors.config";
import { proxyConfig } from "../../../config/proxy.config";
import { HttpExceptionFilter } from "../exception.filter";
import { LimitPurchases, rateLimit } from "../rate-limit";
import { secureApp } from "../secure-app";

@Controller()
class TestController {
  @Get("products")
  list() {
    return [];
  }

  @LimitPurchases()
  @Post("purchases")
  buy() {
    return { done: true };
  }
}

describe("Rate limit", () => {
  const originalEnv = process.env;
  let app: INestApplication<App>;

  const start = async (trustedProxies: string) => {
    process.env = { ...originalEnv, TRUSTED_PROXIES: trustedProxies };
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ ignoreEnvFile: true, load: [corsConfig, proxyConfig] }),
        ThrottlerModule.forRoot(rateLimit),
      ],
      controllers: [TestController],
      providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
    }).compile();

    app = module.createNestApplication();
    secureApp(app);
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  };

  afterEach(async () => {
    process.env = originalEnv;
    await app.close();
  });

  const buy = (clientIp = "203.0.113.1") =>
    request(app.getHttpServer()).post("/purchases").set("X-Forwarded-For", clientIp);

  const buyTenTimes = async () => {
    for (let count = 0; count < 10; count += 1) {
      await buy().expect(201);
    }
  };

  it("rejects the purchase number 11 and says when to try again", async () => {
    await start("0");
    await buyTenTimes();

    const { body, headers } = await buy().expect(429);

    expect(body.error).toEqual({
      code: "RATE_LIMITED",
      message: "Too many requests, try again later",
    });
    expect(Number(headers["retry-after"])).toBeGreaterThan(0);
    expect(Number(headers["retry-after"])).toBeLessThanOrEqual(60);
  });

  it("still lets the client see the products", async () => {
    await start("0");
    await buyTenTimes();
    await buy().expect(429);

    const { headers } = await request(app.getHttpServer()).get("/products").expect(200);

    expect(headers["x-ratelimit-limit"]).toBe("100");
  });

  it("counts each client apart behind a trusted proxy", async () => {
    await start("1");
    await buyTenTimes();

    await buy("203.0.113.1").expect(429);
    await buy("203.0.113.2").expect(201);
  });

  it("ignores the address sent by the client when there's no proxy", async () => {
    await start("0");
    await buyTenTimes();

    await buy("203.0.113.2").expect(429);
  });
});
