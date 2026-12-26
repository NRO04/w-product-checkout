import { corsConfig } from "../cors.config";

describe("corsConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {};
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("reads the origins separated by commas", () => {
    process.env.CORS_ALLOWED_ORIGINS = "http://localhost:5173, https://shop.example.com";

    expect(corsConfig()).toEqual({
      allowedOrigins: ["http://localhost:5173", "https://shop.example.com"],
    });
  });

  it("allows the local web app when the variable is missing", () => {
    expect(corsConfig()).toEqual({ allowedOrigins: ["http://localhost:5173"] });
  });

  it.each([
    "",
    "*",
    "shop.example.com",
    "https://shop.example.com/",
    "https://shop.example.com/store",
    "https://shop.example.com,",
  ])("rejects %j", (value) => {
    process.env.CORS_ALLOWED_ORIGINS = value;

    expect(() => corsConfig()).toThrow("CORS_ALLOWED_ORIGINS");
  });
});
