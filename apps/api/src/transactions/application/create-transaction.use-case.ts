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
import { type Transaction, TransactionStatus } from "../domain/transaction";
import type {
  CreatedTransaction,
  NewTransaction,
  TransactionRepository,
} from "../domain/transaction.repository";
import { TRANSACTION_REPOSITORY } from "../domain/transaction.repository";
import { FinalizeTransactionUseCase } from "./finalize-transaction.use-case";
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
   * Repeating it with the same idempotency key is safe: it returns the first transaction and doesn't
   * charge again.
   *
   * @param input - The purchase, with the token of the card.
   * @returns The transaction, `ProductNotFoundError`, or `InsufficientStockError`. It's `PENDING` until
   * the gateway gives a final result, and a failed payment is a transaction too, not an error.
   * @author Nicolas Rengifo
   */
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

    if (!summary.ok) {
      return summary;
    }

    // It's saved before charging, so a payment can never exist without a record of it. The charge
    // stays out of the unit of work: a slow gateway would keep the product locked, and undoing
    // the changes wouldn't undo the payment.
    const created = await this.save(input, summary.value);

    if (!created.ok || !created.value.isNew) {
      return created;
    }

    return ok({ transaction: await this.charge(created.value.transaction, input), isNew: true });
  }

  private save(
    input: CreateTransactionInput,
    summary: CheckoutSummary,
  ): Promise<Result<CreatedTransaction, InsufficientStockError>> {
    const { productId, quantity } = summary;

    return this.unitOfWork.run(async ({ customers, transactions, products }) => {
      const customerId = await customers.findOrCreate(input.customer);
      const created = await transactions.create(toNewTransaction(input, summary, customerId));

      // The stock goes last, so other buyers of the same product wait as little as possible.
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

    // Without an answer the card may have been charged, so it can't be marked as failed.
    return transaction;
  }
}

function toNewTransaction(
  { idempotencyKey, delivery, payment }: CreateTransactionInput,
  summary: CheckoutSummary,
  customerId: string,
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
    customerId,
    delivery,
  };
}
