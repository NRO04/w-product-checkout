import { Link } from "@tanstack/react-router";
import type { Transaction } from "../../api/transaction.schema";
import { PurchasedProduct } from "./purchased-product";
import { ResultLayout } from "./result-layout";
import { TransactionDetails } from "./transaction-details";

export function ApprovedPayment({ transaction }: { transaction: Transaction }) {
  const { productId, quantity } = transaction;

  return (
    <ResultLayout tone="success" title="Paid. It's all yours.">
      <PurchasedProduct productId={productId} quantity={quantity} note="Delivery confirmed" />
      <TransactionDetails transaction={transaction} />
      <Link
        to="/products/$productId"
        params={{ productId }}
        className="mt-auto flex h-13 shrink-0 items-center justify-center rounded-full bg-ink font-bold text-white md:mt-0"
      >
        Back to the product
      </Link>
    </ResultLayout>
  );
}
