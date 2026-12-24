import { createHash } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { z } from "zod";
import { paymentGatewayConfig } from "../../../config/payment-gateway.config";
import { err, ok, type Result } from "../../../shared/result";
import {
  type ChargeRequest,
  type GatewayPayment,
  type PaymentGateway,
  PaymentGatewayUnavailableError,
  PaymentRejectedError,
} from "../../domain/payment-gateway";

const TIMEOUT_IN_MS = 15_000;

const paymentSchema = z.object({
  data: z.object({
    id: z.string().min(1),
    status: z.enum(["PENDING", "APPROVED", "DECLINED", "VOIDED", "ERROR"]),
    status_message: z.string().nullish(),
  }),
});

const validationErrorSchema = z.object({
  error: z.object({ messages: z.record(z.string(), z.unknown()) }),
});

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

    // A 4xx means it refused the request, so nothing was charged. After a 408 or a 5xx there's no
    // way to know.
    if (response && response.status >= 400 && response.status < 500 && response.status !== 408) {
      return err(new PaymentRejectedError(toReason(response.body)));
    }

    return toPayment(response);
  }

  async findPayment(id: string): Promise<Result<GatewayPayment, PaymentGatewayUnavailableError>> {
    return toPayment(await this.send(`/transactions/${encodeURIComponent(id)}`));
  }

  /** Proves that the amount wasn't changed on the way. The order of the fields matters. */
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

      if (!response.ok) {
        this.logger.warn(`${method} ${path} responded ${response.status}`);
      }

      return { status: response.status, body: await response.json() };
    } catch (error) {
      this.logger.error(`${method} ${path} failed`, error);

      return null;
    }
  }
}

interface GatewayResponse {
  status: number;
  body: unknown;
}

function toPayment(
  response: GatewayResponse | null,
): Result<GatewayPayment, PaymentGatewayUnavailableError> {
  const payment = paymentSchema.safeParse(response?.body);

  if (!payment.success) {
    return err(new PaymentGatewayUnavailableError());
  }

  const { id, status, status_message: reason } = payment.data.data;

  return ok({ id, status, reason: reason ?? null });
}

/** The customer sees it, so problems with our own keys aren't explained here. */
function toReason(body: unknown): string {
  const parsed = validationErrorSchema.safeParse(body);
  const messages = parsed.success ? collectMessages(parsed.data.error.messages) : [];

  return messages.join(". ") || "The payment couldn't be processed";
}

/** The gateway nests them when the invalid field is inside another one, like the card token. */
function collectMessages(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }

  return typeof value === "object" && value !== null
    ? Object.values(value).flatMap(collectMessages)
    : [];
}
