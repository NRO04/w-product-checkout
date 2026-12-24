import { buildProduct } from "../../../products/application/__tests__/build-product";
import { GetProductUseCase } from "../../../products/application/get-product.use-case";
import { ProductNotFoundError } from "../../../products/domain/product-not-found.error";
import { err, ok } from "../../../shared/result";
import { InsufficientStockError } from "../../domain/insufficient-stock.error";
import { GetCheckoutSummaryUseCase } from "../get-checkout-summary.use-case";

describe("GetCheckoutSummaryUseCase", () => {
  const findById = jest.fn();
  const useCase = new GetCheckoutSummaryUseCase(
    new GetProductUseCase({
      findAll: jest.fn(),
      findById,
      takeStock: jest.fn(),
      returnStock: jest.fn(),
    }),
    { baseFeeInCents: 300_000, deliveryFeeInCents: 990_000 },
  );

  beforeEach(() => {
    findById.mockReset();
  });

  it("returns the amounts of the purchase", async () => {
    const product = buildProduct({ priceInCents: 1_000_000, stock: 2 });
    findById.mockResolvedValue(product);

    await expect(useCase.execute({ productId: product.id, quantity: 2 })).resolves.toEqual(
      ok({
        productId: product.id,
        quantity: 2,
        unitPriceInCents: 1_000_000,
        currency: "COP",
        subtotalInCents: 2_000_000,
        baseFeeInCents: 300_000,
        deliveryFeeInCents: 990_000,
        totalInCents: 3_290_000,
      }),
    );
  });

  it("fails when there isn't enough stock", async () => {
    const product = buildProduct({ stock: 2 });
    findById.mockResolvedValue(product);

    await expect(useCase.execute({ productId: product.id, quantity: 3 })).resolves.toEqual(
      err(new InsufficientStockError(product.id)),
    );
  });

  it("keeps the error when the product isn't found", async () => {
    findById.mockResolvedValue(null);

    await expect(useCase.execute({ productId: "missing-id", quantity: 1 })).resolves.toEqual(
      err(new ProductNotFoundError("missing-id")),
    );
  });
});
