import { buildProduct } from "../../application/__tests__/build-product";

describe("Product", () => {
  it.each([
    { stock: 2, quantity: 1, expected: true },
    { stock: 2, quantity: 2, expected: true },
    { stock: 2, quantity: 3, expected: false },
    { stock: 0, quantity: 1, expected: false },
  ])("with $stock in stock, hasStock($quantity) is $expected", ({ stock, quantity, expected }) => {
    expect(buildProduct({ stock }).hasStock(quantity)).toBe(expected);
  });
});
