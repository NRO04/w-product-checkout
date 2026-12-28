import { err, type Result } from "#/shared/lib/result";
import { getDeliveryDetails } from "../domain/delivery";
import type { Order, PlaceOrderError } from "../domain/order";
import { orderAccepted, paymentForgotten, paymentSent } from "./checkout.slice";
import type { CheckoutThunk } from "./checkout-thunk";

interface PayInput extends Pick<Order, "productId" | "quantity" | "acceptance"> {
  totalInCents: number;
}

/**
 * Pays the order with the card and the delivery that the user saved.
 *
 * @remarks
 * The payment is saved before sending the order. If the answer never arrives, or the user refreshes,
 * paying again returns the same transaction.
 *
 * @returns The id of the transaction.
 * @author Nicolas Rengifo
 */
export function pay({
  totalInCents,
  ...input
}: PayInput): CheckoutThunk<Promise<Result<string, PlaceOrderError>>> {
  return async (dispatch, getState, { orderService }) => {
    const { card, delivery: form, payment } = getState().checkout;
    const delivery = getDeliveryDetails(form);
    if (!card || !delivery) return err("INVALID");

    const { productId, quantity } = input;
    const idempotencyKey = payment?.idempotencyKey ?? crypto.randomUUID();
    dispatch(paymentSent({ idempotencyKey, productId, quantity, totalInCents }));

    const placed = await orderService.place({ ...input, card, delivery }, idempotencyKey);
    if (placed.ok) dispatch(orderAccepted(placed.value));
    else if (placed.error !== "UNCONFIRMED") dispatch(paymentForgotten());

    return placed;
  };
}
