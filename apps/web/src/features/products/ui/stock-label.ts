/**
 * Describes how many units are left.
 *
 * @param stock - Units available.
 * @returns `Sold out`, `Last one`, or the number of units, like `12 left`.
 * @author Nicolas Rengifo
 */
export function getStockLabel(stock: number): string {
  if (stock === 0) return "Sold out";
  if (stock === 1) return "Last one";

  return `${stock} left`;
}
