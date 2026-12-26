import { type HttpException, UnprocessableEntityException } from "@nestjs/common";
import { toCheckoutHttpException } from "../../../checkout/infrastructure/http/checkout-http-exception";
import type { CreateTransactionError } from "../../application/create-transaction.use-case";

/**
 * Translates an error of a purchase to HTTP.
 *
 * @returns A 422 if the idempotency key belongs to a different purchase, or the error of the
 * checkout.
 * @author Nicolas Rengifo
 */
export function toCreateTransactionHttpException(error: CreateTransactionError): HttpException {
  if (error.code === "IDEMPOTENCY_KEY_REUSED") {
    return new UnprocessableEntityException(error.message, { errorCode: error.code });
  }

  return toCheckoutHttpException(error);
}
