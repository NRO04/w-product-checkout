import { Controller, Get, Query } from "@nestjs/common";
import { GetCheckoutSummaryUseCase } from "../../application/get-checkout-summary.use-case";
import { toCheckoutHttpException } from "./checkout-http-exception";
import type { CheckoutSummaryQueryDto } from "./dto/checkout-summary-query.dto";
import { checkoutSummaryQuerySchema } from "./dto/checkout-summary-query.dto";
import type { CheckoutSummaryResponseDto } from "./dto/checkout-summary-response.dto";
import { toCheckoutSummaryResponse } from "./dto/checkout-summary-response.dto";

@Controller("checkout")
export class CheckoutController {
  constructor(private readonly getCheckoutSummary: GetCheckoutSummaryUseCase) {}

  /**
   * `GET /checkout/summary`: gets what a purchase would cost, without reserving the units.
   *
   * @param query - `productId` and `quantity`.
   * @returns 200 with the amounts in cents.
   * @throws HttpException - 404 `PRODUCT_NOT_FOUND` or 409 `INSUFFICIENT_STOCK`.
   * @author Nicolas Rengifo
   */
  @Get("summary")
  async getSummary(
    @Query({ schema: checkoutSummaryQuerySchema }) query: CheckoutSummaryQueryDto,
  ): Promise<CheckoutSummaryResponseDto> {
    const result = await this.getCheckoutSummary.execute(query);

    if (!result.ok) throw toCheckoutHttpException(result.error);

    return toCheckoutSummaryResponse(result.value);
  }
}
