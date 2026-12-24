import { randomUUID } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import {
  type CheckoutSummaryError,
  GetCheckoutSummaryUseCase,
} from "../../checkout/application/get-checkout-summary.use-case";
import type { CheckoutSummary } from "../../checkout/domain/checkout-summary";
import { ok, type Result } from "../../shared/result";
import type { Customer } from "../domain/customer";
import type { Delivery } from "../domain/delivery";
import type { PaymentAcceptance, PaymentGateway } from "../domain/payment-gateway";
import { PAYMENT_GATEWAY } from "../domain/payment-gateway";
import type { Transaction } from "../domain/transaction";
import type {
  CreatedTransaction,
  NewTransaction,
  TransactionRepository,
} from "../domain/transaction.repository";
import { TRANSACTION_REPOSITORY } from "../domain/transaction.repository";
import { FinalizeTransactionUseCase } from "./finalize-transaction.use-case";

export interface CreateTransactionInput {
  idempotencyKey: string;
  productId: string;
  quantity: number;
  customer: Customer;
  delivery: Delivery;
  payment: {
    cardToken: string;
    cardBrand: string;
    cardLastFour: string;
    installments: number;
  };
  acceptance: PaymentAcceptance;
}

@Injectable()
export class CreateTransactionUseCase {
  constructor(
    private readonly getCheckoutSummary: GetCheckoutSummaryUseCase,
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly finalizeTransaction: FinalizeTransactionUseCase,
  ) {}

  async execute(
    input: CreateTransactionInput,
  ): Promise<Result<CreatedTransaction, CheckoutSummaryError>> {
    // Checked before the stock: a repeated request must get its transaction even if, by buying
    // the last unit, it left the product sold out.
    const existing = await this.transactions.findByIdempotencyKey(input.idempotencyKey);

    if (existing) {
      return ok({ transaction: existing, isNew: false });
    }

    const summary = await this.getCheckoutSummary.execute(input);
    const newTransaction = summary.map((value) => toNewTransaction(input, value));

    if (!newTransaction.ok) {
      return newTransaction;
    }

    // It's saved before charging, so a payment can never exist without a record of it.
    const created = await this.transactions.create(newTransaction.value);

    if (!created.ok || !created.value.isNew) {
      return created;
    }

    return ok({ transaction: await this.charge(created.value.transaction, input), isNew: true });
  }

  private async charge(
    transaction: Transaction,
    { customer, payment, acceptance }: CreateTransactionInput,
  ): Promise<Transaction> {
    const charged = await this.gateway.charge({
      reference: transaction.reference,
      amountInCents: transaction.amounts.totalInCents,
      currency: transaction.amounts.currency,
      customerEmail: customer.email,
      cardToken: payment.cardToken,
      installments: payment.installments,
      acceptance,
    });

    if (charged.ok) {
      const { id, status, reason } = charged.value;
      const saved = await this.transactions.saveGatewayTransactionId(transaction.id, id);

      return status === "PENDING"
        ? saved
        : this.finalizeTransaction.execute(saved, { status, reason });
    }

    if (charged.error.code === "PAYMENT_REJECTED") {
      const { reason } = charged.error;

      return this.finalizeTransaction.execute(transaction, { status: "ERROR", reason });
    }

    // Without an answer the card may have been charged, so it can't be marked as failed.
    return transaction;
  }
}

function toNewTransaction(
  { idempotencyKey, customer, delivery, payment }: CreateTransactionInput,
  summary: CheckoutSummary,
): NewTransaction {
  return {
    idempotencyKey,
    reference: randomUUID(),
    productId: summary.productId,
    quantity: summary.quantity,
    amounts: {
      currency: summary.currency,
      unitPriceInCents: summary.unitPriceInCents,
      baseFeeInCents: summary.baseFeeInCents,
      deliveryFeeInCents: summary.deliveryFeeInCents,
      totalInCents: summary.totalInCents,
    },
    card: {
      brand: payment.cardBrand,
      lastFour: payment.cardLastFour,
      installments: payment.installments,
    },
    customer,
    delivery,
  };
}
