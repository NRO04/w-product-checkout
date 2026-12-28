import type { Transaction } from "#/features/transactions/api/transaction.schema";

export function buildTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: "0199c0de-0000-7000-8000-000000000010",
    reference: "0199c0de-0000-7000-8000-000000000011",
    status: "APPROVED",
    productId: "0199c0de-0000-7000-8000-000000000001",
    quantity: 2,
    totalInCents: 39_270_000,
    card: { brand: "VISA", lastFour: "4242" },
    ...overrides,
  };
}
