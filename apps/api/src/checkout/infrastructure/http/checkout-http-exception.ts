import { ConflictException, type HttpException, NotFoundException } from "@nestjs/common";
import type { CheckoutSummaryError } from "../../application/get-checkout-summary.use-case";

/**
 * Translates a checkout error to HTTP.
 *
 * @returns A 404 if the product isn't found, or a 409 if there aren't enough units.
 * @author Nicolas Rengifo
 */
export function toCheckoutHttpException({ code, message }: CheckoutSummaryError): HttpException {
  switch (code) {
    case "PRODUCT_NOT_FOUND":
      return new NotFoundException(message, { errorCode: code });
    case "INSUFFICIENT_STOCK":
      return new ConflictException(message, { errorCode: code });
  }
}
