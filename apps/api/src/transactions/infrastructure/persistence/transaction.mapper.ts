import type { TransactionRow } from "../../../database/schema";
import { Transaction } from "../../domain/transaction";

export function toTransaction(row: TransactionRow): Transaction {
  return new Transaction({
    id: row.id,
    reference: row.reference,
    productId: row.productId,
    quantity: row.quantity,
    amounts: {
      currency: row.currency,
      unitPriceInCents: row.unitPriceInCents,
      baseFeeInCents: row.baseFeeInCents,
      deliveryFeeInCents: row.deliveryFeeInCents,
      totalInCents: row.totalAmountInCents,
    },
    card: {
      brand: row.cardBrand,
      lastFour: row.cardLastFour,
      installments: row.installments,
    },
    status: row.status,
    statusReason: row.statusReason,
    gatewayTransactionId: row.gatewayTransactionId,
    createdAt: row.createdAt,
    finalizedAt: row.finalizedAt,
  });
}
