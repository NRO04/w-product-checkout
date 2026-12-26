import type { Result } from "../../shared/result";
import type { TransactionStatus } from "./transaction";

export const PAYMENT_GATEWAY = Symbol("PAYMENT_GATEWAY");

/** The customer accepted these terms in the browser, and the gateway asks for the proof. */
export interface PaymentAcceptance {
  termsToken: string;
  personalDataToken: string;
}

export interface ChargeRequest {
  reference: string;
  amountInCents: number;
  currency: string;
  customerEmail: string;
  cardToken: string;
  installments: number;
  acceptance: PaymentAcceptance;
}

export interface GatewayPayment {
  id: string;
  status: TransactionStatus;
  reason: string | null;
}

/** The gateway refused the request, so nothing was charged. */
export class PaymentRejectedError extends Error {
  readonly code = "PAYMENT_REJECTED";
  constructor(readonly reason: string) {
    super(`The payment gateway rejected the request: ${reason}`);
    this.name = "PaymentRejectedError";
  }
}

/** The gateway didn't answer, so there's no way to know if it charged or not. */
export class PaymentGatewayUnavailableError extends Error {
  readonly code = "PAYMENT_GATEWAY_UNAVAILABLE";
  constructor() {
    super("The payment gateway is not available");
    this.name = "PaymentGatewayUnavailableError";
  }
}

export interface PaymentGateway {
  /**
   * Charges a card. The gateway can answer before the payment has finished.
   *
   * @param request - Its `reference` can't be used twice.
   * @returns The payment, `PaymentRejectedError` if nothing was charged, or
   * `PaymentGatewayUnavailableError` if there's no way to know. A declined card isn't an error: it's a
   * payment with the `DECLINED` status.
   * @author Nicolas Rengifo
   */
  charge(
    request: ChargeRequest,
  ): Promise<Result<GatewayPayment, PaymentRejectedError | PaymentGatewayUnavailableError>>;
  /**
   * Gets how a payment is going.
   *
   * @param id - Id that the gateway gave to the payment.
   * @returns The payment, or `PaymentGatewayUnavailableError` if it can't be checked.
   * @author Nicolas Rengifo
   */
  findPayment(id: string): Promise<Result<GatewayPayment, PaymentGatewayUnavailableError>>;
  /**
   * Looks for a charge that was never answered, so its id isn't known.
   *
   * @param reference - The one that was sent in the charge.
   * @returns The payment, `null` only if the gateway says that it doesn't have it, or
   * `PaymentGatewayUnavailableError` if it can't be checked.
   * @author Nicolas Rengifo
   */
  findPaymentByReference(
    reference: string,
  ): Promise<Result<GatewayPayment | null, PaymentGatewayUnavailableError>>;
}
