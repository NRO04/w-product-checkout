import { ConflictException, type HttpException, NotFoundException } from "@nestjs/common";
import type { CheckoutSummaryError } from "../../application/get-checkout-summary.use-case";

export function toCheckoutHttpException({ code, message }: CheckoutSummaryError): HttpException {
  switch (code) {
    case "PRODUCT_NOT_FOUND":
      return new NotFoundException(message, { errorCode: code });
    case "INSUFFICIENT_STOCK":
      return new ConflictException(message, { errorCode: code });
  }
}
