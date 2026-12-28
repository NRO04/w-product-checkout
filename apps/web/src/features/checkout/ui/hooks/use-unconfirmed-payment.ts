import { useAppSelector } from "#/app/hooks";
import type { CheckoutItem } from "../../api/checkout.api";

/**
 * Finds the payment of this order that was sent without getting an answer.
 *
 * @remarks
 * If the order arrived, it already took its units. So the user must be able to send it again even if
 * the product is now sold out.
 *
 * @author Nicolas Rengifo
 */
export function useUnconfirmedPayment({ productId, quantity }: CheckoutItem) {
  return useAppSelector(({ checkout: { payment } }) =>
    payment?.productId === productId && payment.quantity === quantity ? payment : undefined,
  );
}
