import type { Result } from "../../shared/result";
import type { Delivery } from "./delivery";
import type { Transaction, TransactionAmounts, TransactionCard } from "./transaction";
import type { TransactionAlreadyFinalizedError } from "./transaction-already-finalized.error";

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
  customerId: string;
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
  /** Saves the transaction and its delivery. */
  create(newTransaction: NewTransaction): Promise<CreatedTransaction>;
  saveGatewayTransactionId(id: string, gatewayTransactionId: string): Promise<Transaction>;
  /**
   * Saves the final status and updates the delivery.
   * It fails, and nothing changes, if another request finalized it first.
   */
  saveFinalized(
    transaction: Transaction,
  ): Promise<Result<Transaction, TransactionAlreadyFinalizedError>>;
}
