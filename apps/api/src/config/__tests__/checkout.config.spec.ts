import { checkoutConfig } from "../checkout.config";

describe("checkoutConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {};
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("reads each fee as a number", () => {
    process.env.CHECKOUT_BASE_FEE_IN_CENTS = "500000";
    process.env.CHECKOUT_DELIVERY_FEE_IN_CENTS = "0";

    expect(checkoutConfig()).toEqual({ baseFeeInCents: 500_000, deliveryFeeInCents: 0 });
  });

  it("uses the default fees when the variables are missing", () => {
    expect(checkoutConfig()).toEqual({ baseFeeInCents: 300_000, deliveryFeeInCents: 990_000 });
  });

  describe.each(["CHECKOUT_BASE_FEE_IN_CENTS", "CHECKOUT_DELIVERY_FEE_IN_CENTS"])("%s", (name) => {
    it.each(["", "abc", "-1", "10.5", "99999999999999999999"])("rejects %j", (value) => {
      process.env[name] = value;

      expect(() => checkoutConfig()).toThrow(name);
    });
  });
});
