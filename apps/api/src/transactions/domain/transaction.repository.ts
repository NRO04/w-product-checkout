import type { Result } from "../../shared/result";
import type { Delivery, DeliverySummary } from "./delivery";
import type { Transaction, TransactionAmounts, TransactionCard } from "./transaction";
import type { TransactionAlreadyFinalizedError } from "./transaction-already-finalized.error";

export const TRANSACTION_REPOSITORY = Symbol("TRANSACTION_REPOSITORY");

/** Data of a transaction that isn't saved yet. */
export interface NewTransaction {
  /** Identifies the payment attempt. */
  idempotencyKey: string;
  /** Identifies what was bought, to compare it if the key is repeated. */
  requestHash: string;
  reference: string;
  productId: string;
  quantity: number;
  amounts: TransactionAmounts;
  card: TransactionCard;
  customerId: string;
  delivery: Delivery;
}

/** Transaction that is saved with an idempotency key. */
export interface PaymentAttempt {
  transaction: Transaction;
  requestHash: string;
}

export interface CreatedPaymentAttempt extends PaymentAttempt {
  /** `false` when the idempotency key already had a transaction. */
  isNew: boolean;
}

export interface FindPendingParams {
  createdBefore: Date;
  /** Last id of the previous page. */
  after?: string;
  limit: number;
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
   * @returns The transaction and the hash of its request, or `null` if the key hasn't been used.
   * @author Nicolas Rengifo
   */
  findByIdempotencyKey(idempotencyKey: string): Promise<PaymentAttempt | null>;
  /**
   * Finds a page of the transactions that are still pending, from the oldest to the newest.
   *
   * @returns Their ids, or an empty list when there are no more.
   * @author Nicolas Rengifo
   */
  findPendingIds(params: FindPendingParams): Promise<string[]>;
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
  create(newTransaction: NewTransaction): Promise<CreatedPaymentAttempt>;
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
   * @returns The saved transaction, or `TransactionAlreadyFinalizedError` if another request
   * finalized it first.
   * @author Nicolas Rengifo
   */
  saveFinalized(
    transaction: Transaction,
  ): Promise<Result<Transaction, TransactionAlreadyFinalizedError>>;
}
