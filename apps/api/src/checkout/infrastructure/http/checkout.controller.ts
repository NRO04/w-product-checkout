import {
  ConflictException,
  Controller,
  Get,
  type HttpException,
  NotFoundException,
  Query,
} from "@nestjs/common";
import type { CheckoutSummaryError } from "../../application/get-checkout-summary.use-case";
import { GetCheckoutSummaryUseCase } from "../../application/get-checkout-summary.use-case";
import type { CheckoutSummaryQueryDto } from "./dto/checkout-summary-query.dto";
import { checkoutSummaryQuerySchema } from "./dto/checkout-summary-query.dto";
import type { CheckoutSummaryResponseDto } from "./dto/checkout-summary-response.dto";
import { toCheckoutSummaryResponse } from "./dto/checkout-summary-response.dto";

@Controller("checkout")
export class CheckoutController {
  constructor(private readonly getCheckoutSummary: GetCheckoutSummaryUseCase) {}

  @Get("summary")
  async getSummary(
    @Query({ schema: checkoutSummaryQuerySchema }) query: CheckoutSummaryQueryDto,
  ): Promise<CheckoutSummaryResponseDto> {
    const result = await this.getCheckoutSummary.execute(query);

    if (!result.ok) throw toHttpException(result.error);

    return toCheckoutSummaryResponse(result.value);
  }
}

function toHttpException({ code, message }: CheckoutSummaryError): HttpException {
  switch (code) {
    case "PRODUCT_NOT_FOUND":
      return new NotFoundException(message, { errorCode: code });
    case "INSUFFICIENT_STOCK":
      return new ConflictException(message, { errorCode: code });
  }
}
