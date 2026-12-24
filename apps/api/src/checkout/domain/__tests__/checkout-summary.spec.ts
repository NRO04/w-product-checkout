import { calculateCheckoutSummary } from "../checkout-summary";

describe("calculateCheckoutSummary", () => {
  it("multiplies the price by the quantity and adds each fee once", () => {
    const item = {
      productId: "product-id",
      quantity: 3,
      unitPriceInCents: 1_000_000,
      currency: "COP",
    };
    const fees = { baseFeeInCents: 300_000, deliveryFeeInCents: 990_000 };

    expect(calculateCheckoutSummary(item, fees)).toEqual({
      ...item,
      ...fees,
      subtotalInCents: 3_000_000,
      totalInCents: 4_290_000,
    });
  });
});
