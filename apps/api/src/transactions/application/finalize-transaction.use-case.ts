import { Inject, Injectable } from "@nestjs/common";
import type { PaymentOutcome, Transaction } from "../domain/transaction";
import { TransactionNotFoundError } from "../domain/transaction-not-found.error";
import type { TransactionRepository } from "../domain/transaction.repository";
import { TRANSACTION_REPOSITORY } from "../domain/transaction.repository";
import type { UnitOfWork } from "./unit-of-work";
import { UNIT_OF_WORK } from "./unit-of-work";

@Injectable()
export class FinalizeTransactionUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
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

    const saved = await this.unitOfWork.run(async ({ transactions, products }) => {
      const result = await transactions.saveFinalized(finalized.value);

      if (result.ok && result.value.shouldReturnStock()) {
        await products.returnStock(result.value.productId, result.value.quantity);
      }

      return result;
    });

    return saved.ok ? saved.value : this.getCurrent(transaction.id);
  }

  /** Another request finalized it first, so its result is the one that counts. */
  private async getCurrent(id: string): Promise<Transaction> {
    const current = await this.transactions.findById(id);

    if (!current) {
      throw new TransactionNotFoundError(id);
    }

    return current;
  }
}
