import { Link } from "@tanstack/react-router";
import { primaryButton } from "#/shared/ui/primary-button";
import type { Transaction, TransactionStatus } from "../../api/transaction.schema";
import { ResultLayout } from "./result-layout";
import { TransactionDetails } from "./transaction-details";

export type FailedStatus = Exclude<TransactionStatus, "PENDING" | "APPROVED">;

const TITLES: Record<FailedStatus, string> = {
  DECLINED: "Your card was declined",
  VOIDED: "Your payment was canceled",
  ERROR: "We couldn't process your payment",
};

interface FailedPaymentProps {
  status: FailedStatus;
  transaction: Transaction;
}

export function FailedPayment({ status, transaction }: FailedPaymentProps) {
  const { productId, quantity } = transaction;

  return (
    <ResultLayout tone="failure" title={TITLES[status]}>
      <p className="text-body">
        You haven't been charged, and the units are back in stock. Your delivery details are saved,
        so you only need another card.
      </p>
      <TransactionDetails transaction={transaction} />
      <div className="mt-auto flex flex-col gap-2 md:mt-0">
        <Link
          to="/products/$productId"
          params={{ productId }}
          search={{ quantity, step: "card" }}
          className={primaryButton}
        >
          Try another card
        </Link>
        <Link
          to="/products/$productId"
          params={{ productId }}
          className="flex h-12 items-center justify-center font-semibold"
        >
          Back to the product
        </Link>
      </div>
    </ResultLayout>
  );
}
