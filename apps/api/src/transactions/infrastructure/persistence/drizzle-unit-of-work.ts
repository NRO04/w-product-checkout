import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { TransactionRollbackError } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DrizzleProductRepository } from "../../../products/infrastructure/persistence/drizzle-product.repository";
import type { Result } from "../../../shared/result";
import type { UnitOfWork, UnitOfWorkRepositories } from "../../application/unit-of-work";
import { DrizzleCustomerRepository } from "./drizzle-customer.repository";
import { DrizzleTransactionRepository } from "./drizzle-transaction.repository";

@Injectable()
export class DrizzleUnitOfWork implements UnitOfWork {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async run<T, E>(
    work: (repositories: UnitOfWorkRepositories) => Promise<Result<T, E>>,
  ): Promise<Result<T, E>> {
    let failed: Result<T, E> | undefined;

    try {
      return await this.db.transaction(async (tx) => {
        const result = await work({
          customers: new DrizzleCustomerRepository(tx),
          transactions: new DrizzleTransactionRepository(tx),
          products: new DrizzleProductRepository(tx),
        });

        if (!result.ok) {
          failed = result;
          // Drizzle only undoes the changes when something is thrown, and this throws.
          tx.rollback();
        }

        return result;
      });
    } catch (error) {
      if (failed && error instanceof TransactionRollbackError) {
        return failed;
      }

      throw error;
    }
  }
}
