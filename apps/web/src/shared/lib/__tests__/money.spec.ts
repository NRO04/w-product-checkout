import { formatCop } from "../money";

describe("formatCop", () => {
  it.each([
    [18_990_000, "$189.900"],
    [191_190_000, "$1.911.900"],
    [0, "$0"],
  ])("shows %d cents as %s", (cents, expected) => {
    expect(formatCop(cents)).toBe(expected);
  });
});
