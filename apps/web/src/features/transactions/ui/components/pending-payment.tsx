import { primaryButton } from "#/shared/ui/primary-button";
import type { Transaction } from "../../api/transaction.schema";
import { PurchasedProduct } from "./purchased-product";
import { ResultLayout } from "./result-layout";
import { TransactionDetails } from "./transaction-details";

interface PendingPaymentProps {
  transaction: Transaction;
  /** It's taking longer than usual. */
  isSlow: boolean;
  isChecking: boolean;
  onCheck: () => void;
}

export function PendingPayment({ transaction, isSlow, isChecking, onCheck }: PendingPaymentProps) {
  return (
    <ResultLayout
      tone="pending"
      title={isSlow ? "This is taking longer than usual" : "Confirming your payment"}
    >
      <p className="text-body">
        {isSlow
          ? "Your bank hasn't answered yet. Please don't pay again: your units are on hold and we'll keep checking from this page."
          : "This usually takes a few seconds. If you refresh, you'll come back to this page and won't be charged twice."}
      </p>
      <PurchasedProduct
        productId={transaction.productId}
        quantity={transaction.quantity}
        note="Units on hold for you"
      />
      <TransactionDetails transaction={transaction} />
      {isSlow && (
        <button
          type="button"
          disabled={isChecking}
          onClick={onCheck}
          className={`${primaryButton} mt-auto disabled:cursor-default disabled:opacity-60 md:mt-0`}
        >
          Check again
        </button>
      )}
    </ResultLayout>
  );
}
