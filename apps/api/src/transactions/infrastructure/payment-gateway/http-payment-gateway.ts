import { createHash } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { paymentGatewayConfig } from "../../../config/payment-gateway.config";
import { err, type Result } from "../../../shared/result";
import {
  type ChargeRequest,
  type GatewayPayment,
  type PaymentGateway,
  PaymentGatewayUnavailableError,
  PaymentRejectedError,
} from "../../domain/payment-gateway";
import {
  type GatewayResponse,
  toFirstPayment,
  toPayment,
  toReason,
} from "./gateway-response.mapper";

const TIMEOUT_IN_MS = 15_000;

@Injectable()
export class HttpPaymentGateway implements PaymentGateway {
  private readonly logger = new Logger(HttpPaymentGateway.name);

  constructor(
    @Inject(paymentGatewayConfig.KEY)
    private readonly config: ConfigType<typeof paymentGatewayConfig>,
  ) {}

  async charge(
    request: ChargeRequest,
  ): Promise<Result<GatewayPayment, PaymentRejectedError | PaymentGatewayUnavailableError>> {
    const response = await this.send("/transactions", {
      method: "POST",
      body: JSON.stringify({
        reference: request.reference,
        amount_in_cents: request.amountInCents,
        currency: request.currency,
        signature: this.sign(request),
        customer_email: request.customerEmail,
        acceptance_token: request.acceptance.termsToken,
        accept_personal_auth: request.acceptance.personalDataToken,
        payment_method: {
          type: "CARD",
          token: request.cardToken,
          installments: request.installments,
        },
      }),
    });

    // With a 4xx nothing was charged. With a 408 or a 5xx, the card may have been charged.
    if (response && response.status >= 400 && response.status < 500 && response.status !== 408) {
      return err(new PaymentRejectedError(toReason(response.body)));
    }

    return toPayment(response);
  }

  async findPayment(id: string): Promise<Result<GatewayPayment, PaymentGatewayUnavailableError>> {
    return toPayment(await this.send(`/transactions/${encodeURIComponent(id)}`));
  }

  /** References are unique in the gateway, so there's one payment at most. */
  async findPaymentByReference(
    reference: string,
  ): Promise<Result<GatewayPayment | null, PaymentGatewayUnavailableError>> {
    return toFirstPayment(
      await this.send(`/transactions?reference=${encodeURIComponent(reference)}`),
    );
  }

  /** Integrity signature, with the fields in the order that the gateway requires. */
  private sign({ reference, amountInCents, currency }: ChargeRequest): string {
    return createHash("sha256")
      .update(`${reference}${amountInCents}${currency}${this.config.integritySecret}`)
      .digest("hex");
  }

  /** Returns `null` when there's no answer, or when it can't be read. */
  private async send(path: string, init: RequestInit = {}): Promise<GatewayResponse | null> {
    const method = init.method ?? "GET";

    try {
      const response = await fetch(`${this.config.url}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${this.config.privateKey}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(TIMEOUT_IN_MS),
      });

      if (response.status === 401 || response.status === 403) {
        this.logger.error(
          `${method} ${path} responded ${response.status}: check PAYMENT_GATEWAY_PRIVATE_KEY`,
        );
      } else if (!response.ok) {
        this.logger.warn(`${method} ${path} responded ${response.status}`);
      }

      return { status: response.status, body: await response.json() };
    } catch (error) {
      this.logger.error(`${method} ${path} failed`, error);

      return null;
    }
  }
}
