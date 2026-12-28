import { getStockLabel } from "../stock-label";

describe("getStockLabel", () => {
  it.each([
    [0, "Sold out"],
    [1, "Last one"],
    [2, "2 left"],
  ])("describes %d units as %s", (stock, expected) => {
    expect(getStockLabel(stock)).toBe(expected);
  });
});
