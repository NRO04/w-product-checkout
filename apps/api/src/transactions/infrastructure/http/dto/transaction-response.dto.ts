import { z } from "zod";
import { type Transaction, TransactionStatus } from "../../../domain/transaction";

/** Doesn't include the customer or the address: there's no login to know who is asking. */
export const transactionResponseSchema = z
  .object({
    id: z.uuid(),
    reference: z.string(),
    status: z.enum(TransactionStatus),
    statusReason: z.string().nullable(),
    productId: z.uuid(),
    quantity: z.int(),
    unitPriceInCents: z.int(),
    baseFeeInCents: z.int(),
    deliveryFeeInCents: z.int(),
    totalInCents: z.int(),
    currency: z.string(),
    card: z.object({
      brand: z.string(),
      lastFour: z.string(),
      installments: z.int(),
    }),
    finalizedAt: z.iso.datetime().nullable(),
  })
  .meta({
    example: {
      id: "0199c0de-0000-7000-8000-000000000010",
      reference: "0199c0de-0000-7000-8000-000000000011",
      status: "APPROVED",
      statusReason: null,
      productId: "0199c0de-0000-7000-8000-000000000001",
      quantity: 2,
      unitPriceInCents: 18_990_000,
      baseFeeInCents: 300_000,
      deliveryFeeInCents: 990_000,
      totalInCents: 39_270_000,
      currency: "COP",
      card: { brand: "VISA", lastFour: "4242", installments: 1 },
      finalizedAt: "2026-12-26T15:00:05.000Z",
    },
  });

export type TransactionResponseDto = z.infer<typeof transactionResponseSchema>;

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
