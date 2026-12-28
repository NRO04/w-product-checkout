import { MessagePage } from "#/shared/ui/message-page";
import { primaryButton } from "#/shared/ui/primary-button";
import { ApprovedPayment } from "../components/approved-payment";
import { FailedPayment } from "../components/failed-payment";
import { PendingPayment } from "../components/pending-payment";
import { ResultLayout } from "../components/result-layout";
import { useTransaction } from "../hooks/use-transaction";
import { TransactionNotFound } from "./transaction-not-found";

export function TransactionPage({ transactionId }: { transactionId: string }) {
  const { transaction, error, isFetching, isSlow, refetch } = useTransaction(transactionId);

  if (transaction) {
    const { status } = transaction;
    if (status === "APPROVED") return <ApprovedPayment transaction={transaction} />;
    if (status !== "PENDING") return <FailedPayment status={status} transaction={transaction} />;

    return (
      <PendingPayment
        transaction={transaction}
        isSlow={isSlow}
        isChecking={isFetching}
        onCheck={refetch}
      />
    );
  }

  if (error && "status" in error && error.status === 404) return <TransactionNotFound />;

  if (error) {
    return (
      <MessagePage
        title="We can't load your order"
        text="Your order is safe. Please don't pay again: check your connection and try to load it."
      >
        <button
          type="button"
          disabled={isFetching}
          onClick={refetch}
          className={`${primaryButton} disabled:cursor-default disabled:opacity-60`}
        >
          {isFetching ? "Loading…" : "Try again"}
        </button>
      </MessagePage>
    );
  }

  return (
    <ResultLayout tone="pending" title="Loading your order">
      <p className="text-body">This only takes a moment.</p>
    </ResultLayout>
  );
}
