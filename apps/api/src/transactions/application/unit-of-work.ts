import type { ProductRepository } from "../../products/domain/product.repository";
import type { Result } from "../../shared/result";
import type { CustomerRepository } from "../domain/customer.repository";
import type { TransactionRepository } from "../domain/transaction.repository";

export const UNIT_OF_WORK = Symbol("UNIT_OF_WORK");

/** Repositories that share one database transaction. */
export interface UnitOfWorkRepositories {
  customers: CustomerRepository;
  transactions: TransactionRepository;
  products: Pick<ProductRepository, "takeStock" | "returnStock">;
}

export interface UnitOfWork {
  /**
   * Saves every change made by `work`, or none of them if it returns an error or throws.
   *
   * @remarks
   * The changed rows stay locked until it ends.
   *
   * @param work - Makes the changes with the repositories that it receives.
   * @returns What `work` returned. If it throws, the same error is thrown.
   * @author Nicolas Rengifo
   */
  run<T, E>(
    work: (repositories: UnitOfWorkRepositories) => Promise<Result<T, E>>,
  ): Promise<Result<T, E>>;
}
