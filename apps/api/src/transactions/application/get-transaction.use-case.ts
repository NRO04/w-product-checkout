import { Inject, Injectable } from "@nestjs/common";
import { err, ok, type Result } from "../../shared/result";
import type { PaymentGateway } from "../domain/payment-gateway";
import { PAYMENT_GATEWAY } from "../domain/payment-gateway";
import type { Transaction } from "../domain/transaction";
import { TransactionNotFoundError } from "../domain/transaction-not-found.error";
import type { TransactionRepository } from "../domain/transaction.repository";
import { TRANSACTION_REPOSITORY } from "../domain/transaction.repository";
import { FinalizeTransactionUseCase } from "./finalize-transaction.use-case";

@Injectable()
export class GetTransactionUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly finalizeTransaction: FinalizeTransactionUseCase,
  ) {}

  async execute(id: string): Promise<Result<Transaction, TransactionNotFoundError>> {
    const transaction = await this.transactions.findById(id);

    if (!transaction) {
      return err(new TransactionNotFoundError(id));
    }

    return ok(await this.refresh(transaction));
  }

  /** While it's pending, asks the gateway if the payment has finished. */
  private async refresh(transaction: Transaction): Promise<Transaction> {
    if (!transaction.isPending() || !transaction.gatewayTransactionId) {
      return transaction;
    }

    const payment = await this.gateway.findPayment(transaction.gatewayTransactionId);

    if (!payment.ok || payment.value.status === "PENDING") {
      return transaction;
    }

    const { status, reason } = payment.value;

    return this.finalizeTransaction.execute(transaction, { status, reason });
  }
}
