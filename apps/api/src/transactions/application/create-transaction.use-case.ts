import { randomUUID } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import {
  type CheckoutSummaryError,
  GetCheckoutSummaryUseCase,
} from "../../checkout/application/get-checkout-summary.use-case";
import type { CheckoutSummary } from "../../checkout/domain/checkout-summary";
import { InsufficientStockError } from "../../checkout/domain/insufficient-stock.error";
import { err, ok, type Result } from "../../shared/result";
import type { Customer } from "../domain/customer";
import type { Delivery } from "../domain/delivery";
import type { PaymentAcceptance, PaymentGateway } from "../domain/payment-gateway";
import { PAYMENT_GATEWAY } from "../domain/payment-gateway";
import { IdempotencyKeyReusedError } from "../domain/idempotency-key-reused.error";
import { type Transaction, TransactionStatus } from "../domain/transaction";
import type {
  CreatedPaymentAttempt,
  NewTransaction,
  PaymentAttempt,
  TransactionRepository,
} from "../domain/transaction.repository";
import { TRANSACTION_REPOSITORY } from "../domain/transaction.repository";
import { FinalizeTransactionUseCase } from "./finalize-transaction.use-case";
import { hashPurchase } from "./hash-purchase";
import type { UnitOfWork } from "./unit-of-work";
import { UNIT_OF_WORK } from "./unit-of-work";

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

export interface CreatedTransaction {
  transaction: Transaction;
  /** `false` when the idempotency key already had a transaction. */
  isNew: boolean;
}

export type CreateTransactionError = CheckoutSummaryError | IdempotencyKeyReusedError;

@Injectable()
export class CreateTransactionUseCase {
  constructor(
    private readonly getCheckoutSummary: GetCheckoutSummaryUseCase,
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly finalizeTransaction: FinalizeTransactionUseCase,
  ) {}

  /**
   * Saves a purchase, takes its units and charges the card.
   *
   * @remarks
   * If the idempotency key was already used for the same purchase, it returns that transaction, with
   * the price it had, without charging again.
   *
   * @param input - The purchase, with the token of the card.
   * @returns The transaction, `ProductNotFoundError`, `InsufficientStockError`, or
   * `IdempotencyKeyReusedError` if the key belongs to a different purchase. A failed payment is also
   * returned as a transaction.
   * @author Nicolas Rengifo
   */
  async execute(
    input: CreateTransactionInput,
  ): Promise<Result<CreatedTransaction, CreateTransactionError>> {
    const requestHash = hashPurchase(input);
    // A repeated request gets its transaction even if the product is now sold out.
    const existing = await this.transactions.findByIdempotencyKey(input.idempotencyKey);

    if (existing) {
      return repeat(existing, input.idempotencyKey, requestHash);
    }

    const summary = await this.getCheckoutSummary.execute(input);

    if (!summary.ok) {
      return summary;
    }

    // Saved before the charge, so there's no payment without a transaction. The charge is outside
    // the unit of work because a slow gateway would keep the product locked.
    const created = await this.save(input, summary.value, requestHash);

    if (!created.ok) {
      return created;
    }

    // Another request saved the same key first.
    if (!created.value.isNew) {
      return repeat(created.value, input.idempotencyKey, requestHash);
    }

    return ok({ transaction: await this.charge(created.value.transaction, input), isNew: true });
  }

  private save(
    input: CreateTransactionInput,
    summary: CheckoutSummary,
    requestHash: string,
  ): Promise<Result<CreatedPaymentAttempt, InsufficientStockError>> {
    const { productId, quantity } = summary;

    return this.unitOfWork.run(async ({ customers, transactions, products }) => {
      const customerId = await customers.findOrCreate(input.customer);
      const created = await transactions.create(
        toNewTransaction(input, summary, { customerId, requestHash }),
      );

      // The stock goes last to lock the product for less time.
      if (created.isNew && !(await products.takeStock(productId, quantity))) {
        return err(new InsufficientStockError(productId));
      }

      return ok(created);
    });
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

      return status === TransactionStatus.PENDING
        ? saved
        : this.finalizeTransaction.execute(saved, { status, reason });
    }

    if (charged.error.code === "PAYMENT_REJECTED") {
      const { reason } = charged.error;

      return this.finalizeTransaction.execute(transaction, {
        status: TransactionStatus.ERROR,
        reason,
      });
    }

    // Without an answer, the card may have been charged.
    return transaction;
  }
}

function repeat(
  { transaction, requestHash }: PaymentAttempt,
  idempotencyKey: string,
  newRequestHash: string,
): Result<CreatedTransaction, IdempotencyKeyReusedError> {
  return requestHash === newRequestHash
    ? ok({ transaction, isNew: false })
    : err(new IdempotencyKeyReusedError(idempotencyKey));
}

function toNewTransaction(
  { idempotencyKey, delivery, payment }: CreateTransactionInput,
  summary: CheckoutSummary,
  { customerId, requestHash }: Pick<NewTransaction, "customerId" | "requestHash">,
): NewTransaction {
  return {
    idempotencyKey,
    requestHash,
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
    customerId,
    delivery,
  };
}
