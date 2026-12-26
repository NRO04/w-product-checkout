import { Inject, Injectable } from "@nestjs/common";
import { err, type Result } from "../../shared/result";
import type { Transaction } from "../domain/transaction";
import type { TransactionRepository } from "../domain/transaction.repository";
import { TRANSACTION_REPOSITORY } from "../domain/transaction.repository";
import { GetTransactionUseCase } from "./get-transaction.use-case";

/** Time for the client to get the result by itself. */
const WAIT_IN_MS = 2 * 60_000;

/** How many payments are checked at the same time. */
const BATCH_SIZE = 5;

export interface Reconciliation {
  checked: number;
  /** How many got a final status. */
  finished: number;
  failures: { transactionId: string; error: unknown }[];
}

@Injectable()
export class ReconcilePendingTransactionsUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
    private readonly getTransaction: GetTransactionUseCase,
  ) {}

  /**
   * Gets the result of the payments that have been pending for more than 2 minutes.
   *
   * @remarks
   * If one fails, the rest are still checked.
   *
   * @param now - Current date.
   * @returns How many were checked and finished, and the ones that failed.
   * @author Nicolas Rengifo
   */
  async execute(now: Date): Promise<Reconciliation> {
    const createdBefore = new Date(now.getTime() - WAIT_IN_MS);
    const reconciliation: Reconciliation = { checked: 0, finished: 0, failures: [] };
    let after: string | undefined;
    let hasMore = true;

    while (hasMore) {
      const ids = await this.transactions.findPendingIds({
        createdBefore,
        after,
        limit: BATCH_SIZE,
      });
      const results = await Promise.all(
        ids.map(async (id) => ({ id, result: await this.check(id) })),
      );

      for (const { id, result } of results) {
        reconciliation.checked += 1;

        if (!result.ok) {
          reconciliation.failures.push({ transactionId: id, error: result.error });
        } else if (!result.value.isPending()) {
          reconciliation.finished += 1;
        }
      }

      after = ids.at(-1);
      hasMore = ids.length === BATCH_SIZE;
    }

    return reconciliation;
  }

  private async check(id: string): Promise<Result<Transaction, unknown>> {
    try {
      return await this.getTransaction.execute(id);
    } catch (error) {
      return err(error);
    }
  }
}
