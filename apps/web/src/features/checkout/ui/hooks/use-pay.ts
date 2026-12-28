import { useState } from "react";
import { useAppDispatch } from "#/app/hooks";
import { api } from "#/shared/api/api";
import { orderPlaced } from "../../application/checkout.slice";
import { pay } from "../../application/pay";
import type { PlaceOrderError } from "../../domain/order";

/**
 * Pays the order.
 *
 * @param onPaid - Takes the user to the result. It's called even if they closed the checkout while
 * waiting, because the order was already placed.
 * @author Nicolas Rengifo
 */
export function usePay(onPaid: (transactionId: string) => Promise<void>) {
  const dispatch = useAppDispatch();
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState<PlaceOrderError>();

  const submit = async (input: Parameters<typeof pay>[0]) => {
    setError(undefined);
    setIsPaying(true);
    const placed = await dispatch(pay(input));

    if (placed.ok) {
      await onPaid(placed.value);
      // After leaving, because the summary can't be shown without a card.
      dispatch(orderPlaced());
      return;
    }

    setIsPaying(false);
    setError(placed.error);
    // The stock that the page shows is old.
    if (placed.error !== "UNCONFIRMED") dispatch(api.util.invalidateTags(["Product"]));
  };

  return { pay: submit, isPaying, error };
}
