import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { TransactionNotFound } from "#/features/transactions/ui/pages/transaction-not-found";
import { TransactionPage } from "#/features/transactions/ui/pages/transaction-page";

const transactionIdSchema = z.uuid();

export const Route = createFileRoute("/transactions/$transactionId")({
  beforeLoad: ({ params }) => {
    if (!transactionIdSchema.safeParse(params.transactionId).success) throw notFound();
  },
  component: TransactionRoute,
  notFoundComponent: TransactionNotFound,
});

function TransactionRoute() {
  const { transactionId } = Route.useParams();

  return <TransactionPage key={transactionId} transactionId={transactionId} />;
}
