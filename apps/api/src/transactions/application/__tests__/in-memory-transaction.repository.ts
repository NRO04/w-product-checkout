import { InsufficientStockError } from "../../../checkout/domain/insufficient-stock.error";
import { err, ok } from "../../../shared/result";
import { Transaction, type TransactionProps } from "../../domain/transaction";
import type { NewTransaction, TransactionRepository } from "../../domain/transaction.repository";

/** Follows the same rules as the real one, including the stock. */
export class InMemoryTransactionRepository implements TransactionRepository {
  readonly saved: { transaction: Transaction; idempotencyKey: string }[] = [];

  constructor(public stock = 10) {}

  async findById(id: string) {
    return this.saved.find(({ transaction }) => transaction.id === id)?.transaction ?? null;
  }

  async findByIdempotencyKey(key: string) {
    return this.saved.find(({ idempotencyKey }) => idempotencyKey === key)?.transaction ?? null;
  }

  async create(newTransaction: NewTransaction) {
    const { idempotencyKey, reference, productId, quantity, amounts, card } = newTransaction;
    const existing = this.saved.find((item) => item.idempotencyKey === idempotencyKey);

    if (existing) {
      return ok({ transaction: existing.transaction, isNew: false });
    }

    if (this.stock < quantity) {
      return err(new InsufficientStockError(productId));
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
      finalizedAt: null,
    });
    this.stock -= quantity;
    this.saved.push({ transaction, idempotencyKey });

    return ok({ transaction, isNew: true });
  }

  async saveGatewayTransactionId(id: string, gatewayTransactionId: string) {
    return this.replace(id, { gatewayTransactionId });
  }

  async saveFinalized(transaction: Transaction) {
    // No `await` between the check and the change, so two requests can't both pass the check.
    const current = this.find(transaction.id).transaction;

    if (!current.isPending()) {
      return current;
    }

    if (transaction.shouldReturnStock()) {
      this.stock += transaction.quantity;
    }

    const { status, statusReason, finalizedAt } = transaction;

    return this.replace(transaction.id, { status, statusReason, finalizedAt });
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
      finalizedAt: current.finalizedAt,
      ...changes,
    });

    return item.transaction;
  }
}
