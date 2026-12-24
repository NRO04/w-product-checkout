import { Inject, Injectable } from "@nestjs/common";
import type { PaymentOutcome, Transaction } from "../domain/transaction";
import type { TransactionRepository } from "../domain/transaction.repository";
import { TRANSACTION_REPOSITORY } from "../domain/transaction.repository";

@Injectable()
export class FinalizeTransactionUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
  ) {}

  /** Repeating it is safe: a transaction that already has a final status stays the same. */
  async execute(
    transaction: Transaction,
    { status, reason }: Omit<PaymentOutcome, "finalizedAt">,
  ): Promise<Transaction> {
    const finalized = transaction.finalize({ status, reason, finalizedAt: new Date() });

    if (!finalized.ok) {
      return transaction;
    }

    return this.transactions.saveFinalized(finalized.value);
  }
}
