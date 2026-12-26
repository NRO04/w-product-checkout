import { z } from "zod";
import { err, ok, type Result } from "../../../shared/result";
import { type GatewayPayment, PaymentGatewayUnavailableError } from "../../domain/payment-gateway";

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

export interface GatewayResponse {
  status: number;
  body: unknown;
}

export function toPayment(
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
export function toReason(body: unknown): string {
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
