import { z } from "zod";
import { err, ok, type Result } from "../../../shared/result";
import { type GatewayPayment, PaymentGatewayUnavailableError } from "../../domain/payment-gateway";

const paymentSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "APPROVED", "DECLINED", "VOIDED", "ERROR"]),
  status_message: z.string().nullish(),
});

const paymentResponseSchema = z.object({ data: paymentSchema });
const paymentListResponseSchema = z.object({ data: z.array(paymentSchema) });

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
  const parsed = paymentResponseSchema.safeParse(response?.body);

  return parsed.success
    ? ok(toGatewayPayment(parsed.data.data))
    : err(new PaymentGatewayUnavailableError());
}

/** Only an empty list means that there's no payment. Any other answer leaves the doubt. */
export function toFirstPayment(
  response: GatewayResponse | null,
): Result<GatewayPayment | null, PaymentGatewayUnavailableError> {
  const parsed = paymentListResponseSchema.safeParse(response?.body);

  if (!parsed.success) {
    return err(new PaymentGatewayUnavailableError());
  }

  const [payment] = parsed.data.data;

  return ok(payment ? toGatewayPayment(payment) : null);
}

function toGatewayPayment({
  id,
  status,
  status_message: reason,
}: z.infer<typeof paymentSchema>): GatewayPayment {
  return { id, status, reason: reason ?? null };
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
