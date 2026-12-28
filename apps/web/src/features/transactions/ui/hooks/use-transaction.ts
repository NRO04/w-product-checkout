import { useEffect, useState } from "react";
import { transactionsApi } from "../../api/transactions.api";

const POLLING_INTERVAL_IN_MS = 2_000;
const SLOW_POLLING_INTERVAL_IN_MS = 5_000;
const SLOW_AFTER_IN_MS = 30_000;

/**
 * Gets a transaction, and keeps asking for it until its payment finishes.
 *
 * @returns The transaction, and `isSlow` when the payment is taking longer than usual.
 * @author Nicolas Rengifo
 */
export function useTransaction(transactionId: string) {
  const { useQueryState, useQuerySubscription } = transactionsApi.endpoints.getTransaction;
  const { currentData: transaction, error, isFetching } = useQueryState(transactionId);
  const isPending = transaction?.status === "PENDING";
  const isSlow = useIsSlow(isPending);
  const interval = isSlow ? SLOW_POLLING_INTERVAL_IN_MS : POLLING_INTERVAL_IN_MS;
  const { refetch } = useQuerySubscription(transactionId, {
    pollingInterval: isPending ? interval : 0,
  });

  return { transaction, error, isFetching, isSlow, refetch };
}

function useIsSlow(isWaiting: boolean): boolean {
  const [isLate, setIsLate] = useState(false);

  useEffect(() => {
    if (!isWaiting) return;

    const timer = setTimeout(() => setIsLate(true), SLOW_AFTER_IN_MS);
    return () => clearTimeout(timer);
  }, [isWaiting]);

  return isWaiting && isLate;
}
