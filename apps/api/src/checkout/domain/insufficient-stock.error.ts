export class InsufficientStockError extends Error {
  readonly code = "INSUFFICIENT_STOCK";
  constructor(readonly productId: string) {
    super(`Product ${productId} does not have enough stock to fulfill the requested quantity`);
    this.name = "InsufficientStockError";
  }
}
