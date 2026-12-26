import type { Result } from "../../../shared/result";
import type { UnitOfWork, UnitOfWorkRepositories } from "../unit-of-work";
import { InMemoryTransactionRepository } from "./in-memory-transaction.repository";

/** In-memory version of `DrizzleUnitOfWork`. */
export class InMemoryUnitOfWork implements UnitOfWork {
  readonly transactions = new InMemoryTransactionRepository();
  isRunning = false;
  private last: Promise<unknown> = Promise.resolve();

  constructor(public stock = 10) {}

  /** Runs one at a time, like the database with the same rows. */
  run<T, E>(
    work: (repositories: UnitOfWorkRepositories) => Promise<Result<T, E>>,
  ): Promise<Result<T, E>> {
    const result = this.last.then(() => this.runAlone(work));
    this.last = result.catch(() => undefined);

    return result;
  }

  private async runAlone<T, E>(
    work: (repositories: UnitOfWorkRepositories) => Promise<Result<T, E>>,
  ): Promise<Result<T, E>> {
    const { stock } = this;
    const saved = this.transactions.saved.map((item) => ({ ...item }));
    let isDone = false;
    this.isRunning = true;

    try {
      const result = await work({
        customers: { findOrCreate: async ({ email }) => email },
        transactions: this.transactions,
        products: {
          takeStock: async (_id, quantity) => {
            const hasStock = this.stock >= quantity;
            this.stock -= hasStock ? quantity : 0;

            return hasStock;
          },
          returnStock: async (_id, quantity) => {
            this.stock += quantity;
          },
        },
      });
      isDone = result.ok;

      return result;
    } finally {
      this.isRunning = false;

      if (!isDone) {
        this.stock = stock;
        this.transactions.saved = saved;
      }
    }
  }
}
