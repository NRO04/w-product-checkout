import { Transaction, type TransactionProps } from "../transaction";

export const buildTransaction = (overrides: Partial<TransactionProps> = {}): Transaction =>
  new Transaction({
    id: "0199c0de-0000-7000-8000-000000000010",
    reference: "reference-1",
    productId: "0199c0de-0000-7000-8000-000000000001",
    quantity: 2,
    amounts: {
      currency: "COP",
      unitPriceInCents: 1_000_000,
      baseFeeInCents: 300_000,
      deliveryFeeInCents: 990_000,
      totalInCents: 3_290_000,
    },
    card: { brand: "VISA", lastFour: "4242", installments: 1 },
    status: "PENDING",
    statusReason: null,
    gatewayTransactionId: "gateway-1",
    createdAt: new Date("2026-12-24T09:59:00Z"),
    finalizedAt: null,
    ...overrides,
  });
