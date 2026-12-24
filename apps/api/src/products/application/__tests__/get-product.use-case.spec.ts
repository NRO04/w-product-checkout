import { err, ok } from "../../../shared/result";
import { ProductNotFoundError } from "../../domain/product-not-found.error";
import type { ProductRepository } from "../../domain/product.repository";
import { GetProductUseCase } from "../get-product.use-case";
import { buildProduct } from "./build-product";

describe("GetProductUseCase", () => {
  const findById = jest.fn<ReturnType<ProductRepository["findById"]>, [string]>();
  const useCase = new GetProductUseCase({
    findAll: jest.fn(),
    findById,
    takeStock: jest.fn(),
    returnStock: jest.fn(),
  });

  beforeEach(() => {
    findById.mockReset();
  });

  it("returns the product", async () => {
    const product = buildProduct();
    findById.mockResolvedValue(product);

    await expect(useCase.execute(product.id)).resolves.toEqual(ok(product));
    expect(findById).toHaveBeenCalledWith(product.id);
  });

  it("returns a product that is out of stock", async () => {
    const product = buildProduct({ stock: 0 });
    findById.mockResolvedValue(product);

    await expect(useCase.execute(product.id)).resolves.toEqual(ok(product));
  });

  it("fails when the product doesn't exist", async () => {
    findById.mockResolvedValue(null);

    await expect(useCase.execute("missing-id")).resolves.toEqual(
      err(new ProductNotFoundError("missing-id")),
    );
  });

  it("fails when the product is inactive", async () => {
    const product = buildProduct({ isActive: false });
    findById.mockResolvedValue(product);

    await expect(useCase.execute(product.id)).resolves.toEqual(
      err(new ProductNotFoundError(product.id)),
    );
  });
});
