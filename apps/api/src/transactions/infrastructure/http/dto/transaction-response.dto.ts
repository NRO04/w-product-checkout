import type { Transaction, TransactionStatus } from "../../../domain/transaction";

/** Doesn't include the customer or the address: there's no login to know who is asking. */
export interface TransactionResponseDto {
  id: string;
  reference: string;
  status: TransactionStatus;
  statusReason: string | null;
  productId: string;
  quantity: number;
  unitPriceInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: string;
  card: {
    brand: string;
    lastFour: string;
    installments: number;
  };
  finalizedAt: string | null;
}

export function toTransactionResponse(transaction: Transaction): TransactionResponseDto {
  const { amounts, card } = transaction;

  return {
    id: transaction.id,
    reference: transaction.reference,
    status: transaction.status,
    statusReason: transaction.statusReason,
    productId: transaction.productId,
    quantity: transaction.quantity,
    unitPriceInCents: amounts.unitPriceInCents,
    baseFeeInCents: amounts.baseFeeInCents,
    deliveryFeeInCents: amounts.deliveryFeeInCents,
    totalInCents: amounts.totalInCents,
    currency: amounts.currency,
    card: {
      brand: card.brand,
      lastFour: card.lastFour,
      installments: card.installments,
    },
    finalizedAt: transaction.finalizedAt?.toISOString() ?? null,
  };
}
