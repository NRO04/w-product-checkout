import type { InsufficientStockError } from "../../checkout/domain/insufficient-stock.error";
import type { Result } from "../../shared/result";
import type { Customer } from "./customer";
import type { Delivery } from "./delivery";
import type { Transaction, TransactionAmounts, TransactionCard } from "./transaction";

export const TRANSACTION_REPOSITORY = Symbol("TRANSACTION_REPOSITORY");

/** It has no status because a transaction always starts as `PENDING`. */
export interface NewTransaction {
  /** Identifies the payment attempt, so sending it twice doesn't charge twice. */
  idempotencyKey: string;
  reference: string;
  productId: string;
  quantity: number;
  amounts: TransactionAmounts;
  card: TransactionCard;
  customer: Customer;
  delivery: Delivery;
}

export interface CreatedTransaction {
  transaction: Transaction;
  /** `false` when the idempotency key already had a transaction. */
  isNew: boolean;
}

export interface TransactionRepository {
  findById(id: string): Promise<Transaction | null>;
  findByIdempotencyKey(idempotencyKey: string): Promise<Transaction | null>;
  /**
   * Saves the transaction, its customer and its delivery, and takes the units out of the stock.
   * Either everything is saved or nothing is.
   */
  create(
    newTransaction: NewTransaction,
  ): Promise<Result<CreatedTransaction, InsufficientStockError>>;
  saveGatewayTransactionId(id: string, gatewayTransactionId: string): Promise<Transaction>;
  /**
   * Saves the final status, updates the delivery and returns the units to the stock if needed.
   * If another request finalized it first, nothing changes and that transaction is returned.
   */
  saveFinalized(transaction: Transaction): Promise<Transaction>;
}
