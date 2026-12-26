import { err, ok } from "../../../shared/result";
import type { DeliverySummary } from "../../domain/delivery";
import { Transaction, type TransactionProps } from "../../domain/transaction";
import { TransactionAlreadyFinalizedError } from "../../domain/transaction-already-finalized.error";
import type { NewTransaction, TransactionRepository } from "../../domain/transaction.repository";

/** Follows the same rules as the real one. */
export class InMemoryTransactionRepository implements TransactionRepository {
  saved: { transaction: Transaction; idempotencyKey: string }[] = [];

  async findById(id: string) {
    return this.saved.find(({ transaction }) => transaction.id === id)?.transaction ?? null;
  }

  async findByIdempotencyKey(key: string) {
    return this.saved.find(({ idempotencyKey }) => idempotencyKey === key)?.transaction ?? null;
  }

  async findDelivery(transactionId: string): Promise<DeliverySummary | null> {
    const transaction = await this.findById(transactionId);

    if (!transaction) {
      return null;
    }

    const finalStatus = transaction.status === "APPROVED" ? "CONFIRMED" : "CANCELLED";

    return {
      id: `delivery-of-${transactionId}`,
      transactionId,
      status: transaction.isPending() ? "PENDING" : finalStatus,
    };
  }

  async create(newTransaction: NewTransaction) {
    const { idempotencyKey, reference, productId, quantity, amounts, card } = newTransaction;
    const existing = this.saved.find((item) => item.idempotencyKey === idempotencyKey);

    if (existing) {
      return { transaction: existing.transaction, isNew: false };
    }

    const transaction = new Transaction({
      id: `transaction-${this.saved.length + 1}`,
      reference,
      productId,
      quantity,
      amounts,
      card,
      status: "PENDING",
      statusReason: null,
      gatewayTransactionId: null,
      createdAt: new Date(),
      finalizedAt: null,
    });
    this.saved.push({ transaction, idempotencyKey });

    return { transaction, isNew: true };
  }

  async saveGatewayTransactionId(id: string, gatewayTransactionId: string) {
    return this.replace(id, { gatewayTransactionId });
  }

  async saveFinalized(transaction: Transaction) {
    // No `await` between the check and the change, so two requests can't both pass the check.
    const current = this.find(transaction.id).transaction;

    if (!current.isPending()) {
      return err(new TransactionAlreadyFinalizedError(transaction.id));
    }

    const { status, statusReason, finalizedAt } = transaction;

    return ok(this.replace(transaction.id, { status, statusReason, finalizedAt }));
  }

  private find(id: string) {
    const item = this.saved.find(({ transaction }) => transaction.id === id);

    if (!item) {
      throw new Error(`Transaction ${id} isn't saved`);
    }

    return item;
  }

  private replace(id: string, changes: Partial<TransactionProps>): Transaction {
    const item = this.find(id);
    const current = item.transaction;
    item.transaction = new Transaction({
      id,
      reference: current.reference,
      productId: current.productId,
      quantity: current.quantity,
      amounts: current.amounts,
      card: current.card,
      status: current.status,
      statusReason: current.statusReason,
      gatewayTransactionId: current.gatewayTransactionId,
      createdAt: current.createdAt,
      finalizedAt: current.finalizedAt,
      ...changes,
    });

    return item.transaction;
  }
}
