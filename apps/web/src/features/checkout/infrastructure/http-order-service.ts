import { z } from "zod";
import { err, ok } from "#/shared/lib/result";
import type { Order, OrderService, PlaceOrderError } from "../domain/order";

/** The API waits for the payment gateway before answering. */
const TIMEOUT_IN_MS = 30_000;

const placedOrderSchema = z.object({ data: z.object({ id: z.uuid() }) });

const ERRORS: Record<number, PlaceOrderError> = {
  400: "INVALID",
  404: "INVALID",
  409: "OUT_OF_STOCK",
  422: "ORDER_CHANGED",
};

/**
 * Creates the service that sends the orders to our API.
 *
 * @param apiUrl - Without the version or a final slash.
 * @author Nicolas Rengifo
 */
export function createHttpOrderService(apiUrl: string): OrderService {
  return {
    async place(order, idempotencyKey) {
      try {
        const response = await fetch(`${apiUrl}/api/v1/transactions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
          body: JSON.stringify(toRequestBody(order)),
          signal: AbortSignal.timeout(TIMEOUT_IN_MS),
        });
        if (!response.ok) return err(ERRORS[response.status] ?? "UNCONFIRMED");

        const { data } = placedOrderSchema.parse(await response.json());
        return ok(data.id);
      } catch {
        return err("UNCONFIRMED");
      }
    },
  };
}

function toRequestBody({ productId, quantity, card, delivery, acceptance }: Order) {
  const { fullName, email, phoneNumber, recipientName = fullName, ...address } = delivery;

  return {
    productId,
    quantity,
    customer: { fullName, email, phoneNumber },
    delivery: { recipientName, phoneNumber, ...address },
    payment: {
      cardToken: card.token,
      cardBrand: card.brand.toUpperCase(),
      cardLastFour: card.lastFour,
      installments: card.installments,
    },
    acceptance: {
      termsToken: acceptance.termsToken,
      personalDataToken: acceptance.personalDataToken,
    },
  };
}
