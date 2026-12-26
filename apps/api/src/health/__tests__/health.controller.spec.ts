import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { apiVersioning } from "../../shared/http/api-versioning";
import { HealthController } from "../health.controller";

describe("HealthController", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [HealthController] }).compile();

    app = module.createNestApplication();
    app.enableVersioning(apiVersioning);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("answers that the api is up, without a version in the url", async () => {
    await request(app.getHttpServer()).get("/health").expect(200, { status: "ok" });
  });
});
