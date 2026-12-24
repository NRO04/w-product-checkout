import type { FindProductsParams, ProductRepository } from "../../domain/product.repository";
import { ListProductsUseCase } from "../list-products.use-case";
import { buildProduct } from "./build-product";

describe("ListProductsUseCase", () => {
  it("returns the requested page", async () => {
    const page = { items: [buildProduct()], total: 21 };
    const findAll = jest
      .fn<ReturnType<ProductRepository["findAll"]>, [FindProductsParams]>()
      .mockResolvedValue(page);
    const useCase = new ListProductsUseCase({
      findAll,
      findById: jest.fn(),
      takeStock: jest.fn(),
      returnStock: jest.fn(),
    });

    await expect(useCase.execute({ limit: 20, offset: 20 })).resolves.toEqual(page);
    expect(findAll).toHaveBeenCalledWith({ limit: 20, offset: 20 });
  });
});
