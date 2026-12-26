import type { Result } from "../../shared/result";
import type { Delivery, DeliverySummary } from "./delivery";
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
  /**
   * Finds a transaction by its id.
   *
   * @returns The transaction, or `null` if it doesn't exist.
   * @author Nicolas Rengifo
   */
  findById(id: string): Promise<Transaction | null>;
  /**
   * Finds the transaction of a payment attempt.
   *
   * @returns The transaction, or `null` if the key hasn't been used.
   * @author Nicolas Rengifo
   */
  findByIdempotencyKey(idempotencyKey: string): Promise<Transaction | null>;
  /**
   * Finds the delivery of a transaction.
   *
   * @returns The delivery, or `null` if the transaction doesn't exist.
   * @author Nicolas Rengifo
   */
  findDelivery(transactionId: string): Promise<DeliverySummary | null>;
  /**
   * Saves a transaction and its delivery, both as `PENDING`.
   *
   * @returns The new transaction, or the saved one, with `isNew: false`, if its idempotency key was
   * already used.
   * @author Nicolas Rengifo
   */
  create(newTransaction: NewTransaction): Promise<CreatedTransaction>;
  /**
   * Saves the id that the gateway gave to the payment.
   *
   * @returns The updated transaction.
   * @throws Error - If the transaction isn't saved.
   * @author Nicolas Rengifo
   */
  saveGatewayTransactionId(id: string, gatewayTransactionId: string): Promise<Transaction>;
  /**
   * Saves the final status and updates the delivery: confirmed if it was approved, or cancelled.
   *
   * @param transaction - Already finalized with `Transaction.finalize`.
   * @returns The saved transaction, or `TransactionAlreadyFinalizedError`, changing nothing, if
   * another request finalized it first.
   * @author Nicolas Rengifo
   */
  saveFinalized(
    transaction: Transaction,
  ): Promise<Result<Transaction, TransactionAlreadyFinalizedError>>;
}
