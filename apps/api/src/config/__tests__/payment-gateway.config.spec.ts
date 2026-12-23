import { paymentGatewayConfig } from "../payment-gateway.config";

describe("paymentGatewayConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      PAYMENT_GATEWAY_URL: "https://gateway.example.com/v1",
      PAYMENT_GATEWAY_PRIVATE_KEY: "private-key",
      PAYMENT_GATEWAY_INTEGRITY_SECRET: "integrity-secret",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("maps each variable to its setting", () => {
    expect(paymentGatewayConfig()).toEqual({
      url: "https://gateway.example.com/v1",
      privateKey: "private-key",
      integritySecret: "integrity-secret",
    });
  });

  const variables = [
    "PAYMENT_GATEWAY_URL",
    "PAYMENT_GATEWAY_PRIVATE_KEY",
    "PAYMENT_GATEWAY_INTEGRITY_SECRET",
  ];

  it.each(variables)("fails when %s is missing", (name) => {
    delete process.env[name];

    expect(() => paymentGatewayConfig()).toThrow(name);
  });

  it.each(variables)("fails when %s is empty", (name) => {
    process.env[name] = "";

    expect(() => paymentGatewayConfig()).toThrow(name);
  });
});
