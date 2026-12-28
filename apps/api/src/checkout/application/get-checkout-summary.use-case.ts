import { Inject, Injectable } from "@nestjs/common";
import { GetProductUseCase } from "../../products/application/get-product.use-case";
import type { ProductNotFoundError } from "../../products/domain/product-not-found.error";
import { err, ok, type Result } from "../../shared/result";
import type { CheckoutFees } from "../domain/checkout-fees";
import { CHECKOUT_FEES } from "../domain/checkout-fees";
import type { CheckoutSummary } from "../domain/checkout-summary";
import { calculateCheckoutSummary } from "../domain/checkout-summary";
import { InsufficientStockError } from "../domain/insufficient-stock.error";
import { isQuantityAllowed } from "../domain/max-units-per-purchase";
import { QuantityNotAllowedError } from "../domain/quantity-not-allowed.error";

export interface CheckoutSummaryInput {
  productId: string;
  quantity: number;
}

export type CheckoutSummaryError =
  | ProductNotFoundError
  | InsufficientStockError
  | QuantityNotAllowedError;

@Injectable()
export class GetCheckoutSummaryUseCase {
  constructor(
    private readonly getProduct: GetProductUseCase,
    @Inject(CHECKOUT_FEES) private readonly fees: CheckoutFees,
  ) {}

  /**
   * Gets what a purchase would cost.
   *
   * @remarks
   * The stock isn't reserved.
   *
   * @param input - Product and quantity.
   * @returns The summary, `QuantityNotAllowedError`, `ProductNotFoundError`, or
   * `InsufficientStockError`.
   * @author Nicolas Rengifo
   */
  async execute({
    productId,
    quantity,
  }: CheckoutSummaryInput): Promise<Result<CheckoutSummary, CheckoutSummaryError>> {
    if (!isQuantityAllowed(quantity)) {
      return err(new QuantityNotAllowedError(quantity));
    }

    const result = await this.getProduct.execute(productId);

    return result
      .andThen((product) =>
        product.hasStock(quantity) ? ok(product) : err(new InsufficientStockError(productId)),
      )
      .map(({ priceInCents: unitPriceInCents, currency }) =>
        calculateCheckoutSummary({ productId, quantity, unitPriceInCents, currency }, this.fees),
      );
  }
}
